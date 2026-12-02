<?php

declare(strict_types=1);

namespace App\Entity;

use App\Repository\RoomCategoryRepository;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity(repositoryClass: RoomCategoryRepository::class)]
#[ORM\Table(name: 'room_category')]
#[ORM\UniqueConstraint(name: 'uniq_room_category_code', columns: ['code'])]
#[ORM\UniqueConstraint(name: 'uniq_room_category_label', columns: ['label'])]
class RoomCategory
{
    public const LABEL_MAX_LENGTH = 100;

    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    // @phpstan-ignore property.unusedType (Doctrine assigns generated identifiers during flush.)
    private ?int $id = null;

    #[ORM\Column(length: 50)]
    private string $code;

    #[ORM\Column(length: self::LABEL_MAX_LENGTH)]
    private string $label;

    public function __construct(string $code, string $label)
    {
        $this->code = $code;
        $this->label = $label;
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getCode(): string
    {
        return $this->code;
    }

    public function getLabel(): string
    {
        return $this->label;
    }

    public function rename(string $label): void
    {
        $this->label = $label;
    }
}
