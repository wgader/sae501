<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\ReservationSalle;
use App\Entity\User;
use App\Message\SendModifiedRoomReservationEmailMessage;
use App\Repository\ReservationSalleRepository;
use Psr\Log\LoggerInterface;
use Symfony\Bridge\Twig\Mime\TemplatedEmail;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\Mailer\MailerInterface;
use Symfony\Component\Messenger\Exception\ExceptionInterface;
use Symfony\Component\Messenger\MessageBusInterface;
use Symfony\Component\Mime\Address;

/**
 * Prévient les membres d’une association d’une décision de la mairie sur une réservation de salle :
 * notification dans l’application et e-mail.
 */
final class RoomReservationDecisionNotifier
{
    public const DECISION_ACCEPTED = 'accepted';
    public const DECISION_REFUSED = 'refused';
    public const DECISION_RESCHEDULED = 'rescheduled';
    public const DECISION_ADDED = 'added';
    public const DECISION_CONFLICT = 'conflict';

    /** Type lu par la cloche de notifications pour ouvrir le détail de la demande. */
    public const NOTIFICATION_TYPE = 'SALLE_RESERVATION_DECISION';
    public const MODIFIED_NOTIFICATION_TYPE = 'BOOKING_MODIFIED';

    /**
     * @var array<string, array{title: string, intro: string}>
     */
    private const MESSAGES = [
        self::DECISION_ACCEPTED => [
            'title' => 'Réservation de salle acceptée',
            'intro' => 'La mairie a accepté votre demande de réservation de salle.',
        ],
        self::DECISION_REFUSED => [
            'title' => 'Réservation de salle refusée',
            'intro' => 'La mairie n’a pas pu accepter votre demande de réservation de salle.',
        ],
        self::DECISION_RESCHEDULED => [
            'title' => 'Réservation de salle modifiée',
            'intro' => 'La mairie a modifié votre réservation de salle (salle, jour ou horaire). Elle est acceptée avec les informations ci-dessous.',
        ],
        self::DECISION_ADDED => [
            'title' => 'Nouveau créneau de salle proposé',
            'intro' => 'La mairie a ajouté une demande de salle pour votre association. Elle sera confirmée après la réunion d’arbitrage.',
        ],
        self::DECISION_CONFLICT => [
            'title' => 'Créneau demandé par plusieurs associations',
            'intro' => 'D’autres associations ont demandé la même salle sur ce créneau. La mairie vous départagera lors de la réunion d’arbitrage : votre demande reste en attente.',
        ],
    ];

    public function __construct(
        private readonly MailerInterface $mailer,
        private readonly NotificationService $notificationService,
        private readonly ReservationSalleRepository $reservationRepository,
        private readonly MessageBusInterface $messageBus,
        private readonly LoggerInterface $logger,
        #[Autowire(env: 'MAILER_FROM')] private readonly string $mailerFrom,
        #[Autowire(env: 'FRONTEND_URL')] private readonly string $frontendUrl,
    ) {
    }

