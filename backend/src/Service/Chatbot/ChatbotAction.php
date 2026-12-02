<?php

declare(strict_types=1);

namespace App\Service\Chatbot;

/**
 * Seules destinations que l'assistant peut proposer. Le modèle de langage choisit un
 * identifiant, jamais une adresse : un lien inventé ou malveillant ne peut pas sortir.
 */
enum ChatbotAction: string
{
    case Equipment = 'materiel';
    case Rooms = 'salles';
    case Campaign = 'campagne';
    case Grants = 'subventions';
    case Events = 'evenements';
    case Requests = 'historique';
    case Dashboard = 'dashboard';
    case Profile = 'profil';
    case Register = 'inscription';
    case Login = 'connexion';
    case PasswordReset = 'mot_de_passe';
    case Contact = 'contact';

    public function path(): string
    {
        return match ($this) {
            self::Equipment => '/materiel',
            self::Rooms => '/salles',
            self::Campaign => '/campagne',
            self::Grants => '/subventions',
            self::Events => '/evenements',
            self::Requests => '/historique',
            self::Dashboard => '/dashboard',
            self::Profile => '/profil',
            self::Register => '/inscription',
            self::Login => '/connexion',
            self::PasswordReset => '/mot-de-passe-oublie',
            self::Contact => '/contact',
        };
    }

    public function label(): string
    {
        return match ($this) {
            self::Equipment => 'Voir le catalogue du matériel',
            self::Rooms => 'Réserver une salle',
            self::Campaign => 'Saisir mes vœux de créneaux annuels',
            self::Grants => 'Déposer une demande de subvention',
            self::Events => 'Déclarer un événement',
            self::Requests => 'Suivre mes demandes',
            self::Dashboard => 'Ouvrir mon tableau de bord',
            self::Profile => 'Modifier mon profil',
            self::Register => 'Créer le compte de mon association',
            self::Login => 'Se connecter',
            self::PasswordReset => 'Réinitialiser mon mot de passe',
            self::Contact => 'Écrire à la mairie',
        };
    }

    /** Démarches réservées à un compte association connecté. */
    public function requiresAssociation(): bool
    {
        return match ($this) {
            self::Register, self::Login, self::PasswordReset, self::Contact => false,
            default => true,
        };
    }

    /** Module que la mairie doit avoir ouvert à l'association, le cas échéant. */
    public function module(): ?string
    {
        return match ($this) {
            self::Equipment => 'materiel',
            self::Rooms, self::Campaign => 'salle',
            self::Grants => 'subvention',
            self::Events => 'evenement',
            default => null,
        };
    }

    /**
     * @return list<string>
     */
    public static function ids(): array
    {
        return array_map(static fn (self $action): string => $action->value, self::cases());
    }
}
