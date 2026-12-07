import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils';
import type { CampaignRequestStatus } from '@/lib/api/types';
import { mapRequestStatus, REQUEST_STATUS_LABELS, REQUEST_STATUS_STYLES } from '@/lib/requestStatus';

export const campaignRequestStatusVariants = cva(
  'inline-flex w-fit shrink-0 items-center justify-self-start rounded-pill px-2.5 py-0.5 text-caption font-bold uppercase tracking-label',
  {
    variants: {
      status: {
        pending: REQUEST_STATUS_STYLES.pending,
        validated: REQUEST_STATUS_STYLES.validated,
        refused: REQUEST_STATUS_STYLES.refused,
        conflict: 'bg-danger/10 text-danger',
      },
    },
    defaultVariants: {
      status: 'pending',
    },
  },
);

export const CAMPAIGN_REQUEST_STATUS_LABELS: Record<CampaignRequestStatus, string> = {
  pending: REQUEST_STATUS_LABELS.pending,
  accepted: REQUEST_STATUS_LABELS.validated,
  refused: REQUEST_STATUS_LABELS.refused,
  closed: REQUEST_STATUS_LABELS.refused,
};

interface CampaignRequestStatusBadgeProps {
  status: CampaignRequestStatus;
  /** Demande en attente en concurrence avec une autre : affichée « En conflit ». */
  conflict?: boolean;
  className?: string;
}

export default function CampaignRequestStatusBadge({
  status,
  conflict = false,
  className,
}: CampaignRequestStatusBadgeProps) {
  const inConflict = conflict && status === 'pending';
  const resolvedStatus = mapRequestStatus(status);

  return (
    <span className={cn(campaignRequestStatusVariants({ status: inConflict ? 'conflict' : resolvedStatus }), className)}>
      {inConflict ? 'En conflit' : REQUEST_STATUS_LABELS[resolvedStatus]}
    </span>
  );
}
