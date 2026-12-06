<?php

declare(strict_types=1);

namespace App\Controller;

use App\Entity\DocumentJustificatif;
use App\Entity\ReservationMateriel;
use App\Entity\ReservationMaterielLigne;
use App\Repository\DocumentJustificatifRepository;
use App\Repository\ReservationMaterielRepository;
use App\Service\EquipmentReservationAdministrationService;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\ExpressionLanguage\Expression;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\IsGranted;

#[Route('/api/admin/equipment/reservations')]
#[IsGranted(new Expression("is_granted('ROLE_ADMIN') or is_granted('ROLE_GESTION_MATERIEL')"))]
final class EquipmentReservationAdministrationController extends AbstractController
{
    public function __construct(
        private readonly ReservationMaterielRepository $reservationRepository,
        private readonly EquipmentReservationAdministrationService $administrationService,
        private readonly DocumentJustificatifRepository $documentRepository,
    ) {
    }

    #[Route('', name: 'admin_equipment_reservation_list', methods: ['GET'])]
    public function list(Request $request): JsonResponse
    {
        $page = max(1, (int) $request->query->get('page', 1));
        $itemsPerPage = min(50, max(1, (int) $request->query->get('itemsPerPage', 10)));
        $status = $request->query->get('status');
        $search = $request->query->get('q');
        $status = is_string($status) && in_array($status, ReservationMateriel::STATUTS, true) ? $status : null;
        $search = is_string($search) ? $search : null;

        $totalItems = $this->reservationRepository->countForAdministration($status, $search);

        return $this->json([
            'items' => array_map(
                fn (ReservationMateriel $reservation): array => $this->serializeReservation($reservation),
                $this->reservationRepository->findForAdministration($status, $page, $itemsPerPage, $search),
            ),
            'page' => $page,
            'itemsPerPage' => $itemsPerPage,
            'totalItems' => $totalItems,
            'counts' => $this->reservationRepository->getCountsForAdministration(),
        ]);
    }

    #[Route('/{id}', name: 'admin_equipment_reservation_show', methods: ['GET'], requirements: ['id' => '\d+'])]
    public function show(ReservationMateriel $reservation): JsonResponse
    {
        return $this->json($this->serializeReservation($reservation));
    }

    #[Route('/{id}/status', name: 'admin_equipment_reservation_status', methods: ['PATCH'], requirements: ['id' => '\d+'])]
    public function updateStatus(ReservationMateriel $reservation, Request $request): JsonResponse
    {
        $payload = json_decode($request->getContent(), true);
        if (!is_array($payload)) {
            return $this->json(['message' => 'Le corps de la requête est invalide.'], Response::HTTP_BAD_REQUEST);
        }

        $status = $payload['status'] ?? null;
        if (!is_string($status)) {
            return $this->json(['message' => 'Le statut est obligatoire.'], Response::HTTP_BAD_REQUEST);
        }
        if (array_key_exists('message', $payload) && !is_string($payload['message'])) {
            return $this->json(['message' => 'Le message doit être une chaîne de caractères.'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }
        // Déjà vérifié : s'il est présent, le message est une chaîne.
        $message = isset($payload['message'])
            ? trim($payload['message'])
            : null;

        try {
            $updated = $this->administrationService->updateStatus($reservation, $status, $message);
        } catch (\InvalidArgumentException $exception) {
            return $this->json(['message' => $exception->getMessage()], Response::HTTP_UNPROCESSABLE_ENTITY);
        } catch (\DomainException $exception) {
            return $this->json(['message' => $exception->getMessage()], Response::HTTP_CONFLICT);
        }

        return $this->json($this->serializeReservation($updated));
    }

    /**
     * @return array<string, mixed>
     */
    private function serializeReservation(ReservationMateriel $reservation): array
    {
        $association = $reservation->getAssociation();
        $contact = $association?->getUsers()->first();
        $contact = false === $contact ? null : $contact;

        return [
            'id' => $reservation->getId(),
            'statut' => $reservation->getStatut(),
            'motifEvenement' => $reservation->getMotifEvenement(),
            'dateRetrait' => $reservation->getDateRetrait()?->format(\DateTimeInterface::ATOM),
            'dateRestitution' => $reservation->getDateRestitution()?->format(\DateTimeInterface::ATOM),
            'periode' => $reservation->getPeriode(),
            'createdAt' => $reservation->getCreatedAt()?->format(\DateTimeInterface::ATOM),
            'updatedAt' => $reservation->getUpdatedAt()?->format(\DateTimeInterface::ATOM),
            'noteInterne' => $reservation->getNoteInterne(),
            'observations' => $reservation->getObservations(),
            'association' => [
                'id' => $association?->getId(),
                'nom' => $association?->getNom(),
                'contact' => [
                    'nom' => $contact?->getNom(),
                    'prenom' => $contact?->getPrenom(),
                    'email' => $contact?->getEmail(),
                    'telephone' => $contact?->getTelephone(),
                ],
            ],
            'lignes' => array_map(
                static fn (ReservationMaterielLigne $line): array => [
                    'materielId' => $line->getMateriel()?->getId(),
                    'designation' => $line->getMateriel()?->getDesignation(),
                    // Photo de l’équipement demandé, affichée dans la liste et le détail des demandes.
                    'imagePath' => $line->getMateriel()?->getImagePath(),
                    'quantite' => $line->getQuantite(),
                ],
                $reservation->getLignes()->toArray(),
            ),
            'documents' => array_map(
                fn (DocumentJustificatif $document): array => $this->serializeDocument($document),
                $this->documentRepository->findByLinkedEntity('materiel', (int) $reservation->getId()),
            ),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function serializeDocument(DocumentJustificatif $document): array
    {
        $metadata = [];
        if ($document->getDescription()) {
            $decoded = json_decode($document->getDescription(), true);
            if (is_array($decoded)) {
                $metadata = $decoded;
            }
        }

        return [
            'id' => $document->getId(),
            'typeDocument' => $document->getTypeDocument(),
            'fichierUrl' => null !== $document->getId() ? '/api/documents/'.$document->getId().'/download' : null,
            'isVerified' => (bool) ($metadata['verified'] ?? false),
            'size' => (int) ($metadata['size'] ?? 0),
            'originalName' => $metadata['originalName'] ?? $document->getTypeDocument(),
            'mimeType' => $metadata['mimeType'] ?? 'application/pdf',
            'createdAt' => $document->getCreatedAt()?->format(\DateTimeInterface::ATOM),
        ];
    }
}
