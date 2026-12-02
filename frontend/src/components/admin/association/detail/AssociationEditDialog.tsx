'use client';

import { useState, type FormEvent } from 'react';
import Button from '@/components/ui/Button';
import Dialog from '@/components/ui/Dialog';
import FormField from '@/components/ui/FormField';
import Notice from '@/components/ui/Notice';
import AssociationIdentityFields from '@/components/shared/AssociationIdentityFields';
import ProfilePhoto from '@/components/profile/ProfilePhoto';
import { apiFieldErrors, deleteAdminAssociationPhoto, updateAssociationIdentity, uploadAdminAssociationPhoto, type Association } from '@/lib/api';
import { getAssociationInitials } from '@/lib/authUtils';
import { identityPayload, membersError, type AssociationIdentityForm } from '@/lib/associationCategories';

type ContactForm = { prenom: string; nom: string; email: string; telephone: string };

interface AssociationEditDialogProps {
  association: Association;
  open: boolean;
  onClose: () => void;
  onSaved: (updated: Association) => void;
  /** Photo changée : la fiche se met à jour sans fermer la fenêtre. */
  onPhotoChange: (updated: Association) => void;
}

/** La mairie corrige le nom, les adhérents, la catégorie et le contact d'une association. */
export default function AssociationEditDialog({ association, open, onClose, onSaved, onPhotoChange }: AssociationEditDialogProps) {
  const contact = association.contact;
  const [identity, setIdentity] = useState<AssociationIdentityForm>({
    nom: association.nom,
    nombreMembres: association.nombreMembres ? String(association.nombreMembres) : '',
    categorie: association.categorie ?? '',
  });
  const [contactForm, setContactForm] = useState<ContactForm>({
    prenom: contact?.prenom ?? '',
    nom: contact?.nom ?? '',
    email: contact?.email ?? '',
    telephone: contact?.telephone ?? '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // L'erreur est déjà affichée sous le champ : inutile d'interroger le serveur.
    if (membersError(identity.nombreMembres)) return;
    setSaving(true);
    setErrors({});
    setMessage('');
    try {
      const updated = await updateAssociationIdentity(association.id, {
        ...identityPayload(identity),
        // Le contact n'existe qu'une fois le compte de l'association créé.
        ...(contact && {
          contact: {
            prenom: contactForm.prenom.trim(),
            nom: contactForm.nom.trim(),
            email: contactForm.email.trim(),
            telephone: contactForm.telephone.trim() || null,
          },
        }),
      });
      onSaved(updated);
    } catch (error: unknown) {
      setErrors(apiFieldErrors(error));
      setMessage(error instanceof Error ? error.message : 'Impossible d’enregistrer les modifications.');
    } finally {
      setSaving(false);
    }
  }

  const contactField = (field: keyof ContactForm, label: string, type = 'text', required = true) => (
    <FormField
      label={label}
      name={`contact-${field}`}
      type={type}
      required={required}
      value={contactForm[field]}
      error={errors[`contact.${field}`]}
      onChange={(event) => setContactForm((current) => ({ ...current, [field]: event.target.value }))}
    />
  );

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title="Modifier l’association"
      description="Les changements sont visibles tout de suite par l’association."
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-8">
        {/* La photo s'enregistre dès qu'elle est choisie, indépendamment du bouton Enregistrer. */}
        <section aria-label="Photo de l’association">
          <ProfilePhoto
            logoUrl={association.logoUrl ?? null}
            initials={getAssociationInitials(association.nom)}
            editable
            onUpload={(file) => uploadAdminAssociationPhoto(association.id, file)}
            onRemove={() => deleteAdminAssociationPhoto(association.id)}
            onChange={onPhotoChange}
          />
        </section>

        <fieldset className="flex flex-col gap-6">
          <legend className="mb-4 text-label font-bold uppercase tracking-section text-primary">Identité</legend>
          <AssociationIdentityFields
            value={identity}
            errors={{ nom: errors.nom, nombreMembres: errors.nombreMembres, categorie: errors.categorie }}
            onChange={(field, value) => setIdentity((current) => ({ ...current, [field]: value }))}
          />
        </fieldset>

        {contact && (
          <fieldset className="grid gap-6 sm:grid-cols-2">
            <legend className="mb-4 text-label font-bold uppercase tracking-section text-primary">Contact principal</legend>
            {contactField('prenom', 'Prénom')}
            {contactField('nom', 'Nom')}
            {contactField('email', 'E-mail', 'email')}
            {contactField('telephone', 'Téléphone', 'tel', false)}
          </fieldset>
        )}

        {message && <Notice tone="danger">{message}</Notice>}

        <div className="flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>Annuler</Button>
          <Button type="submit" isLoading={saving}>Enregistrer</Button>
        </div>
      </form>
    </Dialog>
  );
}
