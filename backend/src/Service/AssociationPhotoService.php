<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\Association;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\HttpFoundation\File\UploadedFile;

/**
 * Photo de profil d’une association, changée par l’association ou par la mairie :
 * JPEG, PNG ou WebP de 5 Mo au plus (contenu vérifié par ImageStorage), ancienne image supprimée.
 */
final class AssociationPhotoService
{
    private const FOLDER = 'associations';

    public function __construct(
        private readonly ImageStorage $imageStorage,
        private readonly EntityManagerInterface $entityManager,
    ) {
    }

    /**
     * @throws \InvalidArgumentException si le fichier n’est pas une image acceptée
     */
    public function replace(Association $association, UploadedFile $photo): void
    {
        $path = $this->imageStorage->store($photo, self::FOLDER);
        $this->swap($association, $path);
    }

    public function remove(Association $association): void
    {
        $this->swap($association, null);
    }

    /** Enregistre le nouveau chemin, puis seulement supprime l’ancien fichier. */
    private function swap(Association $association, ?string $path): void
    {
        $previous = $association->getLogoUrl();
        $association->setLogoUrl($path);
        $this->entityManager->flush();
        if (null !== $previous) {
            $this->imageStorage->delete($previous, self::FOLDER);
        }
    }
}
