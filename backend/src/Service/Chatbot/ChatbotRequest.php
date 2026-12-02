<?php

declare(strict_types=1);

namespace App\Service\Chatbot;

/**
 * Message reçu du widget, contrôlé avant tout traitement : une question libre ou une
 * suggestion rapide, et au plus quelques échanges précédents pour garder le fil.
 */
final readonly class ChatbotRequest
{
    public const MESSAGE_MAX_LENGTH = 500;
    public const HISTORY_MAX_ITEMS = 6;
    public const HISTORY_ITEM_MAX_LENGTH = 1000;

    /**
     * @param list<array{role: 'user'|'assistant', content: string}> $history
     */
    private function __construct(
        public ?string $message,
        public ?ChatbotAction $suggestion,
        public array $history,
    ) {
    }

    /**
     * @param array<mixed> $payload
     *
     * @throws ChatbotValidationException
     */
    public static function fromPayload(array $payload): self
    {
        $suggestion = $payload['suggestion'] ?? null;
        if (null !== $suggestion) {
            $action = is_string($suggestion) ? ChatbotAction::tryFrom($suggestion) : null;
            if (null === $action) {
                throw new ChatbotValidationException('Cette suggestion n’existe pas.');
            }

            return new self(null, $action, []);
        }

        $message = $payload['message'] ?? null;
        if (!is_string($message)) {
            throw new ChatbotValidationException('Écrivez votre question.');
        }
        $message = self::clean($message);
        if ('' === $message) {
            throw new ChatbotValidationException('Écrivez votre question.');
        }
        if (mb_strlen($message) > self::MESSAGE_MAX_LENGTH) {
            throw new ChatbotValidationException(sprintf('Votre question ne doit pas dépasser %d caractères.', self::MESSAGE_MAX_LENGTH));
        }

        return new self($message, null, self::history($payload['history'] ?? []));
    }

    /** Retire les caractères de contrôle et resserre les espaces. */
    public static function clean(string $text): string
    {
        $text = (string) preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F\x{200B}-\x{200F}\x{2028}-\x{202E}\x{FEFF}]/u', '', $text);

        return trim((string) preg_replace('/[ \t]+/', ' ', $text));
    }

    /**
     * Échanges précédents : seuls les derniers sont gardés, chacun raccourci. Le contenu reste une
     * donnée non fiable (il vient du navigateur) et ne donne aucun droit supplémentaire.
     *
     * @return list<array{role: 'user'|'assistant', content: string}>
     */
    private static function history(mixed $history): array
    {
        if (!is_array($history) || !array_is_list($history)) {
            throw new ChatbotValidationException('L’historique de la conversation est invalide.');
        }

        $items = [];
        foreach (array_slice($history, -self::HISTORY_MAX_ITEMS) as $item) {
            $role = is_array($item) ? ($item['role'] ?? null) : null;
            $content = is_array($item) ? ($item['content'] ?? null) : null;
            if (!in_array($role, ['user', 'assistant'], true) || !is_string($content)) {
                throw new ChatbotValidationException('L’historique de la conversation est invalide.');
            }
            $content = mb_substr(self::clean($content), 0, self::HISTORY_ITEM_MAX_LENGTH);
            if ('' !== $content) {
                $items[] = ['role' => $role, 'content' => $content];
            }
        }

        return $items;
    }
}