    /**
     * Crée les notifications (à enregistrer par l’appelant via flush) et envoie ou met en file les e-mails.
     *
     * @param array{room: string, slot: string}|null $previousSlot
     */
    public function notify(ReservationSalle $reservation, string $decision, ?array $previousSlot = null): void
    {
        $message = self::MESSAGES[$decision] ?? throw new \InvalidArgumentException('Décision inconnue.');
        if (self::DECISION_RESCHEDULED === $decision && null === $previousSlot) {
            throw new \InvalidArgumentException('Le créneau précédent est obligatoire pour signaler une modification.');
        }
        $association = $reservation->getAssociation();
        $salle = $reservation->getSalle();
        if (null === $association || null === $salle) {
            return;
        }

        // Déplacée pendant la campagne, la demande reste en attente de la validation de la campagne.
        if (self::DECISION_RESCHEDULED === $decision && CampaignRequestService::STATUS_PENDING === $reservation->getStatut()) {
            $message['intro'] = 'La mairie a déplacé votre demande de salle (salle, jour ou horaire). Elle reste en attente : elle sera confirmée à la validation de la campagne.';
        }

        $summary = \sprintf(
            '%s — %s, %s.',
            $message['intro'],
            $salle->getNom(),
            $reservation->getSlotLabel(),
        );
        if (self::DECISION_RESCHEDULED === $decision) {
            $summary .= \sprintf(
                ' Ancien créneau : %s, %s. Nouveau créneau : %s, %s.',
                $previousSlot['room'],
                $previousSlot['slot'],
                $salle->getNom(),
                $reservation->getSlotLabel(),
            );
        }
        if (null !== $reservation->getDecisionComment()) {
            $summary .= ' Message de la mairie : '.$reservation->getDecisionComment();
        }

        $hasModifiedEmailRecipient = false;
        foreach ($association->getUsers() as $user) {
            if (self::DECISION_RESCHEDULED === $decision && !$this->isActiveAssociationUser($user)) {
                continue;
            }

            $notificationType = self::DECISION_RESCHEDULED === $decision
                ? self::MODIFIED_NOTIFICATION_TYPE
                : self::NOTIFICATION_TYPE;
            $this->notificationService->createForUser($user, $message['title'], $summary, $notificationType, $reservation->getId());

            $email = $user->getEmail();
            if (null === $email || '' === trim($email)) {
                continue;
            }

            if (self::DECISION_RESCHEDULED === $decision) {
                $hasModifiedEmailRecipient = true;
                continue;
            }

            try {
                $this->mailer->send(
                    (new TemplatedEmail())
                        ->from(new Address($this->mailerFrom, 'Mairie de Feytiat'))
                        ->to($email)
                        ->subject($message['title'].' — Mairie de Feytiat')
                        ->htmlTemplate('emails/room_reservation_decision.html.twig')
                        ->context([
                            'title' => $message['title'],
                            'intro' => $message['intro'],
                            'prenom' => $user->getPrenom(),
                            'reservation' => $reservation,
                            'association' => $association,
                            'salle' => $salle,
                            'campaign' => $reservation->getCampaign(),
                        ]),
                );
            } catch (\Throwable $exception) {
                // La décision est enregistrée même si l’e-mail ne part pas : la notification reste visible.
                $this->logger->warning('E-mail de décision de réservation non envoyé.', [
                    'reservation' => $reservation->getId(),
                    'exception' => $exception->getMessage(),
                ]);
            }
        }

        if (null !== $previousSlot && $hasModifiedEmailRecipient) {
            try {
                $this->messageBus->dispatch(new SendModifiedRoomReservationEmailMessage(
                    (int) $reservation->getId(),
                    $previousSlot['room'],
                    $previousSlot['slot'],
                ));
            } catch (ExceptionInterface $exception) {
                $this->logger->error('Mise en file de l’e-mail de modification de réservation impossible.', [
                    'reservation' => $reservation->getId(),
                    'exception' => $exception->getMessage(),
                ]);
            }
        }
    }

    public function sendModifiedEmail(int $reservationId, string $previousRoom, string $previousSlot): void
    {
        $reservation = $this->reservationRepository->find($reservationId);
        $association = $reservation?->getAssociation();
        $salle = $reservation?->getSalle();
        if (null === $reservation || null === $association || null === $salle) {
            return;
        }

        foreach ($association->getUsers() as $user) {
            if (!$this->isActiveAssociationUser($user)) {
                continue;
            }

            $email = $user->getEmail();
            if (null === $email || '' === trim($email)) {
                continue;
            }

            $this->mailer->send(
                (new TemplatedEmail())
                    ->from(new Address($this->mailerFrom, 'Mairie de Feytiat'))
                    ->to($email)
                    ->subject('Votre réservation de salle a été modifiée — Mairie de Feytiat')
                    ->htmlTemplate('emails/room_reservation_modified.html.twig')
                    ->context([
                        'prenom' => $user->getPrenom(),
                        'reservation' => $reservation,
                        'association' => $association,
                        'salle' => $salle,
                        'previousRoom' => $previousRoom,
                        'previousSlot' => $previousSlot,
                        'requestUrl' => rtrim($this->frontendUrl, '/').'/historique/demande?id='.rawurlencode('sal-'.$reservationId).'&type=salle',
                    ]),
            );
        }
    }

    private function isActiveAssociationUser(User $user): bool
    {
        return 'association' === $user->getTypeCompte()
            && $user->isVerified()
            && null === $user->getDeletedAt()
            && null === $user->getInactivatedAt();
    }
}
