import type { ReactNode } from 'react';
import Button from '@/components/ui/Button';
import Notice from '@/components/ui/Notice';
import { formatLongDay } from '@/lib/bookingAvailability';
import { countPeriodDays, formatBookingPeriod, isPeriodDateRangeComplete, type PeriodSlotSelection } from '@/lib/periodBooking';

interface EquipmentReservationPanelProps {
  slot: PeriodSlotSelection;
  quantity: number;
  canSubmit: boolean;
  isSubmitting: boolean;
  error: string | null;
  hint: string | null;
  selectionControls: ReactNode;
  finalField: ReactNode;
}

const termClassName = 'text-label font-bold uppercase tracking-label text-muted';
const valueClassName = 'mt-0.5 font-bold text-ink first-letter:uppercase';

/** Contrôles de réservation, récapitulatif et validation dans le panneau latéral. */
export default function EquipmentReservationPanel({
  slot,
  quantity,
  canSubmit,
  isSubmitting,
  error,
  hint,
  selectionControls,
  finalField,
}: EquipmentReservationPanelProps) {
  return (
    <aside aria-label="Votre réservation" className="space-y-5 rounded-card border border-line bg-white p-5 shadow-card sm:p-6 lg:col-span-5">
      <h2 className="text-lg font-black text-ink">Votre réservation</h2>
      {selectionControls}

      {isPeriodDateRangeComplete(slot) ? (
        <dl className="grid gap-3 border-t border-line pt-4 text-body-sm sm:grid-cols-2">
          <div>
            <dt className={termClassName}>Retrait</dt>
            <dd className={valueClassName}>{formatLongDay(slot.startDay)}</dd>
          </div>
          <div>
            <dt className={termClassName}>Restitution</dt>
            <dd className={valueClassName}>{formatLongDay(slot.endDay)}</dd>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:col-span-2">
            <div>
              <dt className={termClassName}>Durée</dt>
              <dd className={valueClassName}>{countPeriodDays(slot.startDay, slot.endDay)} jour{slot.startDay === slot.endDay ? '' : 's'}</dd>
            </div>
            <div>
              <dt className={termClassName}>Période souhaitée</dt>
              <dd className={valueClassName}>{slot.period ? formatBookingPeriod(slot.period) : 'Sans préférence'}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className={termClassName}>Quantité</dt>
              <dd className={valueClassName}>
                {quantity} unité{quantity > 1 ? 's' : ''}
              </dd>
            </div>
          </div>
        </dl>
      ) : (
        <p className="border-t border-line pt-4 text-body-sm text-muted">Aucune période sélectionnée pour le moment.</p>
      )}

      {error && <Notice tone="danger">{error}</Notice>}
      {finalField}

      <Button type="submit" disabled={!canSubmit} className="w-full">
        {isSubmitting ? 'Envoi…' : 'Valider la demande'}
      </Button>
      {hint && <p className="text-center text-meta text-muted">{hint}</p>}
    </aside>
  );
}
