'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useId, useMemo, useState, type FormEvent } from 'react';
import SlotPicker from '@/components/booking/SlotPicker';
import { fieldControlVariants, fieldLabelVariants } from '@/components/admin/campaign/fieldStyles';
import EquipmentDetailVisual from '@/components/equipment/EquipmentDetailVisual';
import EquipmentQuantitySelector from '@/components/equipment/EquipmentQuantitySelector';
import EquipmentReservationPanel from '@/components/equipment/reservation/EquipmentReservationPanel';
import Button from '@/components/ui/Button';
import Notice from '@/components/ui/Notice';
import RequestSuccessModal from '@/components/ui/RequestSuccessModal';
import { IconArrowLeft, IconCampagne, IconMateriel } from '@/components/ui/icons';
import { useEquipmentOccupancy } from '@/hooks/useEquipmentOccupancy';
import { useEquipmentPeriodStock } from '@/hooks/useEquipmentPeriodStock';
import { ApiError, createEquipmentReservation } from '@/lib/api';
import type { Equipment } from '@/lib/api/types';
import { formatLongDay, formatTime, readBookingClock } from '@/lib/bookingAvailability';
import { useEquipmentCategories } from '@/hooks/useEquipmentCategories';
import { buildEquipmentContext, toEquipmentDateRange } from '@/lib/equipmentOccupancy';
import {
  EMPTY_PERIOD_SLOT,
  formatBookingPeriod,
  isPeriodDateRangeComplete,
  normalizePeriodSlot,
  type PeriodSlotSelection,
} from '@/lib/periodBooking';
import { logger } from '@/lib/logger';

interface EquipmentReservationViewProps {
  equipment: Equipment;
}

