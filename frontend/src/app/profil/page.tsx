'use client';

import { FormEvent, useEffect, useState, useSyncExternalStore } from 'react';
import FormField from '@/components/ui/FormField';
import Button from '@/components/ui/Button';
import { ApiError, AccountProfile, apiFieldErrors, deleteAssociationPhoto, getAccountProfile, updateAccountProfile, uploadAssociationPhoto } from '@/lib/api';
import ProfilePhoto from '@/components/profile/ProfilePhoto';
import AssociationIdentityFields from '@/components/shared/AssociationIdentityFields';
import { identityPayload, membersError, type AssociationIdentityForm } from '@/lib/associationCategories';
import { subscribeSession } from '@/lib/session';
import { getStoredAssociationName, getAssociationInitials, getStoredUserName, getUserInitials, getPersonInitials } from '@/lib/authUtils';

type ProfileForm = {
  prenom: string;
  nom: string;
  email: string;
  telephone: string;
};

const EMPTY_FORM: ProfileForm = { prenom: '', nom: '', email: '', telephone: '' };
const EMPTY_IDENTITY: AssociationIdentityForm = { nom: '', nombreMembres: '', categorie: '' };

function toForm(profile: AccountProfile): ProfileForm {
  return { prenom: profile.prenom ?? '', nom: profile.nom ?? '', email: profile.email ?? '', telephone: profile.telephone ?? '' };
}

function toIdentity(profile: AccountProfile): AssociationIdentityForm {
  return {
    nom: profile.nomAssociation ?? '',
    nombreMembres: profile.nombreMembres ? String(profile.nombreMembres) : '',
    categorie: profile.categorie ?? '',
  };
}

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback;
}

