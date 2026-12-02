'use client';

import { useMemo, useState } from 'react';
import AdminStatusFilterTabs, { type AdminStatusFilterTab } from '@/components/admin/AdminStatusFilterTabs';
import RoomRequestList from '@/components/admin/salle/RoomRequestList';
import { useRoomRequests } from '@/hooks/useRoomRequests';
import type { CampaignRequest } from '@/lib/api/types';
import Pagination from '@/components/ui/Pagination';

type RoomStatus = CampaignRequest['status'] | '';
const ITEMS_PER_PAGE = 10;

/**
 * Réservations ponctuelles déposées hors campagne : premier arrivé, premier servi. Le créneau
 * est bloqué dès le dépôt ; la mairie confirme, refuse ou annule.
 */
export default function RoomRequestsPanel() {
  const { requests, isLoading, error } = useRoomRequests();
  const [status, setStatus] = useState<RoomStatus>('pending');
  const [page, setPage] = useState(1);

  const counts = useMemo(() => ({
    pending: requests.filter((request) => request.status === 'pending').length,
    accepted: requests.filter((request) => request.status === 'accepted').length,
    refused: requests.filter((request) => request.status === 'refused').length,
  }), [requests]);

  const filtered = useMemo(
    () => requests.filter((request) => !status || request.status === status),
    [requests, status],
  );

  const visible = filtered.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  const emptyMessage =
    status === 'pending'
      ? 'Aucune réservation ponctuelle à traiter.'
      : 'Aucune réservation ne correspond à ce statut.';

  return (
    <section aria-labelledby="room-requests-title" className="space-y-5">
      <header>
        <h2 id="room-requests-title" className="text-lg font-black text-ink sm:text-xl">
          Réservations ponctuelles
        </h2>
        <p className="mt-1 max-w-3xl text-body-sm text-muted">
          Demandes déposées hors campagne, sur les créneaux restés libres. Premier arrivé, premier servi : le créneau est
          bloqué dès le dépôt, en attendant votre confirmation.
        </p>
      </header>

      <AdminStatusFilterTabs
        activeTab={status}
        onTabChange={(value) => { setStatus(value); setPage(1); }}
        tabs={[
          { value: 'pending', label: 'EN ATTENTE', count: counts.pending },
          { value: 'accepted', label: 'ACCEPTÉES', count: counts.accepted },
          { value: 'refused', label: 'REFUSÉES', count: counts.refused },
          { value: '', label: 'TOUTES', count: requests.length },
        ] satisfies AdminStatusFilterTab<RoomStatus>[]}
        ariaLabel="Filtres de statut des réservations de salle"
      />

      {error && <p role="alert" className="rounded-soft bg-danger/10 px-4 py-3 text-body-sm font-semibold text-danger">{error}</p>}

      {isLoading && requests.length === 0 && (
        <p role="status" className="py-10 text-center text-body-sm text-muted">
          Chargement des réservations…
        </p>
      )}

      {!isLoading && !error && visible.length === 0 && (
        <p className="rounded-card border border-dashed border-line px-6 py-10 text-center text-body-sm text-muted">{emptyMessage}</p>
      )}

      {visible.length > 0 && (
        <RoomRequestList
          requests={visible}
        />
      )}

      <Pagination
        page={page}
        totalPages={Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE))}
        totalItems={filtered.length}
        itemsPerPage={ITEMS_PER_PAGE}
        itemLabel="réservation"
        onPageChange={setPage}
      />
    </section>
  );
}
