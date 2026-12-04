<?php

declare(strict_types=1);

namespace App\Controller;

use App\Entity\User;
use App\Service\Chatbot\ChatbotRequest;
use App\Service\Chatbot\ChatbotService;
use App\Service\Chatbot\ChatbotValidationException;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\RateLimiter\RateLimiterFactory;
use Symfony\Component\Routing\Attribute\Route;

/**
 * Assistant Féo, ouvert aux visiteurs comme aux associations connectées. Le compte éventuel ne
 * sert qu'à adapter les boutons proposés : aucune donnée d'un dossier n'est lue ni renvoyée.
 */
#[Route('/api/chatbot')]
final class ChatbotController extends AbstractController
{
    public function __construct(
        private readonly ChatbotService $chatbot,
        #[Autowire(service: 'limiter.chatbot_burst')]
        private readonly RateLimiterFactory $burstLimiter,
        #[Autowire(service: 'limiter.chatbot_daily')]
        private readonly RateLimiterFactory $dailyLimiter,
    ) {
    }

    #[Route('/message', name: 'api_chatbot_message', methods: ['POST'])]
    public function message(Request $request): JsonResponse
    {
        $ip = (string) $request->getClientIp();
        $burst = $this->burstLimiter->create($ip)->consume();
        if (!$burst->isAccepted()) {
            return $this->tooManyRequests('Vous écrivez un peu vite : patientez une minute avant de reposer une question.', $burst->getRetryAfter());
        }
        $daily = $this->dailyLimiter->create($ip)->consume();
        if (!$daily->isAccepted()) {
            return $this->tooManyRequests('Vous avez atteint le nombre de questions du jour. Revenez demain ou contactez la mairie.', $daily->getRetryAfter());
        }

        try {
            $chatRequest = ChatbotRequest::fromPayload($request->toArray());
        } catch (ChatbotValidationException $exception) {
            return $this->json(['message' => $exception->getMessage()], Response::HTTP_UNPROCESSABLE_ENTITY);
        } catch (\Throwable) {
            return $this->json(['message' => 'Le contenu du message est invalide.'], Response::HTTP_BAD_REQUEST);
        }

        $user = $this->getUser();

        return $this->json($this->chatbot->reply($chatRequest, $user instanceof User ? $user : null));
    }

    private function tooManyRequests(string $message, \DateTimeImmutable $retryAfter): JsonResponse
    {
        $seconds = max(1, $retryAfter->getTimestamp() - time());

        return $this->json(['message' => $message], Response::HTTP_TOO_MANY_REQUESTS, ['Retry-After' => (string) $seconds]);
    }
}
