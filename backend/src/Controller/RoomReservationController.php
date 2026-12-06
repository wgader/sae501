<?php

declare(strict_types=1);

namespace App\Controller;

use App\Entity\Association;
use App\Entity\ReservationSalle;
use App\Entity\User;
use App\Enum\ReservationPeriod;
use App\Exception\RoomBookingClosedException;
use App\Exception\RoomReservationConflictException;
use App\Service\AppSettingsService;
use App\Service\RoomReservationService;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\File\UploadedFile;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;
use Symfony\Component\Security\Http\Attribute\IsGranted;

#[IsGranted('IS_AUTHENTICATED_FULLY')]
final class RoomReservationController extends AbstractController
{
    public function __construct(
        private readonly RoomReservationService $reservationService,
        private readonly EntityManagerInterface $entityManager,
        private readonly AppSettingsService $settings,
    ) {
    }

    /**
     * Réservation ponctuelle : possible hors campagne ouverte, premier arrivé premier servi.
     */
    #[Route('/api/rooms/reservations', name: 'app_room_reservation_create_rooms', methods: ['POST'])]
    #[Route('/api/salles/reservations', name: 'app_room_reservation_create_salles', methods: ['POST'])]
    public function create(Request $request, #[CurrentUser] User $user): JsonResponse
    {
        return $this->submit($request, $user, false);
    }

    /**
     * Demande déposée pendant la campagne annuelle, arbitrée ensuite par la mairie.
     */
    #[Route('/api/campaigns/current/requests', name: 'app_room_campaign_request_create', methods: ['POST'])]
    public function createCampaignRequest(Request $request, #[CurrentUser] User $user): JsonResponse
    {
        return $this->submit($request, $user, true);
    }

    private function submit(Request $request, User $user, bool $forCampaign): JsonResponse
    {
        $association = $user->getAssociation();
        if (null === $association) {
            // Permet à un compte agent/admin de tester ou réserver pour une association
            if ($this->isGranted('ROLE_ADMIN') || 'mairie' === $user->getTypeCompte()) {
                $association = $this->entityManager->getRepository(Association::class)->findOneBy(['statut' => 'VALIDATED'])
                    ?? $this->entityManager->getRepository(Association::class)->findOneBy([]);
            }
        }

        if (null === $association) {
            return $this->json(
                ['message' => 'Votre compte n’est rattaché à aucune association.'],
                Response::HTTP_FORBIDDEN,
            );
        }

        // Vérification d'activation du module Salles pour les associations
        if ('mairie' !== $user->getTypeCompte() && !$this->isGranted('ROLE_ADMIN') && !$association->isModuleSalleActif()) {
            return $this->json(
                ['message' => 'Le module salles n’est pas activé pour votre association.'],
                Response::HTTP_FORBIDDEN,
            );
        }

        $payload = $this->resolvePayload($request);

        $salleId = filter_var($payload['salleId'] ?? null, FILTER_VALIDATE_INT);
        if (false === $salleId || $salleId <= 0) {
            return $this->json(
                ['message' => 'Le paramètre salleId est obligatoire et doit être un entier positif.'],
                Response::HTTP_BAD_REQUEST,
            );
        }

        $motif = $payload['motifEvenement'] ?? null;
        if (!is_string($motif) || '' === trim($motif)) {
            return $this->json(
                ['message' => 'Le motif de l’événement est obligatoire.'],
                Response::HTTP_BAD_REQUEST,
            );
        }

        $startStr = $payload['dateDebut'] ?? null;
        $endStr = $payload['dateFin'] ?? null;
        $period = $payload['periode'] ?? null;

        if (!is_string($startStr) || '' === trim($startStr) || !is_string($endStr) || '' === trim($endStr)) {
            return $this->json(
                ['message' => 'Les dates de début et de fin sont obligatoires.'],
                Response::HTTP_BAD_REQUEST,
            );
        }
        if (!$forCampaign && (!is_string($period) || !ReservationPeriod::isValid($period))) {
            return $this->json(
                ['message' => 'La période de réservation est obligatoire et invalide.'],
                Response::HTTP_BAD_REQUEST,
            );
        }
        $period = is_string($period) ? $period : null;

        try {
            $zone = new \DateTimeZone('Europe/Paris');
            $dateDebut = new \DateTimeImmutable($startStr, $zone);
            $dateFin = new \DateTimeImmutable($endStr, $zone);
        } catch (\Exception) {
            return $this->json(
                ['message' => 'Le format des dates de début ou de fin est invalide.'],
                Response::HTTP_BAD_REQUEST,
            );
        }

        $capaciteAttendue = null;
        if (isset($payload['capaciteAttendue']) && '' !== $payload['capaciteAttendue']) {
            $validatedCapacity = filter_var($payload['capaciteAttendue'], FILTER_VALIDATE_INT);
            if (!is_int($validatedCapacity)) {
                return $this->json(
                    ['message' => 'L’effectif attendu doit être un nombre entier.'],
                    Response::HTTP_BAD_REQUEST,
                );
            }
            $capaciteAttendue = $validatedCapacity;
        }

        $justificatif = $request->files->get('justificatif') ?? $request->files->get('document');
        if (null !== $justificatif && !$justificatif instanceof UploadedFile) {
            return $this->json(
                ['message' => 'Le fichier justificatif transmis est invalide.'],
                Response::HTTP_BAD_REQUEST,
            );
        }

        try {
            $reservation = $this->reservationService->create(
                $association,
                $user,
                $salleId,
                $motif,
                $dateDebut,
                $dateFin,
                $capaciteAttendue,
                $justificatif,
                $forCampaign,
                $forCampaign ? null : $period,
            );

            return $this->json(
                $this->serializeReservation($reservation),
                Response::HTTP_CREATED,
            );
        } catch (RoomBookingClosedException $exception) {
            return $this->json([
                'code' => $exception->getReason(),
                'message' => $exception->getMessage(),
            ], Response::HTTP_FORBIDDEN);
        } catch (RoomReservationConflictException $exception) {
            return $this->json([
                'code' => 'ROOM_SLOT_CONFLICT',
                'message' => $exception->getMessage(),
                'conflicts' => $exception->getConflicts(),
            ], Response::HTTP_CONFLICT);
        } catch (\InvalidArgumentException $exception) {
            return $this->json([
                'message' => $exception->getMessage(),
            ], Response::HTTP_BAD_REQUEST);
        }
    }

    /**
     * @return array<string, mixed>
     */
    private function resolvePayload(Request $request): array
    {
        $contentType = (string) $request->headers->get('CONTENT_TYPE', '');
        if (str_contains($contentType, 'application/json')) {
            $decoded = json_decode($request->getContent(), true);

            return is_array($decoded) ? $decoded : [];
        }

        return $request->request->all();
    }

    /**
     * @return array<string, mixed>
     */
    private function serializeReservation(ReservationSalle $reservation): array
    {
        $salle = $reservation->getSalle();

        return [
            'id' => $reservation->getId(),
            'statut' => $reservation->getStatut(),
            'motifEvenement' => $reservation->getMotifEvenement(),
            'dateDebut' => $reservation->getDateDebut()?->format(\DateTimeInterface::ATOM),
            'dateFin' => $reservation->getDateFin()?->format(\DateTimeInterface::ATOM),
            'periode' => $reservation->getPeriode(),
            'capaciteAttendue' => $reservation->getCapaciteAttendue(),
            'createdAt' => $reservation->getCreatedAt()?->format(\DateTimeInterface::ATOM),
            'campaignId' => $reservation->getCampaign()?->getId(),
            'salle' => null !== $salle ? RoomCatalogController::serializeRoom($salle, $this->settings->current()) : null,
            'message' => 'Votre demande de réservation a bien été enregistrée et est en attente de validation par la mairie.',
        ];
    }
}
