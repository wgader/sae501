 'use client';

import Image from 'next/image';
import { useId, useMemo, useState, type FormEvent } from 'react';
import SlotPicker from '@/components/booking/SlotPicker';
import { fieldControlVariants, fieldHintVariants, fieldLabelVariants } from '@/components/admin/campaign/fieldStyles';
import Button from '@/components/ui/Button';
import Notice from '@/components/ui/Notice';
import VaultDocumentSelector from '@/components/vault/VaultDocumentSelector';
import RequestSuccessModal from '@/components/ui/RequestSuccessModal';
import { IconAccessible, IconArrowLeft, IconLocation, IconMembres, IconSalle } from '@/components/ui/icons';
import { useRoomOccupancy } from '@/hooks/useRoomOccupancy';
import { ApiError, createRoomReservation, getMediaUrl } from '@/lib/api';
import type { PublicRoom, RoomBookingRules } from '@/lib/api/types';
import {
  formatLongDay,
  readBookingClock,
} from '@/lib/bookingAvailability';
import {
  BOOKING_PERIODS,
  countPeriodDays,
  formatBookingPeriod,
  getAvailablePeriods,
  isPeriodDateRangeComplete,
  normalizePeriodSlot,
  type PeriodAvailabilityContext,
  type PeriodSlotSelection,
} from '@/lib/periodBooking';
import { logger } from '@/lib/logger';

interface OneOffRoomViewProps {
  room: PublicRoom;
  rules: RoomBookingRules;
  initialSlot: PeriodSlotSelection;
  initialAttendees: number | '';
  onBack: () => void;
}

