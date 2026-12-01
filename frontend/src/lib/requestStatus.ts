import type { AssociationStatus } from '@/lib/api';

export type RequestStatusVariant = 'pending' | 'validated' | 'refused';

export const REQUEST_STATUS_LABELS: Record<RequestStatusVariant, string> = {
  pending: 'En attente',
  validated: 'Validé',
  refused: 'Refusé',
};

export const REQUEST_STATUS_STYLES: Record<RequestStatusVariant, string> = {
  pending: 'border border-amber-200 bg-amber-100 text-amber-900',
  validated: 'border border-emerald-200 bg-emerald-100 text-emerald-900',
  refused: 'border border-rose-200 bg-rose-100 text-rose-800',
};

export function mapRequestStatus(status: string): RequestStatusVariant {
  const normalized = status.trim().toLowerCase();

  if (normalized.includes('refus') || normalized.includes('annul') || normalized.includes('reject') || normalized === 'closed') {
    return 'refused';
  }

  if (
    normalized.includes('valid') ||
    normalized.includes('accept') ||
    normalized.includes('attribu') ||
    normalized.includes('restitu') ||
    normalized.includes('clôtur') ||
    normalized.includes('clotur')
  ) {
    return 'validated';
  }

  return 'pending';
}

export function requestStatusToAssociationStatus(status: RequestStatusVariant): AssociationStatus {
  switch (status) {
    case 'validated':
      return 'VALIDATED';
    case 'refused':
      return 'REFUSED';
    default:
      return 'PENDING_VALIDATION';
  }
}
