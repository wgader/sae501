<?php

declare(strict_types=1);

namespace App\Service\Chatbot;

/**
 * Modèle de langage interrogé par l'assistant. Toute panne (clé absente, délai dépassé,
 * quota, réponse illisible) se traduit par LanguageModelUnavailableException.
 */
interface LanguageModel
{
    /**
     * @param list<array{role: 'system'|'user'|'assistant', content: string}> $messages
     *
     * @return string contenu JSON produit par le modèle
     *
     * @throws LanguageModelUnavailableException
     */
    public function complete(array $messages): string;
}
