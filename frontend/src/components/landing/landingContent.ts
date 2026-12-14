import type { ComponentType } from 'react';
import { IconEvenement, IconMateriel, IconSalle, IconSubvention, type IconProps } from '@/components/ui/icons';

export const LANDING_ANCHORS = {
  modules: 'modules',
  steps: 'etapes',
  team: 'equipe',
  faq: 'questions',
} as const;

export const LANDING_FAQ_LIMIT = 6;

/** Les ancres pointent vers « / » pour fonctionner aussi depuis les autres pages publiques. */
export const LANDING_NAV: ReadonlyArray<{ href: string; label: string }> = [
  { href: `/#${LANDING_ANCHORS.modules}`, label: 'Modules' },
  { href: `/#${LANDING_ANCHORS.steps}`, label: 'Fonctionnement' },
  { href: `/#${LANDING_ANCHORS.team}`, label: 'Équipe' },
  { href: `/#${LANDING_ANCHORS.faq}`, label: 'Questions' },
  { href: '/contact', label: 'Contact' },
];

export type ModuleId = 'grants' | 'rooms' | 'equipment' | 'events';

export interface LandingModule {
  id: ModuleId;
  name: string;
  title: string;
  text: string;
  points: [string, string, string];
  icon: ComponentType<IconProps>;
}

export const LANDING_MODULES: ReadonlyArray<LandingModule> = [
  {
    id: 'grants',
    name: 'Subventions',
    title: 'Financez vos projets',
    text: 'Montez votre dossier, joignez vos pièces, suivez la décision.',
    points: ['Fonctionnement ou projet', 'Cerfa en ligne', 'Réponse par e-mail'],
    icon: IconSubvention,
  },
  {
    id: 'rooms',
    name: 'Salles',
    title: 'Réservez une salle',
    text: 'Voyez les créneaux libres et réservez en quelques clics.',
    points: ['Planning en direct', 'Réservation ponctuelle', 'Campagne annuelle'],
    icon: IconSalle,
  },
  {
    id: 'equipment',
    name: 'Matériel',
    title: 'Empruntez du matériel',
    text: 'Tables, barnums, sono : choisissez ce qu’il vous faut et vos dates.',
    points: ['Catalogue communal', 'Retrait et retour', 'Suivi de la demande'],
    icon: IconMateriel,
  },
  {
    id: 'events',
    name: 'Événements',
    title: 'Déclarez vos événements',
    text: 'Prévenez la mairie et transmettez les pièces demandées.',
    points: ['Déclaration guidée', 'Pièces à la demande', 'Historique complet'],
    icon: IconEvenement,
  },
];

export type StepId = 'signup' | 'validation' | 'requests';

export interface LandingStep {
  id: StepId;
  title: string;
  text: string;
  /** Couleur de module reprise par la carte, pour rester dans la palette de la page. */
  tone: ModuleId;
}

export const LANDING_STEPS: ReadonlyArray<LandingStep> = [
  { id: 'signup', title: 'Créez le compte', text: 'Le nom de l’asso, son président, un contact : deux minutes suffisent.', tone: 'grants' },
  { id: 'validation', title: 'La mairie valide', text: 'Vous recevez un e-mail pour choisir votre mot de passe et activer l’espace.', tone: 'rooms' },
  { id: 'requests', title: 'C’est parti', text: 'Déposez vos demandes et suivez chaque réponse au même endroit.', tone: 'equipment' },
];

export const LANDING_FAQ: ReadonlyArray<{ question: string; answer: string }> = [
  {
    question: 'Qui peut créer un compte ?',
    answer: 'Les associations de Feytiat, via leur président ou un membre du bureau. Les particuliers passent par le site de la ville.',
  },
  {
    question: 'Quand mon compte est-il actif ?',
    answer: 'Dès que la mairie a vérifié l’inscription. Un e-mail vous invite alors à choisir votre mot de passe.',
  },
  {
    question: 'Puis-je finir une demande plus tard ?',
    answer: 'Oui, elle reste en brouillon jusqu’à ce que vous la transmettiez.',
  },
  {
    question: 'Comment suivre mes demandes ?',
    answer: 'Chaque demande affiche son statut dans votre espace, et un e-mail vous prévient à chaque décision.',
  },
];

export interface TeamMember {
  name: string;
  roles: [string, ...string[]];
  /** Portrait dans public/assets/equipe/ ; tant qu'il manque, les initiales s'affichent. */
  photo: string;
  tone: ModuleId;
}

export const LANDING_TEAM: ReadonlyArray<TeamMember> = [
  { name: 'Manon Lippler', roles: ['Cheffe de projet', 'Designer UI'], photo: '/assets/equipe/manon-lippler.webp', tone: 'grants' },
  { name: 'Suzanne Kamara', roles: ['Scrum master', 'Designer UX'], photo: '/assets/equipe/suzanne-kamara.webp', tone: 'rooms' },
  { name: 'Vivien Pain', roles: ['Développeur front-end'], photo: '/assets/equipe/vivien-pain.webp', tone: 'equipment' },
  { name: 'Wahel Gader', roles: ['Développeur back-end', 'DevOps'], photo: '/assets/equipe/wahel-gader.webp', tone: 'events' },
];

export interface LandingStudentGroup {
  title: string;
  /** Vide tant que les noms ne sont pas connus : le groupe s'affiche alors « à venir ». */
  names: ReadonlyArray<string>;
}

/** Étudiants qui ont contribué au projet, en plus de l'équipe de développement. */
export const LANDING_STUDENT_GROUPS: ReadonlyArray<LandingStudentGroup> = [
  {
    title: 'Étudiant·es en BUT MMI',
    names: [
      'Céléna Hujol-Ca',
      'Addem Zbalah',
      'Jean Paugnat-Ca',
      'Ethan Lochis',
      'Alina Mishcherikova',
      'Huzeyfe Cakir',
      'Malo Reich',
      'Anna Viroulaud',
    ],
  },
  {
    title: 'Étudiant·es en Master Manager de la Stratégie Marketing',
    names: [],
  },
];
