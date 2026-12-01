<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\RoomCategory;
use App\Exception\RoomCategoryInUseException;
use App\Exception\SettingsValidationException;
use App\Repository\RoomCategoryRepository;
use App\Repository\SalleRepository;
use Doctrine\DBAL\Connection;
use Doctrine\DBAL\Platforms\AbstractMySQLPlatform;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\String\Slugger\SluggerInterface;

final class RoomCategoryService
{
    private const DEFAULT_CATEGORIES = [
        'gymnase' => 'Gymnase',
        'salle_polyvalente' => 'Salle polyvalente',
        'salle_reunion' => 'Salle de réunion',
    ];

    public function __construct(
        private readonly RoomCategoryRepository $repository,
        private readonly SalleRepository $salleRepository,
        private readonly EntityManagerInterface $entityManager,
        private readonly Connection $connection,
        private readonly SluggerInterface $slugger,
    ) {
    }

    /**
     * @return list<RoomCategory>
     */
    public function list(): array
    {
        $categories = $this->repository->findAllOrdered();
        if ([] !== $categories) {
            return $categories;
        }

        $defaults = self::DEFAULT_CATEGORIES;
        $isMySql = $this->connection->getDatabasePlatform() instanceof AbstractMySQLPlatform;
        foreach ($this->salleRepository->findDistinctTypologies() as $code) {
            $defaults[$code] ??= mb_convert_case(str_replace(['-', '_'], ' ', $code), MB_CASE_TITLE);
        }
        foreach ($defaults as $code => $label) {
            if ($isMySql) {
                $this->connection->executeStatement(
                    'INSERT IGNORE INTO room_category (code, label) VALUES (?, ?)',
                    [$code, $label],
                );
            } elseif (null === $this->repository->findOneBy(['code' => $code])) {
                $this->entityManager->persist(new RoomCategory($code, $label));
            }
        }
        if (!$isMySql) {
            $this->entityManager->flush();
        }

        return $this->repository->findAllOrdered();
    }

    public function exists(string $code): bool
    {
        foreach ($this->list() as $category) {
            if ($category->getCode() === $code) {
                return true;
            }
        }

        return false;
    }

    public function defaultCode(): string
    {
        $categories = $this->list();
        if ([] === $categories) {
            throw new \LogicException('Le catalogue des typologies doit contenir au moins une catégorie.');
        }
        foreach ($categories as $category) {
            if ('salle_polyvalente' === $category->getCode()) {
                return $category->getCode();
            }
        }

        return $categories[0]->getCode();
    }

    public function create(mixed $label): RoomCategory
    {
        $label = $this->validLabel($label, null);
        $code = $this->uniqueCode($label);
        $category = new RoomCategory($code, $label);
        $this->entityManager->persist($category);
        $this->entityManager->flush();

        return $category;
    }

    public function rename(RoomCategory $category, mixed $label): RoomCategory
    {
        $category->rename($this->validLabel($label, $category));
        $this->entityManager->flush();

        return $category;
    }

    public function delete(RoomCategory $category): void
    {
        $roomCount = $this->salleRepository->countByTypologie($category->getCode());
        if ($roomCount > 0) {
            throw new RoomCategoryInUseException($roomCount);
        }
        if (count($this->repository->findAll()) <= 1) {
            throw new SettingsValidationException(['category' => 'Le catalogue doit garder au moins une typologie.']);
        }

        $this->entityManager->remove($category);
        $this->entityManager->flush();
    }

    /**
     * @return array{id: int|null, code: string, label: string, roomCount: int}
     */
    public function serialize(RoomCategory $category): array
    {
        return [
            'id' => $category->getId(),
            'code' => $category->getCode(),
            'label' => $category->getLabel(),
            'roomCount' => $this->salleRepository->countByTypologie($category->getCode()),
        ];
    }

    /**
     * @return array<string, string>
     */
    public function labels(): array
    {
        $labels = [];
        foreach ($this->list() as $category) {
            $labels[$category->getCode()] = $category->getLabel();
        }

        return $labels;
    }

    private function validLabel(mixed $label, ?RoomCategory $current): string
    {
        $label = is_string($label) ? trim(preg_replace('/\s+/u', ' ', $label) ?? '') : '';
        if ('' === $label) {
            throw new SettingsValidationException(['label' => 'Le nom de la typologie est obligatoire.']);
        }
        if (mb_strlen($label) > RoomCategory::LABEL_MAX_LENGTH) {
            throw new SettingsValidationException(['label' => sprintf('Le nom ne doit pas dépasser %d caractères.', RoomCategory::LABEL_MAX_LENGTH)]);
        }

        $existing = $this->repository->findOneByLabelInsensitive($label);
        if (null !== $existing && $existing !== $current) {
            throw new SettingsValidationException(['label' => 'Une typologie porte déjà ce nom.']);
        }

        return $label;
    }

    private function uniqueCode(string $label): string
    {
        $base = $this->slugger->slug($label)->lower()->toString() ?: 'typologie';
        $base = mb_substr($base, 0, 50);
        $code = $base;
        for ($suffix = 2; null !== $this->repository->findOneBy(['code' => $code]); ++$suffix) {
            $suffixString = '-'.$suffix;
            $code = mb_substr($base, 0, 50 - mb_strlen($suffixString)).$suffixString;
        }

        return $code;
    }
}
