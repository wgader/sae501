<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\RoomCategory;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<RoomCategory>
 */
class RoomCategoryRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, RoomCategory::class);
    }

    /**
     * @return list<RoomCategory>
     */
    public function findAllOrdered(): array
    {
        /** @var list<RoomCategory> */
        return $this->createQueryBuilder('c')
            ->orderBy('c.label', 'ASC')
            ->getQuery()
            ->getResult();
    }

    public function findOneByLabelInsensitive(string $label): ?RoomCategory
    {
        /** @var RoomCategory|null */
        return $this->createQueryBuilder('c')
            ->andWhere('LOWER(c.label) = :label')
            ->setParameter('label', mb_strtolower($label))
            ->getQuery()
            ->getOneOrNullResult();
    }
}
