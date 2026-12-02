<?php

declare(strict_types=1);

namespace App\Exception;

/** Profil d’association refusé : chaque champ en erreur porte son message, affiché sous le champ. */
final class AssociationProfileValidationException extends \InvalidArgumentException
{
    /**
     * @param array<string, string> $errors
     */
    public function __construct(private readonly array $errors)
    {
        parent::__construct('Données invalides.');
    }

    /**
     * @return array<string, string>
     */
    public function getErrors(): array
    {
        return $this->errors;
    }
}
