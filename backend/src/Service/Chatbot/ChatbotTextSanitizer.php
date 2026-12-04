<?php

declare(strict_types=1);

namespace App\Service\Chatbot;

/**
 * Nettoyage des textes de l'assistant. Les réponses du modèle sont traitées comme non fiables :
 * texte brut, sans balise, sans lien ni mise en forme, et de longueur bornée.
 */
final class ChatbotTextSanitizer
{
    public const ANSWER_MAX_LENGTH = 900;

    public static function answer(string $text): string
    {
        $text = html_entity_decode(strip_tags($text), ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $text = self::withoutLinks($text, '');
        // Mise en forme Markdown retirée : le widget affiche du texte brut.
        $text = (string) preg_replace('/[*_`#>|]+/u', '', $text);
        $text = (string) preg_replace('/\[([^\]]*)\]\([^)]*\)/u', '$1', $text);
        $text = ChatbotRequest::clean($text);
        $text = (string) preg_replace('/\n{3,}/', "\n\n", $text);

        if (mb_strlen($text) <= self::ANSWER_MAX_LENGTH) {
            return $text;
        }

        $cut = mb_substr($text, 0, self::ANSWER_MAX_LENGTH);
        $lastSpace = mb_strrpos($cut, ' ');

        return rtrim(false === $lastSpace ? $cut : mb_substr($cut, 0, $lastSpace), ' ,;:').'…';
    }

    /**
     * Question conservée pour améliorer l'assistant : e-mails, liens, numéros (téléphone, RIB,
     * SIRET…) remplacés avant tout enregistrement.
     */
    public static function anonymize(string $text): string
    {
        $text = (string) preg_replace('/[^\s@,;:]+@[^\s@,;:]+\.[a-z]{2,}/iu', '[e-mail]', $text);
        $text = self::withoutLinks($text, '[lien]');
        $text = (string) preg_replace('/\b[A-Z]{2}\d{2}(?:[ ]?[A-Z0-9]{4}){2,7}(?:[ ]?[A-Z0-9]{1,4})?\b/u', '[numéro]', $text);
        $text = (string) preg_replace('/\+?\d[\d .\-\/]{4,}\d/u', '[numéro]', $text);
        $text = (string) preg_replace('/\s+/u', ' ', $text);

        return trim($text);
    }

    private static function withoutLinks(string $text, string $replacement): string
    {
        return (string) preg_replace('~\b(?:https?://|www\.)[^\s,;]+|\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:fr|com|net|org|io|info|eu)(?:/[^\s,;]*)?\b~iu', $replacement, $text);
    }
}
