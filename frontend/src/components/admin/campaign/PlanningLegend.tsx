import { cva } from 'class-variance-authority';
import { CAMPAIGN_REQUEST_STATUS_LABELS } from '@/components/admin/campaign/CampaignRequestStatusBadge';

const legendDotVariants = cva('h-3 w-3 shrink-0 rounded-sm', {
  variants: {
    tone: {
      pending: 'bg-accent',
      accepted: 'bg-primary',
      conflict: 'bg-white ring-2 ring-danger ring-inset',
    },
  },
});

/** Légende des couleurs, commune aux vues semaine et mois. */
export default function PlanningLegend() {
  return (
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
    </div>
  );
}
