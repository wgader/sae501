<?php

declare(strict_types=1);

namespace App\Service\Chatbot;

use App\Entity\ChatbotUnresolvedQuestion;
use App\Entity\User;
use App\Repository\ChatbotUnresolvedQuestionRepository;
use App\Service\AppSettingsService;
use Doctrine\ORM\EntityManagerInterface;

/**
 * Réponse de l'assistant Féo.
 *
 * - Un membre d'association connecté peut interroger Féo sur les demandes de SON association :
 *   elles sont lues côté serveur à partir de la session, jamais d'un identifiant envoyé.
 * - Suggestion rapide : réponse immédiate, sans appel au modèle.
 * - Question libre : le modèle répond dans un format JSON contrôlé ; s'il est indisponible, une
 *   reconnaissance par mots-clés prend le relais (mode simplifié).
 * - Les boutons proposés viennent d'une liste fermée et sont recalculés ici selon le compte :
 *   connexion demandée pour une démarche protégée, module fermé signalé.
 * - Sans réponse, les coordonnées de la mairie sont proposées et la question est conservée,
 *   anonymisée, pour enrichir l'aide.
 */
final class ChatbotService
{
    public const RETENTION_DAYS = 90;

    public function __construct(
        private readonly LanguageModel $languageModel,
        private readonly ChatbotKnowledge $knowledge,
        private readonly ChatbotPromptBuilder $promptBuilder,
        private readonly ChatbotAccountData $accountData,
        private readonly AppSettingsService $settings,
        private readonly ChatbotUnresolvedQuestionRepository $unresolvedQuestions,
        private readonly EntityManagerInterface $entityManager,
    ) {
    }

    /**
     * @return array{
     *     answer: string,
     *     actions: list<array{id: string, label: string, path: string}>,
     *     resolved: bool,
     *     degraded: bool,
     *     contact: array{email: string, phone: string|null, hours: string|null}|null
     * }
     */
    public function reply(ChatbotRequest $request, ?User $user): array
    {
        $context = ChatbotContext::forUser($user);
        $account = null !== $context->association ? $this->accountData->forAssociation($context->association) : null;

        if (null !== $request->suggestion) {
            if (ChatbotAction::Requests === $request->suggestion && null !== $account) {
                return $this->answer($this->ownRequestsAnswer($account), ChatbotAction::Requests, $context, false);
            }

            return $this->answer($this->knowledge->answerFor($request->suggestion), $request->suggestion, $context, false);
        }

        $message = (string) $request->message;
        try {
            $model = $this->askModel($message, $request->history, $context, $account);
        } catch (LanguageModelUnavailableException) {
            return $this->simplifiedReply($message, $context, $account);
        }

        if (!$model['resolved'] || '' === $model['answer']) {
            return $this->fallback($message, false, '' === $model['answer'] ? null : $model['answer']);
        }

        $reply = $this->answer($model['answer'], $model['action'], $context, false);
        $requestLink = null !== $model['request'] ? $account?->requestLink($model['request']) : null;
        if (null !== $requestLink) {
            array_unshift($reply['actions'], $requestLink);
        }

        return $reply;
    }

    /**
     * Mode simplifié : mots-clés, et bilan des demandes calculé sans IA pour une association.
     *
     * @return array{answer: string, actions: list<array{id: string, label: string, path: string}>, resolved: bool, degraded: bool, contact: array{email: string, phone: string|null, hours: string|null}|null}
     */
    private function simplifiedReply(string $message, ChatbotContext $context, ?ChatbotAccountSnapshot $account): array
    {
        if ($this->knowledge->isAboutOwnRequests($message)) {
            return null !== $account
                ? $this->answer($this->ownRequestsAnswer($account), ChatbotAction::Requests, $context, true)
                : $this->answer('Pour retrouver vos demandes, connectez-vous à l’espace de votre association.', ChatbotAction::Requests, $context, true);
        }

        $action = $this->knowledge->match($message);

        return null !== $action
            ? $this->answer($this->knowledge->answerFor($action), $action, $context, true)
            : $this->fallback($message, true);
    }

    private function ownRequestsAnswer(ChatbotAccountSnapshot $account): string
    {
        $year = (int) (new \DateTimeImmutable('now', new \DateTimeZone('Europe/Paris')))->format('Y');

        return $account->yearSummary($year)."\n\nLe détail de chaque demande est dans votre historique.";
    }

