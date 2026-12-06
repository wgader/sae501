import RequestInfoField from '@/components/admin/equipment/request/RequestInfoField';
import { formatDayLabel, formatSlotRange } from '@/lib/campaignDates';
import type { CampaignRequest } from '@/lib/api/types';
import { formatBookingPeriod } from '@/lib/periodBooking';

export default function RoomRequestDetailsCard({ request }: { request: CampaignRequest }) {
  const startDay = request.dateDebut?.slice(0, 10) ?? '';
  const endDay = request.dateFin?.slice(0, 10) ?? '';
  const dateRange = startDay === endDay
    ? formatDayLabel(startDay)
    : `${formatDayLabel(startDay)} – ${formatDayLabel(endDay)}`;

  return (
    <section aria-labelledby="request-details-title" className="rounded-card border border-line bg-white p-5 sm:p-6">
      <h2 id="request-details-title" className="text-lg font-black text-ink">Réservation</h2>
      <dl className="mt-4 grid gap-4 border-t border-line pt-4 sm:grid-cols-2">
        <RequestInfoField label="Salle">{request.salle.nom || 'Non renseignée'}</RequestInfoField>
        <RequestInfoField label="Créneau">
          {request.periode
            ? `${dateRange} · ${formatBookingPeriod(request.periode)}`
            : formatSlotRange(request.dateDebut, request.dateFin)}
        </RequestInfoField>
        <RequestInfoField label="Effectif attendu">
          {request.capaciteAttendue ?? 'Non renseigné'}
          {request.capaciteAttendue !== null && ` / ${request.salle.capaciteMax ?? '—'} places`}
        </RequestInfoField>
        <div className="sm:col-span-2">
          <RequestInfoField label="Motif de l’événement">{request.motifEvenement || 'Non renseigné'}</RequestInfoField>
        </div>
      </dl>
      {request.decisionComment && (
        <div className="mt-5 border-t border-line pt-4">
          <RequestInfoField label="Message de la mairie">{request.decisionComment}</RequestInfoField>
        </div>
      )}
    </section>
  );
}
