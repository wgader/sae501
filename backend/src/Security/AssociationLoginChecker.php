<?php

declare(strict_types=1);

namespace App\Security;

use App\Entity\User;
use Symfony\Component\Security\Core\Authentication\Token\TokenInterface;
use Symfony\Component\Security\Core\Exception\CustomUserMessageAccountStatusException;
use Symfony\Component\Security\Core\User\UserCheckerInterface;
use Symfony\Component\Security\Core\User\UserInterface;

/**
 * Connexion de l’espace associations : mêmes contrôles qu’AccountStatusChecker, puis refus des
 * comptes mairie (agents, administrateurs), qui passent par l’espace agents.
 * Le refus n’intervient qu’après la vérification du mot de passe, pour ne rien révéler à un tiers.
 */
final class AssociationLoginChecker implements UserCheckerInterface
{
    public function __construct(private readonly AccountStatusChecker $accountStatus)
    {
    }

    public function checkPreAuth(UserInterface $user): void
    {
        $this->accountStatus->checkPreAuth($user);
    }

    public function checkPostAuth(UserInterface $user, ?TokenInterface $token = null): void
    {
        $this->accountStatus->checkPostAuth($user, $token);

        if ($user instanceof User && 'association' !== $user->getTypeCompte()) {
            throw new CustomUserMessageAccountStatusException('Ce compte est un compte agent : connectez-vous depuis l’espace agents.');
        }
    }
}
