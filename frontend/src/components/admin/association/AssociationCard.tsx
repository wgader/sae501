import { type Association } from '@/lib/api';
import StatusBadge from '@/components/ui/StatusBadge';
import { routes } from '@/lib/routes';
import AdminListCard from '@/components/admin/AdminListCard';

interface AssociationCardProps {
  association: Association;
  compact?: boolean;
  className?: string;
}

export default function AssociationCard({
  association,
  compact = false,
  className = '',
}: AssociationCardProps) {
  const formattedDate = association.createdAt
    ? new Intl.DateTimeFormat('fr-FR', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(association.createdAt))
    : null;

  return (
    <AdminListCard
      href={routes.adminRegistration(association.id)}
      compact={compact}
      className={className}
    >
      <>
        <span className="block text-body sm:text-base font-bold uppercase tracking-tight text-ink group-hover:text-primary transition-colors">
          {association.nom}
        </span>

        <span className="mt-2 flex flex-wrap items-center gap-2.5 sm:gap-3">
          <StatusBadge status={association.statut} />

          {formattedDate && (
            <span className="flex items-center gap-1.5 text-xs text-muted">
              <svg
                className="h-3.5 w-3.5 text-muted/70"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
              <span>Déposée le {formattedDate}</span>
            </span>
          )}

          {association.contact && (
            <span className="hidden text-xs text-muted sm:inline">
              · {association.contact.prenom} {association.contact.nom} ({association.contact.email})
            </span>
          )}
        </span>
      </>
    </AdminListCard>
  );
}
