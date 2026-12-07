import type { HTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';
import { mapRequestStatus, REQUEST_STATUS_LABELS, REQUEST_STATUS_STYLES } from '@/lib/requestStatus';

export const requestStatusBadgeVariants = cva(
  'inline-flex w-fit items-center gap-1.5 justify-self-start font-bold uppercase tracking-label transition-colors',
  {
    variants: {
      status: {
        pending: REQUEST_STATUS_STYLES.pending,
        validated: REQUEST_STATUS_STYLES.validated,
        refused: REQUEST_STATUS_STYLES.refused,
      },
      size: {
        sm: 'rounded-soft px-2.5 py-0.5 text-caption',
        md: 'rounded-control px-3.5 py-1 text-meta',
      },
    },
    defaultVariants: {
      status: 'pending',
      size: 'sm',
    },
  },
);

export function mapStatusToVariant(
  statusString: string,
): NonNullable<VariantProps<typeof requestStatusBadgeVariants>['status']> {
  return mapRequestStatus(statusString);
}

export interface RequestStatusBadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof requestStatusBadgeVariants> {
  statusLabel: string;
}

export default function RequestStatusBadge({
  statusLabel,
  status,
  size,
  className,
  ...props
}: RequestStatusBadgeProps) {
  const resolvedStatus = status || mapStatusToVariant(statusLabel);

  return (
    <span
      className={cn(requestStatusBadgeVariants({ status: resolvedStatus, size }), className)}
      {...props}
    >
      <span
        className="h-1.5 w-1.5 rounded-pill bg-current opacity-80"
        aria-hidden="true"
      />
      {REQUEST_STATUS_LABELS[resolvedStatus]}
    </span>
  );
}
