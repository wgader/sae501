'use client';

import { useId, useState, type ReactNode } from 'react';
import { fieldControlVariants, fieldHintVariants, fieldLabelVariants } from '@/components/admin/campaign/fieldStyles';
import BookingPeriodSelector from '@/components/booking/BookingPeriodSelector';
import { IconTrash } from '@/components/ui/icons';
import type { PublicRoom } from '@/lib/api';
import { readBookingClock } from '@/lib/bookingAvailability';
import { WISH_PERIODS, type WishDraft, type WishErrors, type WishField } from '@/lib/campaignWishes';

interface WishLineEditorProps {
  index: number;
  wish: WishDraft;
  rooms: PublicRoom[];
  errors: WishErrors;
  /** Ce vœu chevauche un autre vœu du dossier. */
  overlaps: boolean;
  showErrors: boolean;
  canRemove: boolean;
  periodStart: string | null;
  periodEnd: string | null;
  onChange: (field: WishField, value: string) => void;
  onRemove: () => void;
}

/** Un vœu de campagne : salle, date, période, activité, public et effectif. */
export default function WishLineEditor({
  index,
  wish,
  rooms,
  errors,
  overlaps,
  showErrors,
  canRemove,
  periodStart,
  periodEnd,
  onChange,
  onRemove,
}: WishLineEditorProps) {
  const baseId = useId();
  const roomSelectId = `${baseId}-room`;
  const periodErrorId = `${baseId}-periode-error`;
  const [clock] = useState(readBookingClock);
  const visible = (field: WishField) => (showErrors ? errors[field] : undefined);

  const field = (name: WishField, label: string, control: (id: string, invalid: boolean) => ReactNode) => {
    const id = `${baseId}-${name}`;
    const error = visible(name);
    return (
      <div>
        <label htmlFor={id} className={fieldLabelVariants()}>{label}</label>
        {control(id, Boolean(error))}
        {error && <p id={`${id}-error`} className={fieldHintVariants({ tone: 'danger' })}>{error}</p>}
      </div>
    );
  };

  /** Attributs communs à chaque champ : valeur, erreur annoncée et style. */
  const control = (name: WishField, id: string, invalid: boolean) => ({
    id,
    value: wish[name],
    'aria-invalid': invalid,
    'aria-describedby': invalid ? `${id}-error` : undefined,
    onChange: (event: { target: { value: string } }) => onChange(name, event.target.value),
    className: fieldControlVariants({ invalid }),
  });

  const minimumDate = [periodStart, clock.today]
    .filter((date): date is string => Boolean(date))
    .sort()
    .pop();
  const maximumDate = periodEnd ?? undefined;

  return (
    <fieldset className={`rounded-card border bg-white p-5 sm:p-6 ${overlaps ? 'border-danger' : 'border-line'}`}>
      <legend className="sr-only">Vœu {index + 1}</legend>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-body font-black text-ink" aria-hidden="true">Vœu {index + 1}</p>
        {canRemove && (
          <button type="button" onClick={onRemove} className="inline-flex items-center gap-1.5 rounded-control px-2 py-1 text-meta font-bold text-muted transition-colors hover:bg-danger/10 hover:text-danger cursor-pointer">
            <IconTrash className="h-4 w-4" />
            Retirer
          </button>
        )}
      </div>
      {overlaps && (
        <p className="mb-4 rounded-soft bg-danger/10 px-3 py-2 text-meta font-semibold text-danger">
          Ce vœu chevauche un autre vœu de votre dossier (même salle, même jour).
        </p>
      )}
      <section aria-labelledby={`${baseId}-room-title`} className="mb-6">
        <h3 id={`${baseId}-room-title`} className="mb-3 text-lg font-black text-ink">
          Choisissez une salle
        </h3>
        <label htmlFor={roomSelectId} className={fieldLabelVariants()}>
          Salle souhaitée
        </label>
        <select
          id={roomSelectId}
          required
          value={wish.salleId}
          aria-invalid={Boolean(errors.salleId)}
          aria-describedby={errors.salleId ? `${roomSelectId}-error` : undefined}
          onChange={(event) => onChange('salleId', event.target.value)}
          className={fieldControlVariants({ invalid: Boolean(errors.salleId) })}
        >
          <option value="">Choisir une salle</option>
          {rooms.map((room) => (
            <option key={room.id} value={String(room.id)}>
              {room.nom} — {room.capaciteMax} personnes
            </option>
          ))}
        </select>
        {errors.salleId && (
          <p id={`${roomSelectId}-error`} role="alert" className={fieldHintVariants({ tone: 'danger' })}>
            {errors.salleId}
          </p>
        )}
      </section>
      <section aria-labelledby={`${baseId}-slot-title`} className="space-y-6">
        <h3 id={`${baseId}-slot-title`} className="text-lg font-black text-ink">Date et période</h3>
        <div className="grid gap-6 lg:grid-cols-12">
          <fieldset className="space-y-4 rounded-card border border-line bg-white p-4 lg:col-span-7">
            <legend className="px-1 text-label font-bold uppercase tracking-label text-muted">Sélection du créneau</legend>
            {field('startDate', 'Date souhaitée', (id, invalid) => (
              <input
                type="date"
                required
                min={minimumDate}
                max={maximumDate}
                {...control('startDate', id, invalid)}
                onChange={(event) => {
                  const date = event.target.value;
                  onChange('startDate', date);
                  onChange('dayOfWeek', date
                    ? String(((new Date(`${date}T00:00:00.000Z`).getUTCDay() + 6) % 7) + 1)
                    : '');
                }}
              />
            ))}
            {visible('dayOfWeek') && (
              <p role="alert" className={fieldHintVariants({ tone: 'danger' })}>{errors.dayOfWeek}</p>
            )}
            <fieldset
              aria-invalid={Boolean(visible('periode'))}
              aria-describedby={visible('periode') ? periodErrorId : undefined}
              className="space-y-3"
            >
              <legend className={fieldLabelVariants()}>Période souhaitée</legend>
              <BookingPeriodSelector
                selectedPeriod={WISH_PERIODS.find(({ value }) => value === wish.periode)?.value ?? null}
                onSelect={(period) => onChange('periode', period)}
              />
              {visible('periode') && (
                <p id={periodErrorId} role="alert" className={fieldHintVariants({ tone: 'danger' })}>
                  {errors.periode}
                </p>
              )}
            </fieldset>
          </fieldset>
          <aside aria-label="Détails du vœu" className="space-y-5 lg:col-span-5">
            <div className="space-y-4">
              {field('activity', 'Activité', (id, invalid) => (
                <input type="text" maxLength={120} placeholder="exemple : entraînement de basket U13" {...control('activity', id, invalid)} />
              ))}
              {field('expectedAttendance', 'Effectif prévu (facultatif)', (id, invalid) => (
                <input type="number" min={1} inputMode="numeric" {...control('expectedAttendance', id, invalid)} />
              ))}
            </div>
          </aside>
        </div>
      </section>
    </fieldset>
  );
}