export default function ProfilPage() {
  const [profile, setProfile] = useState<AccountProfile | null>(null);
  const [form, setForm] = useState<ProfileForm>(EMPTY_FORM);
  const [identity, setIdentity] = useState<AssociationIdentityForm>(EMPTY_IDENTITY);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const associationName = useSyncExternalStore(
    () => () => undefined,
    getStoredAssociationName,
    () => 'Feytiat Loisirs',
  );
  // Lu après l'hydratation, comme le nom de l'association : le rendu serveur n'a pas de session.
  const storedUserName = useSyncExternalStore(subscribeSession, getStoredUserName, () => '');

  useEffect(() => {
    let isMounted = true;
    getAccountProfile()
      .then((data) => {
        if (!isMounted) return;
        setProfile(data);
        setForm(toForm(data));
        setIdentity(toIdentity(data));
      })
      .catch((requestError: unknown) => {
        if (isMounted) setError(getErrorMessage(requestError, 'Impossible de charger votre profil.'));
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  function clearMessages() {
    setError('');
    setSuccess('');
  }

  function updateField(field: keyof ProfileForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    clearMessages();
  }

  function updateIdentity(field: keyof AssociationIdentityForm, value: string) {
    setIdentity((current) => ({ ...current, [field]: value }));
    clearMessages();
  }

  const isAssociation = profile?.typeCompte === 'association';

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clearMessages();
    setFieldErrors({});
    // L'erreur est déjà affichée sous le champ : inutile d'interroger le serveur.
    if (isAssociation && membersError(identity.nombreMembres)) return;
    setIsSaving(true);

    try {
      // L'identité de l'association n'est envoyée que par un compte association.
      const association = isAssociation ? identityPayload(identity) : null;
      const updatedProfile = await updateAccountProfile({
        prenom: form.prenom.trim(),
        nom: form.nom.trim(),
        email: form.email.trim(),
        telephone: form.telephone.trim() || null,
        ...(association && {
          nomAssociation: association.nom,
          nombreMembres: association.nombreMembres,
          categorie: association.categorie,
        }),
      });
      setProfile(updatedProfile);
      setForm(toForm(updatedProfile));
      setIdentity(toIdentity(updatedProfile));
      setSuccess('Vos informations ont bien été mises à jour.');
    } catch (requestError: unknown) {
      setFieldErrors(apiFieldErrors(requestError));
      setError(getErrorMessage(requestError, 'Impossible de mettre à jour votre profil.'));
    } finally {
      setIsSaving(false);
    }
  }

  const userPrenom = profile?.prenom;
  const userNom = profile?.nom;
  const presidentName = [userPrenom, userNom].filter(Boolean).join(' ') || storedUserName;
  const associationTitle = profile?.nomAssociation || associationName;
  const displayName = presidentName || associationTitle;
  const initials = getPersonInitials(userPrenom, userNom) || (presidentName ? getUserInitials(presidentName) : getAssociationInitials(associationTitle));

  return (
    <div className="flex min-h-screen bg-white">

      <main className="min-w-0 flex-1 px-6 py-8 sm:px-10 lg:px-16 lg:py-10">
        <div className="mx-auto max-w-328">
          <header>
            <h1 className="mt-2 text-3xl font-black leading-tight tracking-display text-black sm:text-4xl">Mon profil</h1>
            <p className="mt-3 text-body-sm text-muted">Gérez votre association, vos coordonnées et les accès associés à votre compte.</p>
          </header>

          <div className="mt-8 grid gap-8 lg:grid-cols-5 lg:gap-10">
            <section aria-labelledby="profile-summary" className="min-w-0 border-b border-line pb-8 lg:col-span-2 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-10">
              <ProfilePhoto
                logoUrl={profile?.logoUrl ?? null}
                initials={initials}
                editable={profile?.typeCompte === 'association'}
                onUpload={uploadAssociationPhoto}
                onRemove={deleteAssociationPhoto}
                onChange={setProfile}
              />
              <h2 id="profile-summary" className="mt-5 text-xl font-bold leading-tight text-black">{displayName}</h2>
              {presidentName && associationTitle && (
                <p className="mt-1 text-sm font-semibold text-primary">{associationTitle}</p>
              )}
              <p className="mt-2 text-xs text-muted">
                {profile?.typeCompte === 'mairie' ? 'Agent communal' : 'Président de l’association'}
              </p>
              <span className="mt-4 inline-flex rounded-pill bg-primary px-3 py-1.5 text-xs font-bold uppercase tracking-label text-white">
                Compte vérifié
              </span>
            </section>

            <section aria-labelledby="profile-form" className="min-w-0 lg:col-span-3">
              <div className="border-b border-line pb-5">
                <div>
                  <p className="text-label font-bold uppercase tracking-section text-primary">Informations du compte</p>
                  <h2 id="profile-form" className="mt-2 text-2xl font-bold text-black">Modifier votre profil</h2>
                </div>
              </div>

              {isLoading ? (
                <p className="mt-8 text-sm text-muted" role="status">Chargement de votre profil…</p>
              ) : (
                <form method="post" className="mt-8 flex flex-col gap-6" onSubmit={handleSubmit} noValidate>
                  {isAssociation && (
                    <fieldset className="flex flex-col gap-6 border-b border-line pb-8">
                      <legend className="mb-6 text-label font-bold uppercase tracking-section text-primary">Mon association</legend>
                      <AssociationIdentityFields
                        value={identity}
                        errors={{ nom: fieldErrors.nomAssociation, nombreMembres: fieldErrors.nombreMembres, categorie: fieldErrors.categorie }}
                        onChange={updateIdentity}
                      />
                    </fieldset>
                  )}
                  <div className="grid gap-6 sm:grid-cols-2">
                    <FormField
                      label="Prénom"
                      name="prenom"
                      autoComplete="given-name"
                      value={form.prenom}
                      error={fieldErrors.prenom}
                      onChange={(event) => updateField('prenom', event.target.value)}
                    />
                    <FormField
                      label="Nom"
                      name="nom"
                      autoComplete="family-name"
                      value={form.nom}
                      error={fieldErrors.nom}
                      onChange={(event) => updateField('nom', event.target.value)}
                    />
                  </div>
                  <FormField
                    label="Numéro de téléphone"
                    name="telephone"
                    type="tel"
                    autoComplete="tel"
                    placeholder="05 XX XX XX XX"
                    value={form.telephone}
                    error={fieldErrors.telephone}
                    required={false}
                    onChange={(event) => updateField('telephone', event.target.value)}
                  />
                  <FormField
                    label="Adresse électronique"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="monadresse@domaine.fr"
                    value={form.email}
                    error={fieldErrors.email}
                    onChange={(event) => updateField('email', event.target.value)}
                    required
                  />
                  <FormField label="Mot de passe" name="password" type="password" placeholder="••••••••" value="********" readOnly />

                  {error && <p className="rounded-soft border border-danger/30 bg-red-50 px-4 py-3 text-sm font-semibold text-danger" role="alert">{error}</p>}
                  {success && <p className="rounded-soft border border-primary/30 bg-emerald-50 px-4 py-3 text-sm font-semibold text-primary" role="status">{success}</p>}

                  <div className="flex justify-end pt-1">
                    <Button type="submit" size="md" isLoading={isSaving} rightIcon={<span className="text-lg leading-none" aria-hidden="true">→</span>}>
                      Enregistrer les modifications
                    </Button>
                  </div>
                </form>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