    /**
     * @param list<array{role: 'user'|'assistant', content: string}> $history
     *
     * @return array{answer: string, action: ChatbotAction|null, request: string|null, resolved: bool}
     *
     * @throws LanguageModelUnavailableException
     */
    private function askModel(string $message, array $history, ChatbotContext $context, ?ChatbotAccountSnapshot $account): array
    {
        $campaign = null === $account ? $this->accountData->campaignInfo() : null;
        $raw = $this->languageModel->complete([
            ['role' => 'system', 'content' => $this->promptBuilder->build($context, $account, $campaign)],
            ...$history,
            ['role' => 'user', 'content' => $message],
        ]);

        try {
            $data = json_decode($raw, true, 4, JSON_THROW_ON_ERROR);
        } catch (\JsonException $exception) {
            throw new LanguageModelUnavailableException('Réponse du modèle illisible.', 0, $exception);
        }
        if (!is_array($data) || !is_string($data['answer'] ?? null)) {
            throw new LanguageModelUnavailableException('Réponse du modèle hors format.');
        }

        $action = is_string($data['action'] ?? null) ? ChatbotAction::tryFrom($data['action']) : null;

        return [
            'answer' => ChatbotTextSanitizer::answer($data['answer']),
            'action' => $action,
            'request' => is_string($data['request'] ?? null) ? $data['request'] : null,
            'resolved' => false !== ($data['resolved'] ?? true),
        ];
    }

    /**
     * @return array{answer: string, actions: list<array{id: string, label: string, path: string}>, resolved: true, degraded: bool, contact: null}
     */
    private function answer(string $answer, ?ChatbotAction $action, ChatbotContext $context, bool $degraded): array
    {
        $actions = [];
        if (null !== $action) {
            [$note, $allowed] = $this->access($action, $context);
            if (null !== $note) {
                $answer .= "\n\n".$note;
            }
            $actions = array_map(self::serializeAction(...), $allowed);
        }

        return ['answer' => $answer, 'actions' => $actions, 'resolved' => true, 'degraded' => $degraded, 'contact' => null];
    }

    /**
     * Boutons réellement utilisables par cette personne, et la remarque qui l'explique.
     *
     * @return array{0: string|null, 1: list<ChatbotAction>}
     */
    private function access(ChatbotAction $action, ChatbotContext $context): array
    {
        if ($action->requiresAssociation() && !$context->isAssociation) {
            return [
                'Cette démarche nécessite un compte association validé : connectez-vous, ou créez d’abord le compte de votre association.',
                [ChatbotAction::Login, ChatbotAction::Register],
            ];
        }
        if ($context->isAssociation && in_array($action, [ChatbotAction::Login, ChatbotAction::Register], true)) {
            return [null, [ChatbotAction::Dashboard]];
        }
        if ($context->isAssociation && !$context->allows($action)) {
            return [
                'Ce service n’est pas encore ouvert à votre association : la mairie peut l’activer sur demande.',
                [ChatbotAction::Contact],
            ];
        }

        return [null, [$action]];
    }

    /**
     * @return array{answer: string, actions: list<array{id: string, label: string, path: string}>, resolved: false, degraded: bool, contact: array{email: string, phone: string|null, hours: string|null}}
     */
    private function fallback(string $message, bool $degraded, ?string $modelAnswer = null): array
    {
        $this->rememberUnresolved($message);

        $intro = $degraded
            ? 'Je fonctionne en mode simplifié pour le moment et je n’ai pas reconnu votre demande.'
            : ($modelAnswer ?? 'Je ne suis pas en mesure de répondre précisément à cette question.');

        return [
            'answer' => $intro."\n\nLe service vie associative de la mairie pourra vous aider directement :",
            'actions' => [self::serializeAction(ChatbotAction::Contact)],
            'resolved' => false,
            'degraded' => $degraded,
            'contact' => $this->settings->supportContact(),
        ];
    }

    private function rememberUnresolved(string $message): void
    {
        $question = ChatbotTextSanitizer::anonymize($message);
        if ('' === $question) {
            return;
        }

        $this->unresolvedQuestions->deleteOlderThan(new \DateTimeImmutable(sprintf('-%d days', self::RETENTION_DAYS)));
        $this->entityManager->persist(new ChatbotUnresolvedQuestion($question));
        $this->entityManager->flush();
    }

    /**
     * @return array{id: string, label: string, path: string}
     */
    private static function serializeAction(ChatbotAction $action): array
    {
        return ['id' => $action->value, 'label' => $action->label(), 'path' => $action->path()];
    }
}
