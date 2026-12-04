<?php

declare(strict_types=1);

namespace App\Entity;

use App\Repository\ChatbotUnresolvedQuestionRepository;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;

/**
 * Question à laquelle l'assistant n'a pas su répondre. Anonyme par construction : ni compte,
 * ni adresse IP, et le texte est expurgé (e-mails, téléphones, liens) avant d'être enregistré.
 */
#[ORM\Entity(repositoryClass: ChatbotUnresolvedQuestionRepository::class)]
#[ORM\Table(name: 'chatbot_unresolved_question')]
#[ORM\Index(name: 'idx_chatbot_unresolved_created', columns: ['created_at'])]
class ChatbotUnresolvedQuestion
{
    public const MAX_LENGTH = 300;

    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\Column(length: self::MAX_LENGTH)]
    private string $question;

    #[ORM\Column(type: Types::DATETIME_IMMUTABLE)]
    private \DateTimeImmutable $createdAt;

    public function __construct(string $question)
    {
        $this->question = mb_substr($question, 0, self::MAX_LENGTH);
        $this->createdAt = new \DateTimeImmutable();
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getQuestion(): string
    {
        return $this->question;
    }

    public function getCreatedAt(): \DateTimeImmutable
    {
        return $this->createdAt;
    }
}
