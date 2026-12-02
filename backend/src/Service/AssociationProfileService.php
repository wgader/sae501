<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\Association;
use App\Entity\User;
use App\Exception\AssociationProfileValidationException;
use App\Repository\UserRepository;
use Symfony\Component\Validator\Validator\ValidatorInterface;

/**
 * Mise à jour de l’identité d’une association (nom, adhérents, catégorie) et de son contact
 * (prénom, nom, e-mail, téléphone). Partagée par le profil de l’association et par la mairie :
 * seuls les champs présents dans la requête sont modifiés.
 */
final class AssociationProfileService
{
    public function __construct(
        private readonly UserRepository $userRepository,
        private readonly ValidatorInterface $validator,
    ) {
    }

    /**
     * Applique les champs reçus sans rien enregistrer : l’appelant valide puis enregistre.
     *
     * @param array<string, mixed> $fields nom, nombreMembres, categorie
     *
     * @return array<string, string> erreurs par champ
     */
    public function applyAssociation(Association $association, array $fields): array
    {
        $errors = [];

        if (array_key_exists('nom', $fields)) {
            $nom = is_string($fields['nom']) ? trim($fields['nom']) : '';
            if ('' === $nom) {
                $errors['nom'] = 'Le nom de l’association est obligatoire.';
            } else {
                $association->setNom($nom);
            }
        }

        if (array_key_exists('nombreMembres', $fields)) {
            $members = $fields['nombreMembres'];
            if (null === $members || '' === $members) {
                $association->setNombreMembres(null);
            } elseif (is_int($members) || (is_string($members) && ctype_digit($members) && strlen($members) <= 9)) {
                // La borne haute (MAX_MEMBERS) est vérifiée par la contrainte de l’entité.
                $association->setNombreMembres((int) $members);
            } else {
                $errors['nombreMembres'] = 'Le nombre d’adhérents doit être un nombre entier.';
            }
        }

        if (array_key_exists('categorie', $fields)) {
            $category = $fields['categorie'];
            if (null === $category || '' === $category) {
                $association->setCategorie(null);
            } elseif (is_string($category)) {
                $association->setCategorie($category);
            } else {
                $errors['categorie'] = 'Choisissez une catégorie de la liste.';
            }
        }

        return $errors;
    }

    /**
     * @param array<string, mixed> $fields prenom, nom, email, telephone
     *
     * @return array<string, string> erreurs par champ
     */
    public function applyContact(User $user, array $fields): array
    {
        $errors = [];

        foreach (['prenom' => 'Le prénom est obligatoire.', 'nom' => 'Le nom est obligatoire.'] as $field => $message) {
            if (!array_key_exists($field, $fields)) {
                continue;
            }
            $value = is_string($fields[$field]) ? trim($fields[$field]) : '';
            if ('' === $value) {
                $errors[$field] = $message;
            } elseif ('prenom' === $field) {
                $user->setPrenom($value);
            } else {
                $user->setNom($value);
            }
        }

        if (array_key_exists('email', $fields)) {
            if (!is_string($fields['email']) || '' === trim($fields['email'])) {
                $errors['email'] = "L'adresse email est obligatoire.";
            } else {
                $user->setEmail(trim($fields['email']));
                if ($this->userRepository->emailBelongsToAnotherUser($user->getEmail() ?? '', $user->getId())) {
                    $errors['email'] = 'Cette adresse email est déjà utilisée.';
                }
            }
        }

        if (array_key_exists('telephone', $fields)) {
            if (null !== $fields['telephone'] && !is_string($fields['telephone'])) {
                $errors['telephone'] = 'Le numéro de téléphone est invalide.';
            } else {
                $telephone = is_string($fields['telephone']) ? trim($fields['telephone']) : null;
                $user->setTelephone('' === $telephone ? null : $telephone);
            }
        }

        return $errors;
    }

    /**
     * Contraintes des entités (longueurs, catégorie de la liste, adhérents positifs…).
     *
     * @return array<string, string> erreurs par champ
     */
    public function validate(Association|User $entity): array
    {
        $errors = [];
        foreach ($this->validator->validate($entity) as $violation) {
            $errors[$violation->getPropertyPath()] = (string) $violation->getMessage();
        }

        return $errors;
    }

    /**
     * Lève l’exception si des erreurs ont été relevées.
     *
     * @param array<string, string> $errors
     */
    public function assertValid(array $errors): void
    {
        if ([] !== $errors) {
            throw new AssociationProfileValidationException($errors);
        }
    }
}
