<?php

declare(strict_types=1);

namespace App\Tests\Double;

use App\Service\Chatbot\LanguageModel;
use App\Service\Chatbot\LanguageModelUnavailableException;

/** Modèle de langage de test : renvoie la réponse prévue, ou simule une panne. */
final class FakeLanguageModel implements LanguageModel
{
    /** @var list<list<array{role: string, content: string}>> */
    public array $calls = [];

    private function __construct(private readonly ?string $reply)
    {
    }

    /**
     * @param array<string, mixed> $reply
     */
    public static function replying(array $reply): self
    {
        return new self(json_encode($reply, JSON_THROW_ON_ERROR));
    }

    public static function raw(string $reply): self
    {
        return new self($reply);
    }

    public static function down(): self
    {
        return new self(null);
    }

    public function complete(array $messages): string
    {
        $this->calls[] = $messages;
        if (null === $this->reply) {
            throw new LanguageModelUnavailableException('Panne simulée.');
        }

        return $this->reply;
    }
}
