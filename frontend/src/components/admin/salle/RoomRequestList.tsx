import AdminListCard from '@/components/admin/AdminListCard';
import CampaignRequestStatusBadge from '@/components/admin/campaign/CampaignRequestStatusBadge';
import { formatSubmittedAt } from '@/lib/equipmentRequests';
import { routes } from '@/lib/routes';
import type { CampaignRequest } from '@/lib/api/types';

interface RoomRequestListProps {
  requests: CampaignRequest[];
}

export default function RoomRequestList({
  requests,
}: RoomRequestListProps) {
  return (
    <ul className="space-y-3">
      {requests.map((request) => (
        <li key={request.id}>
          <AdminListCard href={routes.adminRoomRequest(request.id)} compact>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-2">
                <span className="truncate text-body font-black text-ink transition-colors group-hover:text-primary">
                  {request.association.nom ?? 'Association inconnue'}
                </span>
                <CampaignRequestStatusBadge status={request.status} />
              </span>
              <span className="mt-1 block truncate text-sm text-ink">
                Salle demandée : {request.salle.nom ?? 'Non renseignée'}
              </span>
              <span className="mt-1 block text-xs text-muted">
                {formatSubmittedAt(request.createdAt) ?? 'Date de dépôt inconnue'}
              </span>
            </span>
          </AdminListCard>
        </li>
      ))}
    </ul>
  );
}
