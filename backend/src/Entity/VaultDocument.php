<?php

declare(strict_types=1);

namespace App\Entity;

use App\Repository\VaultDocumentRepository;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Validator\Constraints as Assert;

/**
 * Pièce administrative récurrente rattachée au profil d'une association
 * (attestation d'assurance, statuts, récépissé, RIB, etc.).
 *
 * Le statut est calculé dynamiquement à partir de expiresAt :
 *   VALID          → date d'expiration absente ou future au-delà de J+30
 *   EXPIRING_SOON  → expire dans moins de 30 jours
 *   EXPIRED        → date passée
 */
#[ORM\Entity(repositoryClass: VaultDocumentRepository::class)]
#[ORM\Table(name: 'vault_document')]
class VaultDocument
{
    public const TYPES = [
        'ASSURANCE',
        'STATUTS',
        'RECEPISSE',
        'RIB',
        'AUTRE',
    ];

    public const STATUS_VALID          = 'VALID';
    public const STATUS_EXPIRING_SOON  = 'EXPIRING_SOON';
    public const STATUS_EXPIRED        = 'EXPIRED';

    /** Nombre de jours avant expiration à partir duquel on passe à EXPIRING_SOON. */
    private const EXPIRING_SOON_THRESHOLD_DAYS = 30;

    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\ManyToOne(targetEntity: Association::class)]
    #[ORM\JoinColumn(name: 'association_id', referencedColumnName: 'id', nullable: false, onDelete: 'CASCADE')]
    private ?Association $association = null;

    /** Type de document (ASSURANCE, STATUTS, RECEPISSE, RIB, AUTRE). */
    #[ORM\Column(length: 20)]
    #[Assert\Choice(choices: self::TYPES, message: 'Type de document non reconnu.')]
    private string $documentType = 'AUTRE';

    /** Label personnalisé (obligatoire quand type = AUTRE). */
    #[ORM\Column(length: 255)]
    #[Assert\NotBlank(message: 'Le libellé du document est obligatoire.')]
    #[Assert\Length(max: 255)]
    private ?string $label = null;

    /** Chemin relatif dans le répertoire privé géré par PrivateDocumentStorage. */
    #[ORM\Column(length: 500)]
    private ?string $fichierUrl = null;

    /** Métadonnées JSON (originalName, mimeType, size) issues de PrivateDocumentStorage::store(). */
    #[ORM\Column(type: Types::TEXT, nullable: true)]
    private ?string $fichierMetadata = null;

    /** Date d'expiration du document (null = pas d'expiration). */
    #[ORM\Column(type: Types::DATE_IMMUTABLE, nullable: true)]
    private ?\DateTimeImmutable $expiresAt = null;

    #[ORM\Column]
    private ?\DateTimeImmutable $createdAt = null;

    #[ORM\Column(nullable: true)]
    private ?\DateTimeImmutable $updatedAt = null;

    /** Soft-delete : non null = document supprimé. */
    #[ORM\Column(nullable: true)]
    private ?\DateTimeImmutable $deletedAt = null;

    public function __construct()
    {
        $this->createdAt = new \DateTimeImmutable();
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getAssociation(): ?Association
    {
        return $this->association;
    }

    public function setAssociation(?Association $association): static
    {
        $this->association = $association;

        return $this;
    }

    public function getDocumentType(): string
    {
        return $this->documentType;
    }

    public function setDocumentType(string $documentType): static
    {
        $this->documentType = $documentType;

        return $this;
    }

    public function getLabel(): ?string
    {
        return $this->label;
    }

    public function setLabel(?string $label): static
    {
        $this->label = $label;

        return $this;
    }

    public function getFichierUrl(): ?string
    {
        return $this->fichierUrl;
    }

    public function setFichierUrl(?string $fichierUrl): static
    {
        $this->fichierUrl = $fichierUrl;

        return $this;
    }

    public function getFichierMetadata(): ?string
    {
        return $this->fichierMetadata;
    }

    public function setFichierMetadata(?string $fichierMetadata): static
    {
        $this->fichierMetadata = $fichierMetadata;

        return $this;
    }

    public function getExpiresAt(): ?\DateTimeImmutable
    {
        return $this->expiresAt;
    }

    public function setExpiresAt(?\DateTimeImmutable $expiresAt): static
    {
        $this->expiresAt = $expiresAt;

        return $this;
    }

    public function getCreatedAt(): ?\DateTimeImmutable
    {
        return $this->createdAt;
    }

    public function getUpdatedAt(): ?\DateTimeImmutable
    {
        return $this->updatedAt;
    }

    public function setUpdatedAt(?\DateTimeImmutable $updatedAt): static
    {
        $this->updatedAt = $updatedAt;

        return $this;
    }

    public function getDeletedAt(): ?\DateTimeImmutable
    {
        return $this->deletedAt;
    }

    public function setDeletedAt(?\DateTimeImmutable $deletedAt): static
    {
        $this->deletedAt = $deletedAt;

        return $this;
    }

    public function isDeleted(): bool
    {
        return null !== $this->deletedAt;
    }

    /**
     * Calcule le statut du document en fonction de la date du jour et de expiresAt.
     *
     * VALID          → pas de date d'expiration OU expiration dans plus de 30 jours
     * EXPIRING_SOON  → expiration dans 0 à 30 jours inclus
     * EXPIRED        → date d'expiration dépassée
     */
    public function computeStatus(\DateTimeImmutable $now = new \DateTimeImmutable()): string
    {
        if (null === $this->expiresAt) {
            return self::STATUS_VALID;
        }

        $today = new \DateTimeImmutable($now->format('Y-m-d'));
        $expiry = new \DateTimeImmutable($this->expiresAt->format('Y-m-d'));

        if ($expiry < $today) {
            return self::STATUS_EXPIRED;
        }

        $daysLeft = (int) $today->diff($expiry)->days;
        if ($daysLeft <= self::EXPIRING_SOON_THRESHOLD_DAYS) {
            return self::STATUS_EXPIRING_SOON;
        }

        return self::STATUS_VALID;
    }

    public function isUsable(): bool
    {
        return self::STATUS_EXPIRED !== $this->computeStatus();
    }
}
