<?php

declare(strict_types=1);

namespace App\Controller;

use App\Entity\ChatbotUnresolvedQuestion;
use App\Entity\User;
use App\Exception\SettingsValidationException;
use App\Repository\ChatbotUnresolvedQuestionRepository;
use App\Service\AppSettingsService;
use App\Service\Chatbot\ChatbotService;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;
use Symfony\Component\Security\Http\Attribute\IsGranted;

/**
 * Réglages de l'assistant Féo : coordonnées proposées quand il ne sait pas répondre, et
 * questions restées sans réponse pour compléter la FAQ.
 */
#[Route('/api/admin/chatbot')]
#[IsGranted('ROLE_ADMIN')]
final class ChatbotAdministrationController extends AbstractController
{
    private const UNRESOLVED_LIST_LIMIT = 100;

    public function __construct(
        private readonly AppSettingsService $settings,
        private readonly ChatbotUnresolvedQuestionRepository $unresolvedQuestions,
        private readonly EntityManagerInterface $entityManager,
    ) {
    }

    #[Route('/settings', name: 'admin_chatbot_settings_show', methods: ['GET'])]
    public function settings(): JsonResponse
    {
        return $this->json($this->settings->serializeSupportContact());
    }

    #[Route('/settings', name: 'admin_chatbot_settings_update', methods: ['PUT'])]
    public function updateSettings(Request $request, #[CurrentUser] User $agent): JsonResponse
    {
        try {
            $payload = $request->toArray();
        } catch (\Throwable) {
            return $this->json(['message' => 'Le corps de la requête doit être un objet JSON.'], Response::HTTP_BAD_REQUEST);
        }

        try {
            $this->settings->updateSupportContact($payload, $agent);
        } catch (SettingsValidationException $exception) {
            return $this->json(
                ['message' => $exception->getMessage(), 'errors' => $exception->getErrors()],
                Response::HTTP_UNPROCESSABLE_ENTITY,
            );
        }

        return $this->json($this->settings->serializeSupportContact());
    }

    #[Route('/unresolved', name: 'admin_chatbot_unresolved_list', methods: ['GET'])]
    public function unresolved(): JsonResponse
    {
        return $this->json([
            'total' => $this->unresolvedQuestions->countAll(),
            'retentionDays' => ChatbotService::RETENTION_DAYS,
            'items' => array_map(
                static fn (ChatbotUnresolvedQuestion $question): array => [
                    'id' => $question->getId(),
                    'question' => $question->getQuestion(),
                    'createdAt' => $question->getCreatedAt()->format(\DateTimeInterface::ATOM),
                ],
                $this->unresolvedQuestions->findLatest(self::UNRESOLVED_LIST_LIMIT),
            ),
        ]);
    }

    #[Route('/unresolved/{id}', name: 'admin_chatbot_unresolved_delete', requirements: ['id' => '\d+'], methods: ['DELETE'])]
    public function deleteUnresolved(int $id): JsonResponse
    {
        $question = $this->unresolvedQuestions->find($id);
        if (null === $question) {
            return $this->json(['message' => 'Cette question n’existe plus.'], Response::HTTP_NOT_FOUND);
        }

        $this->entityManager->remove($question);
        $this->entityManager->flush();

        return new JsonResponse(null, Response::HTTP_NO_CONTENT);
    }
}