/** Fiche d'une salle : disponibilités, choix du créneau et demande de réservation ponctuelle. */
export default function OneOffRoomView({ room, rules, initialSlot, initialAttendees, onBack }: OneOffRoomViewProps) {
  const motifId = useId();
  const attendeesId = useId();
  const [clock] = useState(readBookingClock);
  const occupancy = useRoomOccupancy(room.id, clock.today, rules.lastDay);

  const [rawSlot, setRawSlot] = useState(initialSlot);
  const [motif, setMotif] = useState('');
  const [attendees, setAttendees] = useState<number | ''>(initialAttendees);
  const [file, setFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isConflict, setIsConflict] = useState(false);
  const [isCreated, setIsCreated] = useState(false);

  const context = useMemo<PeriodAvailabilityContext>(
    () => ({ rules, busy: occupancy.busy ?? [], ...clock }),
    [rules, occupancy.busy, clock],
  );
  const slot = useMemo(() => normalizePeriodSlot(rawSlot, context), [rawSlot, context]);

  const imageUrl = getMediaUrl(room.imageUrl);
  const exceedsCapacity = attendees !== '' && attendees > room.capaciteMax;
  const invalidAttendees = attendees !== '' && attendees <= 0;
  const availablePeriods = getAvailablePeriods(slot, context);
  const periodCanBeOmitted = slot.period !== null || availablePeriods.length === BOOKING_PERIODS.length;
  const canSubmit =
    isPeriodDateRangeComplete(slot) && periodCanBeOmitted && !occupancy.loading && !occupancy.failed && motif.trim().length > 0 && !exceedsCapacity && !invalidAttendees && !isSubmitting;

  const missingStep = !isPeriodDateRangeComplete(slot)
    ? 'Choisissez vos dates ; la période est facultative.'
    : !periodCanBeOmitted
      ? 'Choisissez une période disponible ou des dates libres toute la journée.'
      : motif.trim().length === 0
        ? 'Indiquez le motif de votre événement.'
        : null;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit || !isPeriodDateRangeComplete(slot)) return;

    setIsSubmitting(true);
    setError(null);
    setIsConflict(false);
    try {
      await createRoomReservation({
        salleId: room.id,
        motifEvenement: motif.trim(),
        dateDebut: slot.startDay,
        dateFin: slot.endDay,
        periode: slot.period,
        capaciteAttendue: attendees === '' ? null : attendees,
        justificatif: file,
        forCampaign: false,
      });
      setIsCreated(true);
      window.scrollTo({ top: 0 });
    } catch (err: unknown) {
      logger.error('Réservation de la salle impossible', err);
      const conflict = err instanceof ApiError && err.status === 409;
      setIsConflict(conflict);
      setError(
        conflict
          ? 'Ce créneau vient d’être réservé par une autre association. Le calendrier a été mis à jour : choisissez un autre créneau.'
          : err instanceof Error
            ? err.message
            : 'Impossible d’enregistrer la réservation. Veuillez réessayer.',
      );
      if (conflict) occupancy.refresh();
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isCreated && isPeriodDateRangeComplete(slot)) {
    return (
      <RequestSuccessModal
        isOpen={isCreated}
        onClose={onBack}
        title="Créneau réservé, en attente de confirmation"
        description={`La réservation de ${room.nom}, ${
          slot.startDay === slot.endDay
            ? `le ${formatLongDay(slot.startDay)}`
            : `du ${formatLongDay(slot.startDay)} au ${formatLongDay(slot.endDay)}`
        }, période ${slot.period ? formatBookingPeriod(slot.period) : 'sans préférence horaire'} a bien été enregistrée. Le créneau est bloqué pour votre association jusqu’à la décision de la mairie.`}
        followHref="/historique"
      />
    );
  }

  return (
    <form method="post" onSubmit={submit} className="space-y-8">
      <header className="space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex cursor-pointer items-center gap-1.5 text-meta font-bold uppercase tracking-label text-muted transition-colors hover:text-ink"
        >
          <IconArrowLeft />
          Toutes les salles
        </button>
        <div>
          <p className="text-meta font-bold uppercase tracking-label text-primary">Réservation ponctuelle</p>
          <h1 className="mt-1 text-3xl font-black tracking-display text-ink sm:text-4xl">Réserver une salle</h1>
        </div>
      </header>

      <div className="grid items-start gap-8 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-7">
          <article className="overflow-hidden rounded-card border border-line bg-white shadow-card">
            <div className="relative h-56 bg-paper sm:h-72">
              {imageUrl ? (
                <Image
                  src={imageUrl}
                  alt={room.nom}
                  fill
                  unoptimized
                  sizes="(max-width: 1024px) 100vw, 60vw"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-muted/40">
                  <IconSalle className="h-16 w-16" />
                </div>
              )}
            </div>
            <div className="space-y-4 p-5 sm:p-6">
              <p className="text-meta font-bold uppercase tracking-label text-primary">
                {room.typologieLabel || room.typologie || 'Salle municipale'}
              </p>
              <h2 className="text-2xl font-black tracking-display text-ink">{room.nom}</h2>
              <ul className="flex flex-wrap gap-x-5 gap-y-2 text-body-sm text-muted">
                <li className="flex items-center gap-1.5">
                  <IconLocation className="h-4 w-4 shrink-0 text-primary" />
                  {room.adresse}
                </li>
                <li className="flex items-center gap-1.5">
                  <IconMembres className="h-4 w-4 shrink-0 text-primary" />
                  {room.capaciteMax} personnes
                </li>
                {room.accesPmr && (
                  <li className="flex items-center gap-1.5">
                    <IconAccessible className="h-4 w-4 shrink-0 text-primary" />
                    Accès PMR
                  </li>
                )}
              </ul>
              {room.description && <p className="text-body-sm leading-relaxed text-ink">{room.description}</p>}
              {room.equipementsInclus.length > 0 && (
                <div>
                  <h3 className="text-label font-bold uppercase tracking-label text-muted">Équipements inclus</h3>
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {room.equipementsInclus.map((equipment) => (
                      <li key={equipment} className="rounded-pill bg-paper px-3 py-1 text-meta font-semibold text-ink">
                        {equipment}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </article>

          <section aria-labelledby="room-event-title" className="space-y-5 rounded-card border border-line bg-white p-5 sm:p-6">
            <div>
              <h2 id="room-event-title" className="text-lg font-black text-ink">
                Votre événement
              </h2>
              <p className="mt-1 text-body-sm text-muted">Complétez les informations nécessaires à votre demande.</p>
            </div>
            <div>
              <label htmlFor={motifId} className={fieldLabelVariants()}>
                Motif de l’événement *
              </label>
              <textarea
                id={motifId}
                required
                rows={3}
                value={motif}
                placeholder="Ex : assemblée générale, répétition, atelier…"
                onChange={(event) => setMotif(event.target.value)}
                className={fieldControlVariants()}
              />
            </div>
            <div>
              <label htmlFor={attendeesId} className={fieldLabelVariants()}>
                Nombre de personnes
              </label>
              <input
                id={attendeesId}
                type="number"
                min={1}
                max={room.capaciteMax}
                value={attendees}
                placeholder={`${room.capaciteMax} maximum`}
                aria-invalid={exceedsCapacity || invalidAttendees}
                onChange={(event) => setAttendees(event.target.value ? Number(event.target.value) : '')}
                className={fieldControlVariants({ invalid: exceedsCapacity || invalidAttendees })}
              />
              {exceedsCapacity && (
                <p role="alert" className={fieldHintVariants({ tone: 'danger' })}>
                  Cette salle accueille {room.capaciteMax} personnes au maximum.
                </p>
              )}
            </div>
            <div>
              <span className={fieldLabelVariants()}>
                Attestation d’assurance
              </span>
              <VaultDocumentSelector
                onFileSelect={setFile}
                accept=".pdf,.png,.jpg,.jpeg,.webp"
                hint="PDF, PNG, JPEG ou WebP, 10 Mo maximum."
                className="mt-2"
              />
            </div>
          </section>
        </div>

        <aside aria-label="Choix et récapitulatif du créneau" className="space-y-6 xl:sticky xl:top-6 xl:col-span-5">
          <section aria-labelledby="room-slot-title" className="rounded-card border border-line bg-white p-5 shadow-card sm:p-6">
            <h2 id="room-slot-title" className="text-lg font-black text-ink">
              Choisissez votre créneau
            </h2>
            <p role="status" className="mt-1 mb-5 text-body-sm text-muted">
              {occupancy.loading ? 'Vérification des disponibilités…' : 'Sélectionnez les dates ; la période est facultative.'}
            </p>
            {occupancy.failed ? (
              <Notice
                tone="danger"
                title="Disponibilités indisponibles"
                action={
                  <Button variant="secondary" size="sm" onClick={occupancy.refresh}>
                    Réessayer
                  </Button>
                }
              >
                Impossible de charger le calendrier de cette salle.
              </Notice>
            ) : (
              <SlotPicker slot={slot} context={context} onChange={setRawSlot} singleMonth noPreferenceDisabled />
            )}
          </section>

          <section aria-labelledby="room-summary-title" className="space-y-4 rounded-card border border-line bg-white p-5 shadow-card sm:p-6">
            <h2 id="room-summary-title" className="text-lg font-black text-ink">
              Récapitulatif
            </h2>
            {isPeriodDateRangeComplete(slot) ? (
              <dl className="space-y-3 border-t border-line pt-4 text-body-sm">
                <div>
                  <dt className="text-label font-bold uppercase tracking-label text-muted">
                    {slot.startDay === slot.endDay ? 'Date' : 'Du'}
                  </dt>
                  <dd className="mt-0.5 font-bold text-ink first-letter:uppercase">{formatLongDay(slot.startDay)}</dd>
                </div>
                <div>
                  <dt className="text-label font-bold uppercase tracking-label text-muted">
                    {slot.startDay === slot.endDay ? 'Période' : 'Au'}
                  </dt>
                  <dd className="mt-0.5 font-bold text-ink first-letter:uppercase">
                    {slot.startDay === slot.endDay ? (slot.period ? formatBookingPeriod(slot.period) : 'Sans préférence') : formatLongDay(slot.endDay)}
                  </dd>
                </div>
                {slot.startDay !== slot.endDay && (
                  <div>
                    <dt className="text-label font-bold uppercase tracking-label text-muted">Période</dt>
                    <dd className="mt-0.5 font-bold text-ink">{slot.period ? formatBookingPeriod(slot.period) : 'Sans préférence'}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-label font-bold uppercase tracking-label text-muted">Durée</dt>
                  <dd className="mt-0.5 font-bold text-ink">{countPeriodDays(slot.startDay, slot.endDay)} jour{slot.startDay === slot.endDay ? '' : 's'}</dd>
                </div>
              </dl>
            ) : (
              <p className="border-t border-line pt-4 text-body-sm text-muted">Aucun créneau sélectionné pour le moment.</p>
            )}

            {error && (
              <Notice tone="danger" title={isConflict ? 'Ce créneau n’est plus libre' : undefined}>
                {error}
              </Notice>
            )}

            <Button type="submit" disabled={!canSubmit} className="w-full">
              {isSubmitting ? 'Enregistrement…' : 'Confirmer la demande'}
            </Button>
            {missingStep && <p className="text-center text-meta text-muted">{missingStep}</p>}
          </section>
        </aside>
      </div>
    </form>
  );
}
