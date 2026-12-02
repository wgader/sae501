import { cn } from '@/lib/utils';
import FormField, { formFieldInputVariants, formFieldLabelVariants } from '@/components/ui/FormField';
import { ASSOCIATION_CATEGORIES, type AssociationIdentityForm } from '@/lib/associationCategories';

interface AssociationIdentityFieldsProps {
  value: AssociationIdentityForm;
  errors: Partial<Record<keyof AssociationIdentityForm, string>>;
  onChange: (field: keyof AssociationIdentityForm, value: string) => void;
}

/**
 * Nom, nombre d'adhérents et catégorie d'activité d'une association.
 * Partagé par le profil de l'association et par la fiche côté mairie.
 */
export default function AssociationIdentityFields({ value, errors, onChange }: AssociationIdentityFieldsProps) {
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <FormField
        label="Nom de l’association"
        name="nomAssociation"
        autoComplete="organization"
        maxLength={255}
        value={value.nom}
        error={errors.nom}
        aria-invalid={Boolean(errors.nom)}
        onChange={(event) => onChange('nom', event.target.value)}
        containerClassName="sm:col-span-2"
      />
      <FormField
        label="Nombre d’adhérents"
        name="nombreMembres"
        type="number"
        inputMode="numeric"
        min={1}
        required={false}
        value={value.nombreMembres}
        error={errors.nombreMembres}
        aria-invalid={Boolean(errors.nombreMembres)}
        onChange={(event) => onChange('nombreMembres', event.target.value)}
      />
      <label className={formFieldLabelVariants()}>
        <span>Catégorie d’activité</span>
        <select
          name="categorie"
          value={value.categorie}
          aria-invalid={Boolean(errors.categorie)}
          onChange={(event) => onChange('categorie', event.target.value)}
          className={cn(formFieldInputVariants(), 'w-full cursor-pointer')}
        >
          <option value="">Non renseignée</option>
          {ASSOCIATION_CATEGORIES.map((category) => (
            <option key={category} value={category}>{category}</option>
          ))}
        </select>
        {errors.categorie && <span className="text-sm font-semibold normal-case tracking-normal text-danger">{errors.categorie}</span>}
      </label>
    </div>
  );
}
