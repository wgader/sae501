<?php

declare(strict_types=1);

namespace App\Controller;

use App\Entity\Campaign;
use App\Entity\CampaignWish;
use App\Enum\ReservationPeriod;
use App\Repository\CampaignWishRepository;
use App\Entity\User;
use App\Service\CampaignWishAttributionService;
use App\Service\CampaignWishService;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\IsGranted;

/**
 * Arbitrage des vœux récurrents par la mairie. Les vœux sont regroupés par créneau disputé :
 * même salle, même jour et période qui se chevauche.
 */
#[Route('/api/admin/campaign-wishes')]
#[IsGranted('ROLE_GESTION_SALLE')]
final class CampaignWishAdministrationController extends AbstractController
{
    public const AUTO_REFUSAL = 'Créneau attribué à une autre association.';

    public function __construct(
        private readonly CampaignWishRepository $wishRepository,
        private readonly EntityManagerInterface $entityManager,
        private readonly CampaignWishAttributionService $attribution,
    ) {
    }

    #[Route('/campaigns/{id}', name: 'admin_campaign_wishes', methods: ['GET'], requirements: ['id' => '\d+'])]
    public function list(Campaign $campaign): JsonResponse
    {
        $wishes = $this->wishRepository->findForCampaign($campaign);
        $groups = self::groupByDisputedSlot($wishes);

        $count = static fn (string $status): int => count(array_filter($wishes, static fn (CampaignWish $wish): bool => $wish->getStatus() === $status));

        return $this->json([
            'groups' => $groups,
            'counts' => [
                'total' => count($wishes),
                'pending' => $count(CampaignWish::STATUS_PENDING),
                'accepted' => $count(CampaignWish::STATUS_ACCEPTED),
                'refused' => $count(CampaignWish::STATUS_REFUSED),
                'disputed' => count(array_filter($groups, static fn (array $group): bool => $group['disputed'])),
            ],
        ]);
    }

    /**
     * Attribue le créneau. Avec refuseOthers, les vœux en attente sur le même créneau sont refusés
     * dans la même opération.
     */
    #[Route('/{id}/accept', name: 'admin_campaign_wish_accept', methods: ['POST'], requirements: ['id' => '\d+'])]
    public function accept(CampaignWish $wish, Request $request): JsonResponse
    {
        if (!$wish->isPending()) {
            return $this->json(['message' => 'Ce vœu a déjà été arbitré.'], Response::HTTP_CONFLICT);
        }

        $overlapping = $this->wishRepository->findOverlapping($wish);
        foreach ($overlapping as $other) {
            if (CampaignWish::STATUS_ACCEPTED === $other->getStatus()) {
                return $this->json([
                    'message' => sprintf('Ce créneau est déjà attribué à %s.', $other->getSubmission()?->getAssociation()?->getNom()),
                ], Response::HTTP_CONFLICT);
            }
        }

        $wish->decide(CampaignWish::STATUS_ACCEPTED, null);
        // Le vœu attribué devient des créneaux datés sur le planning, déplaçables un par un.
        try {
            $planned = $this->attribution->attribute($wish, $this->agent());
        } catch (\DomainException $exception) {
            return $this->json(['message' => $exception->getMessage()], Response::HTTP_CONFLICT);
        }
        $refused = [];
        if (true === ($this->payload($request)['refuseOthers'] ?? false)) {
            foreach ($overlapping as $other) {
                if ($other->isPending()) {
                    $other->decide(CampaignWish::STATUS_REFUSED, self::AUTO_REFUSAL);
                    $refused[] = $other->getId();
                }
            }
        }
        $this->entityManager->flush();

        return $this->json([
            'accepted' => $wish->getId(),
            'refused' => $refused,
            'reservations' => \count($planned['created']),
            'skipped' => $planned['skipped'],
        ]);
    }

