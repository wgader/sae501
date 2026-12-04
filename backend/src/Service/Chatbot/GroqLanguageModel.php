<?php

declare(strict_types=1);

namespace App\Service\Chatbot;

use Psr\Cache\CacheItemPoolInterface;
use Psr\Log\LoggerInterface;
use Symfony\Component\DependencyInjection\Attribute\AsAlias;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Contracts\HttpClient\Exception\ExceptionInterface;
use Symfony\Contracts\HttpClient\HttpClientInterface;

/**
 * Appel à l’API Groq, compatible OpenAI (https://console.groq.com/docs, POST /openai/v1/chat/completions, mode JSON).
 *
 * La clé ne quitte jamais le serveur et n'apparaît dans aucun journal. Après une panne, l'API
 * n'est plus sollicitée pendant une minute : l'assistant répond aussitôt en mode simplifié au
 * lieu de faire attendre chaque visiteur jusqu'au délai maximal.
 */
#[AsAlias(LanguageModel::class)]
final class GroqLanguageModel implements LanguageModel
{
    private const ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';
    private const PAUSE_KEY = 'chatbot_llm_paused';
    private const PAUSE_SECONDS = 60;

    public function __construct(
        private readonly HttpClientInterface $httpClient,
        private readonly CacheItemPoolInterface $cache,
        private readonly LoggerInterface $logger,
        #[Autowire('%env(string:GROQ_API_KEY)%')]
        private readonly string $apiKey,
        #[Autowire('%env(string:GROQ_MODEL)%')]
        private readonly string $model,
    ) {
    }

    public function complete(array $messages): string
    {
        if ('' === trim($this->apiKey)) {
            throw new LanguageModelUnavailableException('Aucune clé Groq n’est configurée.');
        }
        if ($this->isPaused()) {
            throw new LanguageModelUnavailableException('Le service Groq est en pause après une panne récente.');
        }

        try {
            $response = $this->httpClient->request('POST', self::ENDPOINT, [
                'auth_bearer' => $this->apiKey,
                'json' => $this->payload($messages),
                'timeout' => 8,
                'max_duration' => 12,
            ]);
            $status = $response->getStatusCode();
            if (200 !== $status) {
                throw new LanguageModelUnavailableException(sprintf('Groq a répondu %d.', $status));
            }
            $data = $response->toArray(false);
        } catch (ExceptionInterface $exception) {
            $this->pause(sprintf('Groq injoignable (%s).', $exception::class));
            throw new LanguageModelUnavailableException('Groq est injoignable.', 0, $exception);
        } catch (LanguageModelUnavailableException $exception) {
            $this->pause($exception->getMessage());
            throw $exception;
        }

        $content = $data['choices'][0]['message']['content'] ?? null;
        if (!is_string($content) || '' === trim($content)) {
            $this->logger->warning('Réponse Groq sans contenu exploitable.');
            throw new LanguageModelUnavailableException('Réponse Groq vide.');
        }

        return $content;
    }

    /**
     * Les modèles GPT-OSS raisonnent avant de répondre : ce raisonnement compte dans la limite de
     * jetons. On le garde court et on ne le renvoie pas (https://console.groq.com/docs/reasoning).
     *
     * @param list<array{role: 'system'|'user'|'assistant', content: string}> $messages
     *
     * @return array<string, mixed>
     */
    private function payload(array $messages): array
    {
        $payload = [
            'model' => $this->model,
            'messages' => $messages,
            'response_format' => ['type' => 'json_object'],
            'temperature' => 0.2,
            'max_completion_tokens' => 700,
        ];

        if (str_starts_with($this->model, 'openai/gpt-oss')) {
            $payload['reasoning_effort'] = 'low';
            $payload['include_reasoning'] = false;
            $payload['max_completion_tokens'] = 1500;
        }

        return $payload;
    }

    private function isPaused(): bool
    {
        return $this->cache->getItem(self::PAUSE_KEY)->isHit();
    }

    /** Seul le motif est journalisé : jamais la clé, jamais la question posée. */
    private function pause(string $reason): void
    {
        $this->logger->error('Assistant : appel au modèle impossible, mode simplifié pendant une minute.', ['reason' => $reason]);
        $this->cache->save($this->cache->getItem(self::PAUSE_KEY)->set(true)->expiresAfter(self::PAUSE_SECONDS));
    }
}
