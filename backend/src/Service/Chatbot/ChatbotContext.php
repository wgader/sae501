<?php

declare(strict_types=1);

namespace App\Service\Chatbot;

use App\Entity\User;

/**
 * Ce que l'assistant sait de la personne : connectée ou non, et les modules ouverts à son
 * association. Aucune donnée personnelle ni aucun dossier n'est transmis au modèle.
 */
final readonly class ChatbotContext
{
    /**
     * @param list<string> $activeModules
     */
    private function __construct(
        public bool $isAssociation,
        public array $activeModules,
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

        return new self(true, $modules);
    }

    public function allows(ChatbotAction $action): bool
    {
        $module = $action->module();

        return null === $module || in_array($module, $this->activeModules, true);
    }
}
