<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\ReservationMateriel;
use Doctrine\ORM\EntityManagerInterface;

final class EquipmentReservationAdministrationService
{
    public function __construct(
        private readonly EntityManagerInterface $entityManager,
        private readonly EquipmentReservationStatusNotifier $statusNotifier,
    ) {
    }

    public function updateStatus(ReservationMateriel $reservation, string $status, ?string $message = null): ReservationMateriel
    {
        if (!in_array($status, ['Validée', 'Refusée'], true)) {
            throw new \InvalidArgumentException('Le statut demandé est invalide.');
        }

        if ('En attente' !== $reservation->getStatut()) {
            throw new \DomainException('Seules les demandes en attente peuvent être traitées.');
        }

        $message = null === $message ? null : trim($message);
        if ('Refusée' === $status && (null === $message || '' === $message)) {
            throw new \InvalidArgumentException('Un message à l’association est obligatoire en cas de refus.');
        }
        if (null !== $message && mb_strlen($message) > 2000) {
            throw new \InvalidArgumentException('Le message ne peut pas dépasser 2000 caractères.');
        }

        $reservation->setStatut($status);
        $reservation->setObservations($message);
        $reservation->setUpdatedAt(new \DateTimeImmutable());
        $this->entityManager->flush();

        $this->statusNotifier->notifyDecision($reservation);

        return $reservation;
    }
}
