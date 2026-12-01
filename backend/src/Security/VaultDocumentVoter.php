<?php

declare(strict_types=1);

namespace App\Security;

use App\Entity\User;
use App\Entity\VaultDocument;
use Symfony\Bundle\SecurityBundle\Security;
use Symfony\Component\Security\Core\Authentication\Token\TokenInterface;
use Symfony\Component\Security\Core\Authorization\Voter\Vote;
use Symfony\Component\Security\Core\Authorization\Voter\Voter;

/**
 * Accès aux documents du coffre-fort :
 *   - l'association propriétaire peut tout faire (CRUD)
 *   - l'administrateur peut lire tous les documents
 *
 * @extends Voter<string, VaultDocument>
 */
final class VaultDocumentVoter extends Voter
{
    public const VIEW   = 'VAULT_VIEW';
    public const MANAGE = 'VAULT_MANAGE';

    public function __construct(private readonly Security $security)
    {
    }

    protected function supports(string $attribute, mixed $subject): bool
    {
        return in_array($attribute, [self::VIEW, self::MANAGE], true)
            && $subject instanceof VaultDocument;
    }

    protected function voteOnAttribute(string $attribute, mixed $subject, TokenInterface $token, ?Vote $vote = null): bool
    {
        $user = $token->getUser();
        if (!$user instanceof User) {
            return false;
        }

        /** @var VaultDocument $document */
        $document = $subject;

        $ownerId = $document->getAssociation()?->getId();
        if (null !== $ownerId && $ownerId === $user->getAssociation()?->getId()) {
            return true;
        }

        // L'admin peut lire mais pas modifier directement.
        return self::VIEW === $attribute && $this->security->isGranted('ROLE_ADMIN');
    }
}