    #[Route('/{id}/refuse', name: 'admin_campaign_wish_refuse', methods: ['POST'], requirements: ['id' => '\d+'])]
    public function refuse(CampaignWish $wish, Request $request): JsonResponse
    {
        if (!$wish->isPending()) {
            return $this->json(['message' => 'Ce vœu a déjà été arbitré.'], Response::HTTP_CONFLICT);
        }

        $comment = $this->payload($request)['comment'] ?? null;
        $comment = is_string($comment) ? trim($comment) : '';
        if ('' === $comment || mb_strlen($comment) > 1000) {
            return $this->json(['message' => 'Indiquez le motif du refus (1 000 caractères au plus).'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $wish->decide(CampaignWish::STATUS_REFUSED, $comment);
        $this->entityManager->flush();

        return $this->json(['refused' => [$wish->getId()]]);
    }

    /** Annule une décision : le vœu revient dans la file d'arbitrage. */
    #[Route('/{id}/reset', name: 'admin_campaign_wish_reset', methods: ['POST'], requirements: ['id' => '\d+'])]
    public function reset(CampaignWish $wish): JsonResponse
    {
        if (CampaignWish::STATUS_ACCEPTED === $wish->getStatus()) {
            $this->attribution->withdraw($wish, $this->agent());
        }
        $wish->decide(CampaignWish::STATUS_PENDING, null);
        $this->entityManager->flush();

        return $this->json(['pending' => [$wish->getId()]]);
    }

    /**
     * Regroupe les vœux en créneaux : une période complète est en conflit avec toutes les autres
     * périodes du même jour et de la même salle.
     *
     * @param list<CampaignWish> $wishes
     *
     * @return list<array<string, mixed>>
     */
    public static function groupByDisputedSlot(array $wishes): array
    {
        $byRoomDay = [];
        foreach ($wishes as $wish) {
            $roomId = $wish->getSalle()?->getId();
            $key = sprintf('%d-%d', $roomId, $wish->getDayOfWeek());
            $byRoomDay[$key]['salleId'] = $roomId;
            $byRoomDay[$key]['dayOfWeek'] = $wish->getDayOfWeek();
            $byRoomDay[$key]['wishes'][] = $wish;
        }

        $groups = [];
        foreach ($byRoomDay as $roomDay) {
            /** @var list<CampaignWish> $wishesForRoomDay */
            $wishesForRoomDay = $roomDay['wishes'];
            $byPeriod = [];
            foreach ($wishesForRoomDay as $wish) {
                $byPeriod[$wish->getPeriode()][] = $wish;
            }

            $hasFullDay = isset($byPeriod[ReservationPeriod::FULL_DAY]);
            $periodSets = $hasFullDay
                ? [array_values(array_filter(ReservationPeriod::VALUES, static fn (string $period): bool => isset($byPeriod[$period])))]
                : array_map(static fn (string $period): array => [$period], array_values(array_filter(ReservationPeriod::VALUES, static fn (string $period): bool => isset($byPeriod[$period]))));

            foreach ($periodSets as $periods) {
                $members = [];
                foreach ($periods as $period) {
                    array_push($members, ...$byPeriod[$period]);
                }
                $first = $members[0];
                $periodLabels = array_map(static fn (string $period): string => ReservationPeriod::label($period) ?? $period, $periods);

                $groups[] = [
                    'key' => sprintf('%d-%d-%s', $roomDay['salleId'], $roomDay['dayOfWeek'], implode('-', $periods)),
                    'salle' => ['id' => $roomDay['salleId'], 'nom' => $first->getSalle()?->getNom(), 'capaciteMax' => $first->getSalle()?->getCapaciteMax()],
                    'dayOfWeek' => $roomDay['dayOfWeek'],
                    'dayLabel' => CampaignWish::DAYS[$roomDay['dayOfWeek']] ?? '',
                    'periodeLabel' => implode(' / ', $periodLabels),
                    'disputed' => count($members) > 1,
                    'wishes' => array_map(static fn (CampaignWish $wish): array => CampaignWishService::serializeWish($wish) + [
                    'association' => ['id' => $wish->getSubmission()?->getAssociation()?->getId(), 'nom' => $wish->getSubmission()?->getAssociation()?->getNom()],
                    'submittedAt' => $wish->getSubmission()?->getSubmittedAt()->format(\DateTimeInterface::ATOM),
                    ], $members),
                ];
            }
        }

        return $groups;
    }

    /**
     * @return array<string, mixed>
     */
    private function payload(Request $request): array
    {
        $payload = json_decode($request->getContent(), true);

        return is_array($payload) ? $payload : [];
    }

    private function agent(): User
    {
        $user = $this->getUser();
        if (!$user instanceof User) {
            throw $this->createAccessDeniedException();
        }

        return $user;
    }
}
