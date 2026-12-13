<?php

declare(strict_types=1);

namespace App\Controller;

use App\Entity\Association;
use App\Entity\DemandeSubvention;
use App\Entity\ExternalEvent;
use App\Entity\ReservationSalle;
use App\Entity\User;
use App\Repository\AssociationRepository;
use App\Repository\DemandeSubventionRepository;
use App\Repository\ExternalEventFileRepository;
use App\Repository\ExternalEventRepository;
use App\Repository\ReservationSalleRepository;
use App\Service\DossierPdfService;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\HeaderUtils;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;
use Symfony\Component\Security\Http\Attribute\IsGranted;

#[Route('/api')]
#[IsGranted('ROLE_USER')]
final class DossierPdfController extends AbstractController
{
    public function __construct(
        private readonly DemandeSubventionRepository $grantRepository,
        private readonly ReservationSalleRepository $roomReservationRepository,
        private readonly ExternalEventRepository $eventRepository,
        private readonly ExternalEventFileRepository $eventFileRepository,
        private readonly AssociationRepository $associationRepository,
        private readonly DossierPdfService $pdfService,
    ) {
    }

    #[Route('/grants/{id<\d+>}/pdf', name: 'api_grant_dossier_pdf', methods: ['GET'])]
    public function grant(int $id, #[CurrentUser] User $user): Response
    {
        $grant = $this->grantRepository->find($id);
        if (!$grant instanceof DemandeSubvention || 'Brouillon' === $grant->getStatut()) {
            return $this->notFound('Demande de subvention introuvable.');
        }

        $isManager = $this->isGranted('ROLE_ADMIN') || $this->isGranted('ROLE_GESTION_SUBVENTION');
        if (!$isManager && !$this->isGranted('ROLE_ASSOCIATION')) {
            throw $this->createAccessDeniedException();
        }

        $association = $user->getAssociation();
        $isOwner = null !== $association
            && $association->getId() === $grant->getAssociation()?->getId()
            && $association->isModuleSubventionActif();
        if (!$isManager && !$isOwner) {
            return $this->notFound('Demande de subvention introuvable.');
        }

        return $this->pdfResponse($this->pdfService->grant($grant), 'dossier-subvention-'.$id.'.pdf');
    }

    #[Route('/rooms/reservations/{id<\d+>}/pdf', name: 'api_room_reservation_dossier_pdf', methods: ['GET'])]
    public function room(int $id, #[CurrentUser] User $user): Response
    {
        $reservation = $this->roomReservationRepository->find($id);
        if (!$reservation instanceof ReservationSalle) {
            return $this->notFound('Réservation de salle introuvable.');
        }

        $isManager = $this->isGranted('ROLE_ADMIN') || $this->isGranted('ROLE_GESTION_SALLE');
        if (!$isManager && !$this->isGranted('ROLE_ASSOCIATION')) {
            throw $this->createAccessDeniedException();
        }

        $association = $user->getAssociation();
        $isOwner = null !== $association
            && $association->getId() === $reservation->getAssociation()?->getId()
            && $association->isModuleSalleActif();
        if (!$isManager && !$isOwner) {
            return $this->notFound('Réservation de salle introuvable.');
        }

        return $this->pdfResponse($this->pdfService->room($reservation), 'reservation-salle-'.$id.'.pdf');
    }

    #[Route('/events/{id<\d+>}/pdf', name: 'api_event_dossier_pdf', methods: ['GET'])]
    public function event(int $id, #[CurrentUser] User $user): Response
    {
        $event = $this->eventRepository->find($id);
        if (!$event instanceof ExternalEvent) {
            return $this->notFound('Événement introuvable.');
        }

        $isManager = $this->isGranted('ROLE_ADMIN')
            || ('mairie' === $user->getTypeCompte() && $this->isGranted('ROLE_GESTION_EVENT'));
        if (!$isManager && !$this->isGranted('ROLE_ASSOCIATION')) {
            throw $this->createAccessDeniedException();
        }

        $association = $user->getAssociation();
        $isOwner = null !== $association
            && $association->getId() === $event->getAssoId()
            && $association->isModuleEvenementActif();
        if (!$isManager && !$isOwner) {
            return $this->notFound('Événement introuvable.');
        }

        $eventAssociation = $this->associationRepository->find($event->getAssoId());

        return $this->pdfResponse(
            $this->pdfService->event($event, $eventAssociation instanceof Association ? $eventAssociation : null, $this->eventFileRepository->findForEvent($id)),
            'declaration-evenement-'.$id.'.pdf',
        );
    }

    private function pdfResponse(string $pdf, string $filename): Response
    {
        return new Response($pdf, Response::HTTP_OK, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => HeaderUtils::makeDisposition(HeaderUtils::DISPOSITION_ATTACHMENT, $filename),
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    private function notFound(string $message): JsonResponse
    {
        return $this->json(['message' => $message], Response::HTTP_NOT_FOUND);
    }
}
