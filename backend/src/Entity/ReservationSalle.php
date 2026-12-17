<?php

namespace App\Entity;

use App\Enum\ReservationPeriod;
use App\Repository\ReservationSalleRepository;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Component\Validator\Constraints as Assert;

/**
 * Représente une réservation de salle municipale effectuée par une association.
 *
 * Volontairement absente d’API Platform : la ressource générée autorisait lecture, modification et
 * suppression à tout utilisateur connecté. Les accès passent par les contrôleurs dédiés
 * (/api/rooms/reservations, /api/admin/campaigns/{id}/requests…), qui vérifient les droits.
 */
#[ORM\Entity(repositoryClass: ReservationSalleRepository::class)]
#[ORM\Table(name: 'reservation_salle')]
class ReservationSalle
{
    public const STATUTS = [
        'En attente de validation par la mairie',
        'En attente',
        'En cours de traitement',
        'Complément requis',
        'Validée',
        'Refusée',
        'Clôturée',
        'Annulée',
    ];

    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\ManyToOne(targetEntity: Association::class)]
    #[ORM\JoinColumn(name: 'association_id', referencedColumnName: 'id', nullable: false)]
    private ?Association $association = null;

    #[ORM\ManyToOne(targetEntity: Salle::class)]
    #[ORM\JoinColumn(name: 'salle_id', referencedColumnName: 'id', nullable: false)]
    private ?Salle $salle = null;

    #[ORM\Column(name: 'motif_evenement', length: 255)]
    #[Assert\NotBlank(message: "Le motif de l'événement est obligatoire.")]
    private ?string $motifEvenement = null;

    #[ORM\Column(name: 'date_debut', type: Types::DATETIME_IMMUTABLE)]
    #[Assert\NotNull(message: 'La date de début est obligatoire.')]
    private ?\DateTimeImmutable $dateDebut = null;

    #[ORM\Column(name: 'date_fin', type: Types::DATETIME_IMMUTABLE)]
    #[Assert\NotNull(message: 'La date de fin est obligatoire.')]
    private ?\DateTimeImmutable $dateFin = null;

    #[ORM\Column(length: 20, nullable: true)]
    private ?string $periode = null;

    #[ORM\Column(name: 'capacite_attendue', type: Types::INTEGER, nullable: true)]
    private ?int $capaciteAttendue = null;

    #[ORM\Column(length: 50)]
    #[Assert\Choice(choices: self::STATUTS)]
    private string $statut = 'En attente de validation par la mairie';

    #[ORM\Column(type: Types::TEXT, nullable: true)]
    private ?string $observations = null;

    /** Campagne annuelle pendant laquelle la demande a été déposée ou ajoutée par la mairie. */
    #[ORM\ManyToOne(targetEntity: Campaign::class)]
    #[ORM\JoinColumn(name: 'campaign_id', referencedColumnName: 'id', nullable: true, onDelete: 'SET NULL')]
    private ?Campaign $campaign = null;

    /** Vœu de campagne dont ce créneau est une occurrence, une fois le vœu attribué. */
    #[ORM\ManyToOne(targetEntity: CampaignWish::class)]
    #[ORM\JoinColumn(name: 'campaign_wish_id', referencedColumnName: 'id', nullable: true, onDelete: 'SET NULL')]
    private ?CampaignWish $campaignWish = null;

    /** Motif communiqué à l’association lors d’un refus ou d’une modification par la mairie. */
    #[ORM\Column(name: 'decision_comment', type: Types::TEXT, nullable: true)]
    #[Assert\Length(max: 1000)]
    private ?string $decisionComment = null;

    #[ORM\Column(name: 'created_at', type: Types::DATETIME_IMMUTABLE)]
    private ?\DateTimeImmutable $createdAt = null;

    #[ORM\Column(name: 'updated_at', type: Types::DATETIME_IMMUTABLE, nullable: true)]
    private ?\DateTimeImmutable $updatedAt = null;

    public function __construct()
    {
        $this->createdAt = new \DateTimeImmutable();
        $this->statut = 'En attente de validation par la mairie';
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

    public function getSalle(): ?Salle
    {
        return $this->salle;
    }

    public function setSalle(?Salle $salle): static
    {
        $this->salle = $salle;

        return $this;
    }

    public function getMotifEvenement(): ?string
    {
        return $this->motifEvenement;
    }

    public function setMotifEvenement(string $motifEvenement): static
    {
        $this->motifEvenement = $motifEvenement;

        return $this;
    }

    public function getDateDebut(): ?\DateTimeImmutable
    {
        return $this->dateDebut;
    }

    public function setDateDebut(\DateTimeImmutable $dateDebut): static
    {
        $this->dateDebut = $dateDebut;

        return $this;
    }

    public function getDateFin(): ?\DateTimeImmutable
    {
        return $this->dateFin;
    }

    public function setDateFin(\DateTimeImmutable $dateFin): static
    {
        $this->dateFin = $dateFin;

        return $this;
    }

    public function getPeriode(): ?string
    {
        return $this->periode;
    }

    public function setPeriode(?string $periode): static
    {
        $this->periode = $periode;

        return $this;
    }

    public function getCapaciteAttendue(): ?int
    {
        return $this->capaciteAttendue;
    }

    public function setCapaciteAttendue(?int $capaciteAttendue): static
    {
        $this->capaciteAttendue = $capaciteAttendue;

        return $this;
    }

    public function getStatut(): string
    {
        return $this->statut;
    }

    public function setStatut(string $statut): static
    {
        $this->statut = $statut;

        return $this;
    }

    public function getObservations(): ?string
    {
        return $this->observations;
    }

    public function setObservations(?string $observations): static
    {
        $this->observations = $observations;

        return $this;
    }

    public function getCreatedAt(): ?\DateTimeImmutable
    {
        return $this->createdAt;
    }

    public function setCreatedAt(\DateTimeImmutable $createdAt): static
    {
        $this->createdAt = $createdAt;

        return $this;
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

    public function getCampaign(): ?Campaign
    {
        return $this->campaign;
    }

    public function setCampaign(?Campaign $campaign): static
    {
        $this->campaign = $campaign;

        return $this;
    }

    public function getCampaignWish(): ?CampaignWish
    {
        return $this->campaignWish;
    }

    public function setCampaignWish(?CampaignWish $campaignWish): static
    {
        $this->campaignWish = $campaignWish;

        return $this;
    }

    public function getDecisionComment(): ?string
    {
        return $this->decisionComment;
    }

    public function setDecisionComment(?string $decisionComment): static
    {
        $decisionComment = null === $decisionComment ? null : trim($decisionComment);
        $this->decisionComment = '' === $decisionComment ? null : $decisionComment;

        return $this;
    }

    /** « le 15/12/2026 · Matin », or the exact legacy interval when no period was recorded. */
    public function getSlotLabel(): string
    {
        $start = $this->dateDebut;
        $end = $this->dateFin;
        if (null === $start || null === $end) {
            return '';
        }

        $periodLabel = ReservationPeriod::label($this->periode);
        if ($start->format('Y-m-d') === $end->format('Y-m-d')) {
            if (null !== $periodLabel) {
                return \sprintf('le %s · %s', $start->format('d/m/Y'), $periodLabel);
            }

            return \sprintf('le %s de %s à %s', $start->format('d/m/Y'), $start->format('H\hi'), $end->format('H\hi'));
        }

        if (null !== $periodLabel) {
            return \sprintf('du %s au %s · %s', $start->format('d/m/Y'), $end->format('d/m/Y'), $periodLabel);
        }

        return \sprintf('du %s à %s au %s à %s', $start->format('d/m/Y'), $start->format('H\hi'), $end->format('d/m/Y'), $end->format('H\hi'));
    }
}