/** Réservation d'un équipement : période sur le calendrier, quantité, puis motif. */
export default function EquipmentReservationView({ equipment }: EquipmentReservationViewProps) {
  const motifId = useId();
  const router = useRouter();
  const [clock] = useState(readBookingClock);
  const occupancy = useEquipmentOccupancy(equipment.id);
  const { labelOf } = useEquipmentCategories();

  const [rawSlot, setRawSlot] = useState<PeriodSlotSelection>(EMPTY_PERIOD_SLOT);
  const [requestedQuantity, setRequestedQuantity] = useState(1);
  const [motif, setMotif] = useState('');
  const [stockVersion, setStockVersion] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isCreated, setIsCreated] = useState(false);

  const context = useMemo(
    () => (occupancy.occupancy ? buildEquipmentContext(occupancy.occupancy, clock) : null),
    [occupancy.occupancy, clock],
  );
  const slot = useMemo(() => (context ? normalizePeriodSlot(rawSlot, context) : EMPTY_PERIOD_SLOT), [rawSlot, context]);

  const dateRange = isPeriodDateRangeComplete(slot) ? toEquipmentDateRange(slot.startDay, slot.endDay) : null;
  const start = dateRange?.start ?? null;
  const end = dateRange?.end ?? null;
  const stock = useEquipmentPeriodStock(equipment.id, start, end, stockVersion);

  const requestLimit = occupancy.occupancy?.maxQuantityPerRequest ?? null;
  const maximum = Math.min(stock.available ?? 0, requestLimit ?? Number.POSITIVE_INFINITY);
  const quantity = Math.max(1, Math.min(requestedQuantity, maximum));
  const hasStock = stock.available !== null && stock.available > 0;
  const canSubmit = isPeriodDateRangeComplete(slot) && hasStock && motif.trim().length > 0 && !stock.loading && !isSubmitting;

  let hint: string | null = null;
  if (!isPeriodDateRangeComplete(slot)) hint = 'Choisissez vos dates ; la période est facultative.';
  else if (stock.available === 0) hint = 'Aucune unité disponible sur cette période.';
  else if (motif.trim().length === 0) hint = 'Indiquez le motif de votre événement.';

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit || !dateRange || !isPeriodDateRangeComplete(slot)) return;

    setIsSubmitting(true);
    setError(null);
    try {
      await createEquipmentReservation({
        motifEvenement: motif.trim(),
        dateRetrait: dateRange.start,
        dateRestitution: dateRange.end,
        periode: slot.period,
        lignes: [{ materielId: equipment.id, quantite: quantity }],
      });
      setIsCreated(true);
      window.scrollTo({ top: 0 });
    } catch (err: unknown) {
      logger.error('Réservation du matériel impossible', err);
      setError(err instanceof Error ? err.message : 'Impossible de déposer la demande.');
      if (err instanceof ApiError && err.status === 409) {
        occupancy.refresh();
        setStockVersion((current) => current + 1);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isCreated && isPeriodDateRangeComplete(slot)) {
    return (
      <RequestSuccessModal
        isOpen={isCreated}
        onClose={() => router.push('/materiel')}
        title="Demande de matériel en attente de validation"
        description={`Votre demande pour ${quantity} × ${equipment.designation}, ${
          slot.startDay === slot.endDay
            ? `le ${formatLongDay(slot.startDay)}`
            : `du ${formatLongDay(slot.startDay)} au ${formatLongDay(slot.endDay)}`
        }, période ${slot.period ? formatBookingPeriod(slot.period) : 'sans préférence horaire'} a bien été enregistrée. Elle est en attente de validation par la mairie.`}
        followHref="/historique"
      />
    );
  }

  return (
    <form method="post" onSubmit={submit} className="space-y-8">
      <header>
        <Link
          href="/materiel"
          className="inline-flex items-center gap-1.5 text-meta font-bold uppercase tracking-label text-muted transition-colors hover:text-ink"
        >
          <IconArrowLeft />
          Tout le matériel
        </Link>
        <p className="mt-4 text-label font-bold uppercase tracking-eyebrow text-primary">{labelOf(equipment.categorie)}</p>
        <h1 className="mt-1 text-3xl font-black tracking-display text-ink sm:text-4xl">{equipment.designation}</h1>
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-body-sm text-muted">
          <li className="flex items-center gap-1.5">
            <IconMateriel className="h-4 w-4 shrink-0 text-primary" />
            {equipment.stockTotal} unité{equipment.stockTotal > 1 ? 's' : ''} au total
          </li>
          <li className="flex items-center gap-1.5">
            <IconCampagne className="h-4 w-4 shrink-0 text-primary" />
            {equipment.maxConsecutiveDays} jour{equipment.maxConsecutiveDays > 1 ? 's' : ''} d’affilée maximum
          </li>
        </ul>
      </header>

      <div className="grid items-start gap-8 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <EquipmentDetailVisual equipment={equipment} />
          {equipment.description && <p className="text-body text-ink">{equipment.description}</p>}
          {equipment.consignesUtilisation && (
            <Notice tone="info" title="Consignes d’utilisation">
              {equipment.consignesUtilisation}
            </Notice>
          )}
        </div>

        <EquipmentReservationPanel
          slot={slot}
          quantity={quantity}
          canSubmit={canSubmit}
          isSubmitting={isSubmitting}
          error={error}
          hint={hint}
          selectionControls={
            <>
              <section aria-labelledby="equipment-period-title" className="space-y-4">
                <h3 id="equipment-period-title" className="text-label font-bold uppercase tracking-label text-muted">
                  Vos dates
                </h3>
                <p role="status" className="text-body-sm text-muted">
                  {occupancy.loading && !context
                    ? 'Vérification des disponibilités…'
                    : 'Touchez le jour de retrait puis celui de restitution ; la période horaire est facultative.'}
                </p>
                {occupancy.occupancy && (
                  <p className="text-body-sm text-ink">
                    Horaires habituels du service : {formatTime(occupancy.occupancy.deskOpening)} à {formatTime(occupancy.occupancy.deskClosing)}. La période se convient avec la mairie.
                    {occupancy.occupancy.pickupLocation && <> · {occupancy.occupancy.pickupLocation}</>}
                  </p>
                )}
                {occupancy.failed && (
                  <Notice
                    tone="danger"
                    title="Disponibilités indisponibles"
                    action={
                      <Button variant="secondary" size="sm" onClick={occupancy.refresh}>
                        Réessayer
                      </Button>
                    }
                  >
                    Impossible de charger le calendrier de cet équipement.
                  </Notice>
                )}
                {context && (
                  <SlotPicker slot={slot} context={context} onChange={setRawSlot} partialLabel="Stock limité" />
                )}
              </section>

              <section aria-labelledby="equipment-quantity-title" className="space-y-3 border-t border-line pt-4">
                <h3 id="equipment-quantity-title" className={fieldLabelVariants()}>
                  Quantité souhaitée
                </h3>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div role="status">
                    <p className="text-body-sm text-muted">
                      {!isPeriodDateRangeComplete(slot) && 'Choisissez d’abord vos dates.'}
                      {stock.loading && 'Vérification du stock…'}
                      {stock.failed && 'Stock impossible à vérifier.'}
                      {stock.available !== null && `${stock.available} disponible${stock.available > 1 ? 's' : ''} sur cette période`}
                    </p>
                    {requestLimit !== null && stock.available !== null && stock.available > requestLimit && (
                      <p className="mt-1 text-meta text-muted">La mairie limite chaque demande à {requestLimit} unité{requestLimit > 1 ? 's' : ''}.</p>
                    )}
                  </div>
                  {hasStock && <EquipmentQuantitySelector quantity={quantity} maximum={maximum} onChange={setRequestedQuantity} />}
                </div>
              </section>
            </>
          }
          finalField={
            <div>
              <label htmlFor={motifId} className={fieldLabelVariants()}>
                Motif de l’événement *
              </label>
              <textarea
                id={motifId}
                required
                rows={3}
                value={motif}
                placeholder="Ex : fête de quartier, assemblée générale…"
                onChange={(event) => setMotif(event.target.value)}
                className={fieldControlVariants()}
              />
            </div>
          }
        />
      </div>
    </form>
  );
}
