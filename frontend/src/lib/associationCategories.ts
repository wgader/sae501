/** Catégories d'activité d'une association : même liste que Association::CATEGORIES côté API. */
export const ASSOCIATION_CATEGORIES = [
  'Sport',
  'Loisirs',
  'Culture & patrimoine',
  'Solidarité',
  'Cadre de vie',
  'Éducation & jeunesse',
  'Autre',
] as const;

/** Même plafond que Association::MAX_MEMBERS côté API. */
export const MAX_MEMBERS = 100_000;

/** Ne garde que les chiffres : « e », « - », « , » ou « . » ne passent pas. */
export function sanitizeMembers(value: string): string {
  return value.replace(/\D/g, '').slice(0, String(MAX_MEMBERS).length);
}

/** Erreur à afficher avant l'envoi, ou null si le nombre d'adhérents est acceptable. */
export function membersError(value: string): string | null {
  if (value === '') return null;
  const members = Number(value);
  if (members < 1) return 'Le nombre d’adhérents doit être d’au moins 1.';
  if (members > MAX_MEMBERS) return `Le nombre d’adhérents ne peut pas dépasser ${MAX_MEMBERS.toLocaleString('fr-FR')}.`;
  return null;
}

/** Valeurs saisies dans un formulaire d'identité d'association (chaînes, comme les champs). */
export interface AssociationIdentityForm {
  nom: string;
  nombreMembres: string;
  categorie: string;
}

/** Convertit le formulaire vers l'API : adhérents en nombre, champs vides à null. */
export function identityPayload(form: AssociationIdentityForm) {
  return {
    nom: form.nom.trim(),
    nombreMembres: form.nombreMembres.trim() === '' ? null : Number(form.nombreMembres),
    categorie: form.categorie || null,
  };
}
