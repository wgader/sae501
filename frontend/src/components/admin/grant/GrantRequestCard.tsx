import GrantStatusBadge from '@/components/subventions/GrantStatusBadge';
import type { AdminGrantSummary } from '@/lib/api';
import { formatGrantAmount, formatGrantDate } from '@/lib/grantApplication';
import { routes } from '@/lib/routes';
import AdminListCard from '@/components/admin/AdminListCard';

export default function GrantRequestCard({ grant }: { grant: AdminGrantSummary }) {
  const date = formatGrantDate(grant.createdAt);

  return (
    <li>
      <AdminListCard
        href={routes.adminGrant(grant.id)}
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-base font-bold uppercase tracking-tight text-ink group-hover:text-primary">
            {grant.association.nom || 'Association non renseignée'}
          </span>
          <span className="mt-2 flex flex-wrap items-center gap-2.5 text-xs text-muted">
            <GrantStatusBadge status={grant.statut} />
            <span>{formatGrantAmount(grant.montantDemande)} demandés</span>
            {date && <span>· Déposée le {date}</span>}
          </span>
        </span>
      </AdminListCard>
    </li>
  );
}
