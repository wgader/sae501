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
