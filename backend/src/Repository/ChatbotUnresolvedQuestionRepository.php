<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\ChatbotUnresolvedQuestion;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<ChatbotUnresolvedQuestion>
 */
class ChatbotUnresolvedQuestionRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, ChatbotUnresolvedQuestion::class);
    }

    /**
     * @return list<ChatbotUnresolvedQuestion>
     */
    public function findLatest(int $limit): array
    {
        /** @var list<ChatbotUnresolvedQuestion> $questions */
        $questions = $this->createQueryBuilder('q')
            ->orderBy('q.createdAt', 'DESC')
            ->addOrderBy('q.id', 'DESC')
            ->setMaxResults($limit)
            ->getQuery()
            ->getResult();

        return $questions;
    }

    public function countAll(): int
    {
        return $this->count([]);
    }

    /** Durée de conservation limitée : les questions plus anciennes sont supprimées. */
    public function deleteOlderThan(\DateTimeImmutable $limit): int
    {
        return (int) $this->createQueryBuilder('q')
            ->delete()
            ->where('q.createdAt < :limit')
            ->setParameter('limit', $limit)
            ->getQuery()
            ->execute();
    }
}
