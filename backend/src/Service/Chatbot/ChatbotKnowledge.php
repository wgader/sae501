<?php

declare(strict_types=1);

namespace App\Service\Chatbot;

/**
 * Connaissances fixes de l'assistant : réponses des suggestions rapides, reconnaissance par
 * mots-clés (mode simplifié) et description des démarches transmise au modèle.
 */
final class ChatbotKnowledge
{
    /** Suggestions rapides proposées à l'ouverture, dans cet ordre. */
    public const SUGGESTIONS = [
        ChatbotAction::Equipment,
        ChatbotAction::Rooms,
        ChatbotAction::Grants,
        ChatbotAction::Requests,
        ChatbotAction::Register,
    ];

    /** Questions sur les demandes de l'association elle-même (« qu'ai-je déposé ? »). */
    private const OWN_REQUESTS_KEYWORDS = [
        'mes demandes', 'mes dossiers', 'mes reservations', 'nos demandes', 'nos dossiers', 'nos reservations',
        'j ai depose', 'ai je depose', 'on a depose', 'avons depose', 'j ai demande', 'deja depose',
        'deja demande', 'mes subventions', 'mes prets', 'en cours pour nous', 'depose cette annee',
    ];

    /**
     * Mots-clés (sans accents, en minuscules) de chaque démarche, du plus spécifique au plus général.
     *
     * @var array<string, list<string>>
     */
    private const KEYWORDS = [
        'mot_de_passe' => ['mot de passe', 'mdp', 'identifiant oublie'],
        'dashboard' => ['tableau de bord', 'mon espace'],
        'campagne' => ['campagne', 'voeu', 'creneau annuel', 'creneaux annuels', 'saison', 'toute l annee', 'chaque semaine', 'hebdomadaire'],
        'materiel' => ['materiel', 'emprunt', 'emprunter', 'pret', 'preter', 'barnum', 'chaise', 'table', 'tente', 'sono', 'grille', 'podium'],
        'salles' => ['salle', 'gymnase', 'local', 'reserver un lieu', 'reunion'],
        'subventions' => ['subvention', 'aide financiere', 'financement', 'financer', 'argent', 'budget', 'rib', 'dotation'],
        'evenements' => ['evenement', 'manifestation', 'fete', 'tournoi', 'concert', 'brocante', 'declarer'],
        'historique' => ['suivre', 'suivi', 'dossier', 'statut', 'ou en est', 'historique', 'reponse de la mairie', 'demande en cours'],
        'profil' => ['profil', 'logo', 'photo', 'adresse de l association', 'nombre d adherents', 'president', 'coordonnees'],
        'inscription' => ['inscrire', 'inscription', 'creer un compte', 'nouveau compte', 'nouvelle association', 'adherer'],
        'connexion' => ['connexion', 'connecter', 'se connecter', 'login'],
        'contact' => ['contacter', 'contact', 'telephone', 'joindre', 'parler a quelqu', 'horaires de la mairie'],
    ];

    /** Réponse immédiate d'une suggestion rapide ou d'un mot-clé reconnu. */
    public function answerFor(ChatbotAction $action): string
    {
        return match ($action) {
            ChatbotAction::Equipment => 'Pour emprunter du matériel : choisissez les articles dans le catalogue (filtres par catégorie, stock affiché), indiquez vos dates de retrait et de restitution aux horaires du service de prêt, puis envoyez la demande. La mairie la valide et vous êtes notifié à chaque étape.',
            ChatbotAction::Rooms => 'Pour réserver une salle ponctuellement : indiquez vos dates, horaires et le nombre de personnes, seules les salles libres s’affichent. Le créneau est bloqué dès votre demande, puis la mairie confirme. Pour un créneau toute l’année, passez plutôt par la campagne de vœux.',
            ChatbotAction::Campaign => 'Pour un créneau régulier toute la saison : pendant la campagne annuelle, saisissez vos vœux (salle, jour, horaires, fréquence, public et effectif), vérifiez le récapitulatif puis transmettez-le. Après la clôture, la mairie attribue ou refuse chaque vœu avec un motif.',
            ChatbotAction::Grants => 'Pour demander une subvention : choisissez le type d’aide (fonctionnement ou projet), détaillez le budget, ajoutez votre RIB et les pièces demandées, puis transmettez le dossier. Le brouillon est enregistré à chaque étape et la mairie peut vous demander un complément avant sa décision.',
            ChatbotAction::Events => 'Pour déclarer un évènement : décrivez-le (nom, type, dates, lieu, contact le jour J), joignez les documents utiles en PDF ou image, puis envoyez. La mairie en prend connaissance et vous le suivez dans l’historique.',
            ChatbotAction::Requests => 'Toutes vos demandes (matériel, salles, subventions, évènements) sont regroupées dans l’historique avec leur statut. Une notification et un e-mail vous préviennent à chaque décision de la mairie.',
            ChatbotAction::Dashboard => 'Votre tableau de bord résume vos demandes en cours et les prochaines échéances de votre association.',
            ChatbotAction::Profile => 'Depuis votre profil, vous modifiez le nom, la catégorie, le nombre d’adhérents, les coordonnées et la photo de votre association.',
            ChatbotAction::Register => 'Le compte se crée au nom de l’association, par son président ou un membre du bureau. Après vérification de votre adresse e-mail, la mairie valide l’inscription et vous recevez un e-mail pour choisir votre mot de passe.',
            ChatbotAction::Login => 'Connectez-vous avec l’adresse e-mail et le mot de passe du compte de votre association.',
            ChatbotAction::PasswordReset => 'Mot de passe oublié ? Indiquez l’adresse e-mail du compte : vous recevrez un lien pour en choisir un nouveau.',
            ChatbotAction::Contact => 'Vous pouvez écrire directement au service vie associative de la mairie grâce au formulaire de contact.',
        };
    }

