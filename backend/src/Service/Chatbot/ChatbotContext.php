<?php

declare(strict_types=1);

namespace App\Service\Chatbot;

use App\Entity\Association;
use App\Entity\User;

/**
 * Qui parle à l'assistant, déterminé côté serveur à partir de la session : un visiteur, ou un
 * membre d'une association (dont seules les demandes de cette association sont lues).
 */
final readonly class ChatbotContext
{
    /**
     * @param list<string> $activeModules
     */
    private function __construct(
        public bool $isAssociation,
        public array $activeModules,
        public ?Association $association = null,
    ) {
    }

    public static function forUser(?User $user): self
    {
        $association = 'association' === $user?->getTypeCompte() ? $user->getAssociation() : null;
        if (null === $association) {
            return new self(false, []);
        }

        $modules = array_keys(array_filter([
            'subvention' => $association->isModuleSubventionActif(),
            'materiel' => $association->isModuleMaterielActif(),
            'salle' => $association->isModuleSalleActif(),
            'evenement' => $association->isModuleEvenementActif(),
        ]));

        return new self(true, $modules, $association);
    }

    public function allows(ChatbotAction $action): bool
    {
        $module = $action->module();

        return null === $module || in_array($module, $this->activeModules, true);
    }
}
