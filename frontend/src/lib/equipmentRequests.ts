import type { AdminEquipmentReservation, AssociationStatus } from '@/lib/api';
import { mapRequestStatus, requestStatusToAssociationStatus, REQUEST_STATUS_LABELS } from '@/lib/requestStatus';
import { formatBookingPeriod } from '@/lib/periodBooking';

/** Badge d’une demande : statut ramené à l’un des trois états communs. */
export function requestStatusBadge(statut: AdminEquipmentReservation['statut']): { status: AssociationStatus; label: string } {
  const requestStatus = mapRequestStatus(statut);
  return {
    status: requestStatusToAssociationStatus(requestStatus),
    label: REQUEST_STATUS_LABELS[requestStatus],
  };
}

const shortDate = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' });
const fullDate = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Paris' });

/** « 12 déc. → 13 déc. 2026 » : période d’emprunt. */
export function formatBorrowPeriod(start: string | null, end: string | null, period?: AdminEquipmentReservation['periode']): string | null {
  if (!start) return null;
  const dateRange = end
    ? `${shortDate.format(new Date(start))} → ${fullDate.format(new Date(end))}`
    : fullDate.format(new Date(start));
  return period ? `${dateRange} · ${formatBookingPeriod(period)}` : dateRange;
}

/** « Déposée le 3 déc. 2026 » */
export const formatSubmittedAt = (iso: string | null) => (iso ? `Déposée le ${fullDate.format(new Date(iso))}` : null);

/** Nombre total d’unités demandées. */
export const totalUnits = (reservation: AdminEquipmentReservation) =>
  reservation.lignes.reduce((sum, line) => sum + (line.quantite ?? 0), 0);

/** « 4 × Barnum, 12 × Table pliante » */
export const linesSummary = (reservation: AdminEquipmentReservation) =>
  reservation.lignes.map((line) => `${line.quantite ?? 0} × ${line.designation ?? 'matériel supprimé'}`).join(', ');
