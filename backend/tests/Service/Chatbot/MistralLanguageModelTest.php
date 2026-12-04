<?php

declare(strict_types=1);

namespace App\Tests\Service\Chatbot;

use App\Service\Chatbot\LanguageModelUnavailableException;
use App\Service\Chatbot\MistralLanguageModel;
use PHPUnit\Framework\TestCase;
use Psr\Log\NullLogger;
use Symfony\Component\Cache\Adapter\ArrayAdapter;
use Symfony\Component\HttpClient\MockHttpClient;
use Symfony\Component\HttpClient\Response\MockResponse;

final class MistralLanguageModelTest extends TestCase
{
    private const MESSAGES = [['role' => 'user', 'content' => 'Bonjour']];

    public function testSendsJsonModeRequestWithBearerKey(): void
    {
        $sent = [];
        $client = new MockHttpClient(static function (string $method, string $url, array $options) use (&$sent): MockResponse {
            $sent = ['method' => $method, 'url' => $url, 'options' => $options];

            return new MockResponse(json_encode(['choices' => [['message' => ['content' => '{"answer":"Salut"}']]]], JSON_THROW_ON_ERROR));
        });
        $model = new MistralLanguageModel($client, new ArrayAdapter(), new NullLogger(), 'cle-de-test', 'mistral-small-latest');

        self::assertSame('{"answer":"Salut"}', $model->complete(self::MESSAGES));
        self::assertSame('POST', $sent['method']);
        self::assertSame('https://api.mistral.ai/v1/chat/completions', $sent['url']);
        self::assertContains('Authorization: Bearer cle-de-test', $sent['options']['headers']);
        $body = json_decode($sent['options']['body'], true, 512, JSON_THROW_ON_ERROR);
        self::assertSame(['type' => 'json_object'], $body['response_format']);
        self::assertSame('mistral-small-latest', $body['model']);
    }

    public function testMissingKeyIsAnOutageWithoutAnyCall(): void
    {
        $client = new MockHttpClient(static fn (): never => throw new \LogicException('Aucun appel attendu.'));
        $model = new MistralLanguageModel($client, new ArrayAdapter(), new NullLogger(), '', 'mistral-small-latest');

        $this->expectException(LanguageModelUnavailableException::class);
        $model->complete(self::MESSAGES);
    }

    public function testFailureMakesTheModelPauseInsteadOfRetryingEachTime(): void
    {
        $calls = 0;
        $client = new MockHttpClient(static function () use (&$calls): MockResponse {
            ++$calls;

            return new MockResponse('{"message":"quota"}', ['http_code' => 429]);
        });
        $model = new MistralLanguageModel($client, new ArrayAdapter(), new NullLogger(), 'cle-de-test', 'mistral-small-latest');

        foreach ([1, 2] as $attempt) {
            try {
                $model->complete(self::MESSAGES);
                self::fail('Une panne était attendue.');
            } catch (LanguageModelUnavailableException) {
            }
        }

        self::assertSame(1, $calls);
    }

    public function testTimeoutIsAnOutage(): void
    {
        $client = new MockHttpClient([new MockResponse([''], ['error' => 'délai dépassé'])]);
        $model = new MistralLanguageModel($client, new ArrayAdapter(), new NullLogger(), 'cle-de-test', 'mistral-small-latest');

        $this->expectException(LanguageModelUnavailableException::class);
        $model->complete(self::MESSAGES);
    }
}
