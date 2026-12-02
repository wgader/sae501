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
            foreach ($keywords as $keyword) {
                // Mot entier, au singulier ou au pluriel : « table » ne reconnaît pas « tableau ».
                if (1 === preg_match('/(?<![a-z0-9])'.preg_quote($keyword, '/').'s?(?![a-z0-9])/', $text)) {
                    return ChatbotAction::from($action);
                }
            }
        }

        return null;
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
