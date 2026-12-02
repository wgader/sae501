import type { AdminEquipmentReservation } from '@/lib/api';
import StatusBadge from '@/components/ui/StatusBadge';
import { formatSubmittedAt, linesSummary, requestStatusBadge } from '@/lib/equipmentRequests';
import { routes } from '@/lib/routes';
import EquipmentThumbnails from './EquipmentThumbnails';
import AdminListCard from '@/components/admin/AdminListCard';

/** Vue liste : photos du matériel, association, matériel demandé, période et statut sur une ligne. */
export default function EquipmentRequestRow({ reservation }: { reservation: AdminEquipmentReservation }) {
  const badge = requestStatusBadge(reservation.statut);
  const submitted = formatSubmittedAt(reservation.createdAt);

  return (
    <AdminListCard
      href={routes.adminEquipmentRequest(reservation.id ?? 0)}
      compact
    >
      <EquipmentThumbnails lines={reservation.lignes} />

      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="truncate text-body font-bold uppercase text-ink transition-colors group-hover:text-primary">
            {reservation.association.nom || 'Association non renseignée'}
          </span>
          <StatusBadge status={badge.status} label={badge.label} />
        </span>
        <span className="mt-1 block truncate text-sm text-ink">{linesSummary(reservation)}</span>
        <span className="mt-1 block text-xs text-muted">
          {submitted ?? 'Date de dépôt inconnue'}
        </span>
      </span>

    </AdminListCard>
  );
}
