<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\Campaign;
use App\Entity\CampaignWish;
use App\Entity\DemandeStatusHistory;
use App\Entity\ReservationSalle;
use App\Entity\User;
use App\Enum\ReservationPeriod;
use App\Repository\ReservationSalleRepository;
use Doctrine\ORM\EntityManagerInterface;

/**
 * Traduit un vœu attribué en créneaux datés sur le planning de la campagne : une réservation
 * acceptée par occurrence, du jour demandé jusqu’à la fin de la période réservable. La mairie
 * peut ensuite déplacer chaque occurrence (salle, jour, horaire) comme une demande datée.
 */
final class CampaignWishAttributionService
{
    public const CANCELLED = 'Annulée';

    private const STEPS = [
        'daily' => '+1 day',
        'weekly' => '+1 week',
        'biweekly' => '+2 weeks',
        'monthly' => '+1 month',
    ];

    public function __construct(
        private readonly EntityManagerInterface $entityManager,
        private readonly ReservationSalleRepository $reservationRepository,
        private readonly AppSettingsService $settings,
        private readonly NotificationService $notificationService,
    ) {
    }

    /**
     * Crée les occurrences du vœu ; une date déjà occupée par un créneau accepté est ignorée.
     *
     * @return array{created: list<ReservationSalle>, skipped: list<string>} dates ignorées au format AAAA-MM-JJ
     */
    public function attribute(CampaignWish $wish, User $agent, \DateTimeImmutable $now = new \DateTimeImmutable()): array
    {
        $submission = $wish->getSubmission();
        $campaign = $submission?->getCampaign();
        $association = $submission?->getAssociation();
        $salle = $wish->getSalle();
        $lastDay = $campaign?->getEffectivePeriodEnd();
        if (null === $campaign || null === $association || null === $salle || null === $lastDay) {
            throw new \DomainException('Ce vœu est incomplet : impossible de l’ajouter au planning.');
        }

        $settings = $this->settings->current();
        [$startHour, $endHour] = ReservationPeriod::hours($wish->getPeriode(), $settings->getRoomOpeningHour(), $settings->getRoomClosingHour());
        $step = self::STEPS[$wish->getFrequency()] ?? self::STEPS['weekly'];
        $agentName = trim(($agent->getPrenom() ?? '').' '.($agent->getNom() ?? ''));

        // Pendant la campagne, le créneau attend la validation de la campagne (à sa clôture) ;
        // une fois la campagne clôturée, l’attribution vaut acceptation.
        $status = Campaign::STATUS_CLOSED === $campaign->getStatus()
            ? CampaignRequestService::STATUS_ACCEPTED
            : CampaignRequestService::STATUS_PENDING;

        $created = [];
        $skipped = [];
        for ($day = $wish->getStartDate(); $day->format('Y-m-d') <= $lastDay->format('Y-m-d'); $day = $day->modify($step)) {
            $start = $day->setTime($startHour, 0);
            $end = $day->setTime($endHour, 0);
            if ($start < $now) {
                continue;
            }
            if ([] !== $this->reservationRepository->findAttributedOverlaps($salle, $start, $end)) {
                $skipped[] = $day->format('Y-m-d');
                continue;
            }

            $reservation = (new ReservationSalle())
                ->setAssociation($association)
                ->setSalle($salle)
                ->setCampaign($campaign)
                ->setCampaignWish($wish)
                ->setMotifEvenement($wish->getActivity())
                ->setDateDebut($start)
                ->setDateFin($end)
                ->setPeriode($wish->getPeriode())
                ->setCapaciteAttendue($wish->getExpectedAttendance())
                ->setStatut($status)
                ->setCreatedAt($now);
            $this->entityManager->persist($reservation);
            $created[] = $reservation;
        }

        if ([] === $created) {
            throw new \DomainException('Aucun créneau libre pour ce vœu : la salle est déjà attribuée à toutes ces dates.');
        }

        // L’identifiant de chaque occurrence est nécessaire à son historique.
        $this->entityManager->flush();
        foreach ($created as $reservation) {
            $this->entityManager->persist(new DemandeStatusHistory(
                'salle',
                (int) $reservation->getId(),
                $status,
                'Créneau régulier attribué',
                \sprintf('Vœu de campagne attribué : %s, %s.', $salle->getNom(), $reservation->getSlotLabel()),
                $agentName,
            ));
        }

        // Une seule notification pour tout le vœu, pas une par semaine.
        foreach ($association->getUsers() as $user) {
            $this->notificationService->createForUser(
                $user,
                'Créneau régulier attribué',
                \sprintf(
                    'Votre vœu « %s » est attribué : %s, %s (%s) à partir du %s. %d créneau%s ajouté%s à votre planning%s.',
                    $wish->getActivity(),
                    $salle->getNom(),
                    mb_strtolower(CampaignWish::DAYS[$wish->getDayOfWeek()] ?? ''),
                    mb_strtolower((string) ReservationPeriod::label($wish->getPeriode())),
                    $created[0]->getDateDebut()?->format('d/m/Y'),
                    \count($created),
                    \count($created) > 1 ? 'x' : '',
                    \count($created) > 1 ? 's' : '',
                    CampaignRequestService::STATUS_PENDING === $status ? ', confirmés à la validation de la campagne' : '',
                ),
                RoomReservationDecisionNotifier::NOTIFICATION_TYPE,
                $created[0]->getId(),
            );
        }

        return ['created' => $created, 'skipped' => $skipped];
    }

    /**
     * Retire du planning les occurrences d’un vœu dont l’attribution est annulée.
     *
     * @return int nombre de créneaux annulés
     */
    public function withdraw(CampaignWish $wish, User $agent): int
    {
        $agentName = trim(($agent->getPrenom() ?? '').' '.($agent->getNom() ?? ''));
        $cancelled = 0;
        foreach ($this->reservationRepository->findBy(['campaignWish' => $wish]) as $reservation) {
            if (!\in_array($reservation->getStatut(), [CampaignRequestService::STATUS_ACCEPTED, CampaignRequestService::STATUS_PENDING], true)) {
                continue;
            }
            $reservation
                ->setStatut(self::CANCELLED)
                ->setDecisionComment('Attribution du vœu annulée par la mairie.')
                ->setUpdatedAt(new \DateTimeImmutable());
            $this->entityManager->persist(new DemandeStatusHistory(
                'salle',
                (int) $reservation->getId(),
                self::CANCELLED,
                'Créneau régulier retiré',
                'L’attribution du vœu a été annulée : le vœu est de nouveau en arbitrage.',
                $agentName,
            ));
            ++$cancelled;
        }

        return $cancelled;
    }
}
