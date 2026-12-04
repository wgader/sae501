<?php

declare(strict_types=1);

namespace App\Tests\Service\Chatbot;

use App\Service\Chatbot\ChatbotAction;
use App\Service\Chatbot\ChatbotKnowledge;
use App\Service\Chatbot\ChatbotTextSanitizer;
use PHPUnit\Framework\TestCase;

final class ChatbotKnowledgeTest extends TestCase
{
    /**
     * @return iterable<string, array{string, ChatbotAction|null}>
     */
    public static function questions(): iterable
    {
        yield 'matériel' => ['Je voudrais emprunter des tables', ChatbotAction::Equipment];
        yield 'tableau de bord sans confondre avec table' => ['Où est mon tableau de bord ?', ChatbotAction::Dashboard];
        yield 'subvention avec accents' => ['Comment obtenir une aide financière ?', ChatbotAction::Grants];
        yield 'mot de passe' => ['J’ai oublié mon mot de passe', ChatbotAction::PasswordReset];
        yield 'campagne' => ['Je veux un créneau toute l’année pour le club', ChatbotAction::Campaign];
        yield 'hors sujet' => ['Quelle est la météo demain ?', null];
    }

    #[\PHPUnit\Framework\Attributes\DataProvider('questions')]
    public function testKeywordMatching(string $question, ?ChatbotAction $expected): void
    {
        self::assertSame($expected, (new ChatbotKnowledge())->match($question));
    }

    public function testEveryActionHasAnAnswerAndAnInternalPath(): void
    {
        $knowledge = new ChatbotKnowledge();
        foreach (ChatbotAction::cases() as $action) {
            self::assertNotSame('', $knowledge->answerFor($action));
            self::assertMatchesRegularExpression('#^/[a-z/-]+$#', $action->path());
        }
    }

    public function testAnonymizeRemovesContactDetailsAndBankNumbers(): void
    {
        self::assertSame(
            'Mon RIB [numéro], mail [e-mail], site [lien], tél [numéro]',
            ChatbotTextSanitizer::anonymize('Mon RIB FR76 3000 6000 0112 3456 7890 189, mail a.b@c.fr, site https://exemple.fr/x, tél +33 6 12 34 56 78'),
        );
    }

    public function testAnswerIsTruncatedToTheLimit(): void
    {
        $answer = ChatbotTextSanitizer::answer(str_repeat('mot ', 400));

        self::assertLessThanOrEqual(ChatbotTextSanitizer::ANSWER_MAX_LENGTH + 1, mb_strlen($answer));
        self::assertStringEndsWith('…', $answer);
    }
}
