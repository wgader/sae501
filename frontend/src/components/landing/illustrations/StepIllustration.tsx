import type { ComponentType } from 'react';
import { cva } from 'class-variance-authority';
import { IconCheck, IconEmail } from '@/components/ui/icons';
import type { StepId } from '../landingContent';

/** Fenêtre blanche commune aux trois aperçus, posée sur la couleur de la carte. */
const windowClass = 'w-full rounded-soft bg-white p-4 text-left text-ink shadow-panel';

const statusVariants = cva('rounded-pill px-2 py-0.5 text-caption font-bold whitespace-nowrap', {
  variants: {
    status: {
      pending: 'bg-accent text-ink',
      validated: 'bg-primary-soft text-primary',
    },
  },
});

/** Étape 1 : le formulaire d'inscription, champs déjà remplis. */
function SignupPreview() {
  const fields = [
    ['Association', 'Feytiat Basket'],
    ['Président', 'Camille Durand'],
    ['Contact', 'contact@feytiat-basket.fr'],
  ];
  return (
    <div className={windowClass}>
      <ul className="space-y-2.5">
        {fields.map(([label, value]) => (
          <li key={label}>
            <span className="block text-caption font-bold uppercase tracking-label text-muted">{label}</span>
            <span className="mt-1 block truncate rounded-control border border-line px-3 py-2 text-meta font-semibold">{value}</span>
          </li>
        ))}
      </ul>
      <span className="mt-3 block rounded-control bg-primary py-2 text-center text-meta font-bold text-white">Créer le compte</span>
    </div>
  );
}

/** Étape 2 : l'e-mail de validation envoyé par la mairie. */
function ValidationPreview() {
  return (
    <div className={windowClass}>
      <div className="flex items-center gap-3 border-b border-line pb-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-pill bg-module-events text-primary">
          <IconEmail className="size-4" />
        </span>
        <span className="min-w-0">
          <span className="block text-meta font-bold">Mairie de Feytiat</span>
          <span className="block truncate text-caption text-muted">Votre espace est prêt</span>
        </span>
      </div>
      <p className="mt-3 text-meta leading-copy text-muted">Bonjour, votre inscription a été validée. Choisissez votre mot de passe pour commencer.</p>
      <span className="mt-3 flex items-center justify-center gap-1.5 rounded-control bg-ink py-2 text-meta font-bold text-white">
        <IconCheck className="size-3.5" />
        Activer mon espace
      </span>
    </div>
  );
}

/** Étape 3 : les premières demandes et leur statut. */
function RequestsPreview() {
  const requests = [
    { title: 'Gymnase · samedi', status: 'validated', label: 'Validée' },
    { title: 'Subvention · 1 200 €', status: 'pending', label: 'En attente' },
    { title: '2 barnums, 10 tables', status: 'validated', label: 'Validée' },
  ] as const;
  return (
    <ul className={`${windowClass} space-y-2`}>
      {requests.map((request) => (
        <li key={request.title} className="flex items-center justify-between gap-2 rounded-control bg-paper px-3 py-2.5">
          <span className="truncate text-meta font-bold">{request.title}</span>
          <span className={statusVariants({ status: request.status })}>{request.label}</span>
        </li>
      ))}
    </ul>
  );
}

const PREVIEWS: Record<StepId, ComponentType> = {
  signup: SignupPreview,
  validation: ValidationPreview,
  requests: RequestsPreview,
};

/** Aperçu décoratif de l'écran correspondant à chaque étape. */
export default function StepIllustration({ step }: { step: StepId }) {
  const Preview = PREVIEWS[step];
  return (
    <div aria-hidden="true" className="w-full max-w-xs">
      <Preview />
    </div>
  );
}
