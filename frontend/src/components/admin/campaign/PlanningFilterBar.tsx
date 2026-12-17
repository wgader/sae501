'use client';

import { useId } from 'react';
import { cva } from 'class-variance-authority';
import { CAMPAIGN_REQUEST_STATUS_LABELS } from '@/components/admin/campaign/CampaignRequestStatusBadge';
import type { PlanningFilters } from '@/lib/campaignPlanning';

interface Option {
  id: number;
  nom: string;
}

interface PlanningFilterBarProps {
  filters: PlanningFilters;
  salles: Option[];
  associations: Option[];
  onChange: (filters: PlanningFilters) => void;
}

/** Même hauteur que les autres contrôles de la barre d'outils du planning. */
export const planningControlVariants = cva(
  'inline-flex h-9 items-center justify-center rounded-control border border-line bg-white text-meta font-bold text-ink transition-colors hover:bg-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-soft cursor-pointer',
  {
    variants: {
      shape: {
        text: 'px-3 uppercase tracking-label',
        icon: 'w-9',
        field: 'max-w-60 px-3 font-semibold normal-case',
      },
    },
    defaultVariants: { shape: 'text' },
  },
);

const legendDotVariants = cva('h-3 w-3 shrink-0 rounded-sm', {
  variants: {
    tone: {
      pending: 'bg-accent',
      accepted: 'bg-primary',
      conflict: 'bg-white ring-2 ring-danger ring-inset',
    },
  },
});

/**
 * Filtres et légende partagés par les vues semaine et mois : changer de vue garde la même salle,
 * la même association et le même affichage des demandes refusées.
 */
export default function PlanningFilterBar({ filters, salles, associations, onChange }: PlanningFilterBarProps) {
  const salleId = useId();
  const associationId = useId();

  return (
    <div className="flex flex-col gap-3 rounded-card border border-line bg-paper/60 px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={salleId} className="sr-only">
          Salle
        </label>
        <select
          id={salleId}
          value={filters.salleId}
          onChange={(event) => onChange({ ...filters, salleId: event.target.value })}
          className={planningControlVariants({ shape: 'field' })}
        >
          <option value="">Toutes les salles</option>
          {salles.map((salle) => (
            <option key={salle.id} value={salle.id}>
              {salle.nom}
            </option>
          ))}
        </select>
        <label htmlFor={associationId} className="sr-only">
          Association
        </label>
        <select
          id={associationId}
          value={filters.associationId}
          onChange={(event) => onChange({ ...filters, associationId: event.target.value })}
          className={planningControlVariants({ shape: 'field' })}
        >
          <option value="">Toutes les associations</option>
          {associations.map((association) => (
            <option key={association.id} value={association.id}>
              {association.nom}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-meta text-muted">
        <span className="flex items-center gap-2">
          <span className={legendDotVariants({ tone: 'pending' })} aria-hidden="true" />
          {CAMPAIGN_REQUEST_STATUS_LABELS.pending}
        </span>
        <span className="flex items-center gap-2">
          <span className={legendDotVariants({ tone: 'accepted' })} aria-hidden="true" />
          {CAMPAIGN_REQUEST_STATUS_LABELS.accepted}
        </span>
        <span className="flex items-center gap-2">
          <span className={legendDotVariants({ tone: 'conflict' })} aria-hidden="true" />
          En conflit (même salle, même créneau)
        </span>
        <label className="flex cursor-pointer items-center gap-2 text-ink">
          <input
            type="checkbox"
            checked={filters.showRefused}
            onChange={(event) => onChange({ ...filters, showRefused: event.target.checked })}
            className="accent-primary"
          />
          Afficher les refusées
        </label>
      </div>
    </div>
  );
}
