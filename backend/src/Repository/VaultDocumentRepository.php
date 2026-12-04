<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\Association;
use App\Entity\VaultDocument;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<VaultDocument>
 */
class VaultDocumentRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, VaultDocument::class);
    }

    /**
     * Retourne les documents actifs (non supprimés) d'une association, triés par type puis date de création.
     *
     * @return VaultDocument[]
     */
    public function findActiveByAssociation(Association $association): array
    {
        return $this->createQueryBuilder('v')
            ->where('v.association = :association')
            ->andWhere('v.deletedAt IS NULL')
            ->setParameter('association', $association)
            ->orderBy('v.documentType', 'ASC')
            ->addOrderBy('v.createdAt', 'DESC')
            ->getQuery()
            ->getResult();
    }

    public function countActiveByAssociation(Association $association): int
    {
        return (int) $this->createQueryBuilder('v')
            ->select('COUNT(v.id)')
            ->where('v.association = :association')
            ->andWhere('v.deletedAt IS NULL')
            ->setParameter('association', $association)
            ->getQuery()
            ->getSingleScalarResult();
    }

    /**
     * Vérifie qu'un VaultDocument appartient bien à l'association et est actif.
     */
    public function findOneActiveByIdAndAssociation(int $id, Association $association): ?VaultDocument
    {
        return $this->createQueryBuilder('v')
            ->where('v.id = :id')
            ->andWhere('v.association = :association')
            ->andWhere('v.deletedAt IS NULL')
            ->setParameter('id', $id)
            ->setParameter('association', $association)
            ->getQuery()
            ->getOneOrNullResult();
    }

    /**
     * Retourne les documents valides (non expirés) d'une association pouvant être réutilisés.
     *
     * @return VaultDocument[]
     */
    public function findUsableByAssociation(Association $association): array
    {
        $today = new \DateTimeImmutable('today');

        return $this->createQueryBuilder('v')
            ->where('v.association = :association')
            ->andWhere('v.deletedAt IS NULL')
            ->andWhere('v.expiresAt IS NULL OR v.expiresAt >= :today')
            ->setParameter('association', $association)
            ->setParameter('today', $today)
            ->orderBy('v.documentType', 'ASC')
            ->addOrderBy('v.expiresAt', 'ASC')
            ->getQuery()
            ->getResult();
    }

    /**
     * Vérifie que tous les IDs fournis correspondent à des documents valides de l'association.
     * Retourne les documents correspondants (peut être moins que le nombre d'IDs si certains sont expirés ou inexistants).
     *
     * @param int[] $ids
     * @return VaultDocument[]
     */
    public function findUsableByIdsAndAssociation(array $ids, Association $association): array
    {
        if ([] === $ids) {
            return [];
        }

        $today = new \DateTimeImmutable('today');

        return $this->createQueryBuilder('v')
            ->where('v.id IN (:ids)')
            ->andWhere('v.association = :association')
            ->andWhere('v.deletedAt IS NULL')
            ->andWhere('v.expiresAt IS NULL OR v.expiresAt >= :today')
            ->setParameter('ids', $ids)
            ->setParameter('association', $association)
            ->setParameter('today', $today)
            ->getQuery()
            ->getResult();
    }
}
