import type { VaultDocumentStatus } from '@/lib/api/vault';

type VaultStatusBadgeProps = {
  status: VaultDocumentStatus;
};

const CONFIG: Record<VaultDocumentStatus, { label: string; className: string }> = {
  VALID: {
    label: 'Valide',
    className: 'bg-success/10 text-success border-success/20',
  },
  EXPIRING_SOON: {
    label: 'Expire bientôt',
    className: 'bg-warning/10 text-warning border-warning/20',
  },
  EXPIRED: {
    label: 'Expiré',
    className: 'bg-danger/10 text-danger border-danger/20',
  },
};

export default function VaultStatusBadge({ status }: VaultStatusBadgeProps) {
  const { label, className } = CONFIG[status];

  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${className}`}>
      {label}
    </span>
  );
}
