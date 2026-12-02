import type { HTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';
import type { VaultDocumentStatus } from '@/lib/api/vault';

export const vaultStatusBadgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-pill border px-2.5 py-0.5 text-meta font-bold transition-colors',
  {
    variants: {
      status: {
        VALID: 'border-emerald-200 bg-emerald-100 text-emerald-900',
        EXPIRING_SOON: 'border-amber-200 bg-amber-100 text-amber-900',
        EXPIRED: 'border-rose-200 bg-rose-100 text-danger',
      },
    },
    defaultVariants: {
      status: 'VALID',
    },
  },
);

const STATUS_LABELS: Record<VaultDocumentStatus, string> = {
  VALID: 'Valide',
  EXPIRING_SOON: 'Expire bientôt',
  EXPIRED: 'Expiré',
};

export interface VaultStatusBadgeProps
  extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'>,
    VariantProps<typeof vaultStatusBadgeVariants> {
  status: VaultDocumentStatus;
}

export default function VaultStatusBadge({ status, className, ...props }: VaultStatusBadgeProps) {
  return (
    <span className={cn(vaultStatusBadgeVariants({ status }), className)} {...props}>
      <span className="h-1.5 w-1.5 rounded-pill bg-current opacity-80" aria-hidden="true" />
      {STATUS_LABELS[status]}
    </span>
  );
}