    /** Démarche reconnue par mots-clés, utilisée quand le modèle de langage est indisponible. */
    public function match(string $question): ?ChatbotAction
    {
        $text = self::normalize($question);
        foreach (self::KEYWORDS as $action => $keywords) {
            if (self::containsAny($text, $keywords)) {
                return ChatbotAction::from($action);
            }
        }

        return null;
    }

    public function isAboutOwnRequests(string $question): bool
    {
        return self::containsAny(self::normalize($question), self::OWN_REQUESTS_KEYWORDS);
    }

    /** Fonctionnement détaillé de la plateforme, pour le message système du modèle. */
    public function platformDetails(): string
    {
        return <<<'TEXT'
            - Compte : un seul compte par association, créé par le président ou un membre du bureau. L’adresse e-mail est vérifiée, puis la mairie valide l’inscription ; un e-mail permet alors de choisir le mot de passe. La mairie peut suspendre un compte. Les agents de la mairie ont un espace séparé.
            - Modules : subventions, matériel, salles et évènements. La mairie peut ouvrir ou fermer chaque module pour une association ; un module fermé n’apparaît pas dans son espace.
            - Profil : nom, catégorie, nombre d’adhérents (100 000 au plus), coordonnées et photo de l’association, modifiables par l’association et par la mairie.
            - Statuts des demandes : « En attente de validation par la mairie » ou « En attente » (déposée, pas encore étudiée), « En cours de traitement », « Complément requis » (la mairie attend une pièce ou une précision : ouvrir la demande pour répondre), « Validée » (acceptée), « Refusée » (avec un motif), « Annulée », « Clôturée », « Matériel restitué ». Une notification et un e-mail signalent chaque changement.
            - Subventions : deux types, fonctionnement de l’association ou projet précis. Le formulaire guide pas à pas (présentation, budget avec dépenses et recettes, montant demandé, RIB vérifié, justificatifs demandés par la mairie). Le brouillon est enregistré automatiquement et peut être repris plus tard ; une demande transmise ne se modifie plus, sauf complément demandé par la mairie.
            - Matériel : catalogue par catégorie avec le stock disponible sur les dates choisies, quantité et durée de prêt parfois limitées par la mairie. Retrait et restitution aux horaires du service de prêt ; un bon de réservation PDF est disponible une fois la demande validée. Une demande peut être annulée tant qu’elle n’est pas retirée.
            - Salles : réservation ponctuelle sur quelques jours (seules les salles libres sont proposées, le créneau est bloqué dès la demande, la mairie confirme) ; la carte des salles aide à choisir. Pour un créneau régulier toute la saison, il faut passer par la campagne annuelle.
            - Campagne annuelle de créneaux : la mairie ouvre une période de dépôt des vœux. L’association saisit un ou plusieurs vœux (salle, jour, horaires, fréquence hebdomadaire ou autre, activité, public, effectif), vérifie le récapitulatif et transmet ; un e-mail confirme l’envoi. Après la clôture, la mairie arbitre : chaque vœu est attribué ou refusé avec un motif, et les créneaux attribués apparaissent dans l’historique. Les réservations ponctuelles restent possibles pendant la campagne, dans l’ordre d’arrivée.
            - Évènements : déclaration d’une manifestation (nom, type, dates, lieu, contact le jour J) avec les pièces utiles (PDF ou image, 10 Mo par fichier). La mairie en prend connaissance.
            - Historique : toutes les demandes de l’association, filtrables par type, statut et année, avec le détail, les dates clés, les pièces jointes et le motif de décision.
            - Contact : formulaire de contact du site, ou coordonnées du service vie associative.
            TEXT;
    }

    /** Description des démarches pour le message système du modèle. */
    public function platformGuide(): string
    {
        $lines = [];
        foreach (ChatbotAction::cases() as $action) {
            $lines[] = sprintf('- [%s] %s', $action->value, $this->answerFor($action));
        }

        return implode("\n", $lines);
    }

    /**
     * Mot entier, au singulier ou au pluriel : « table » ne reconnaît pas « tableau ».
     *
     * @param list<string> $keywords
     */
    private static function containsAny(string $normalizedText, array $keywords): bool
    {
        foreach ($keywords as $keyword) {
            if (1 === preg_match('/(?<![a-z0-9])'.preg_quote($keyword, '/').'s?(?![a-z0-9])/', $normalizedText)) {
                return true;
            }
        }

        return false;
    }

    public static function normalize(string $text): string
    {
        $text = mb_strtolower($text);
        $text = strtr($text, [
            'à' => 'a', 'â' => 'a', 'ä' => 'a', 'ç' => 'c', 'é' => 'e', 'è' => 'e', 'ê' => 'e', 'ë' => 'e',
            'î' => 'i', 'ï' => 'i', 'ô' => 'o', 'ö' => 'o', 'ù' => 'u', 'û' => 'u', 'ü' => 'u', 'œ' => 'oe',
        ]);

        return trim((string) preg_replace('/[^a-z0-9]+/', ' ', $text));
    }
}
