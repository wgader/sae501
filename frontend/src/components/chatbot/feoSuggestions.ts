/** Suggestions rapides : identifiants acceptés par l'API, libellés affichés au visiteur. */
export type FeoSuggestion = { id: string; label: string; visitorOnly?: boolean };

export const FEO_SUGGESTIONS: readonly FeoSuggestion[] = [
  { id: 'materiel', label: 'Emprunter du matériel' },
  { id: 'salles', label: 'Réserver une salle' },
  { id: 'subventions', label: 'Déposer une subvention' },
  { id: 'historique', label: 'Suivre un dossier' },
  { id: 'inscription', label: 'Créer un compte', visitorOnly: true },
];

export const FEO_MESSAGE_MAX_LENGTH = 500;
