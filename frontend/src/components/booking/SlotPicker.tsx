'use client';

import { cva } from 'class-variance-authority';
import BookingCalendar, { type DayRange } from '@/components/booking/BookingCalendar';
import { formatLongDay, formatShortDay } from '@/lib/bookingAvailability';
import {
  BOOKING_PERIODS,
  EMPTY_PERIOD_SLOT,
  formatBookingPeriod,
  getAvailablePeriods,
  getMaxPeriodEndDay,
  getPeriodDayState,
  type PeriodAvailabilityContext,
  type PeriodSlotSelection,
} from '@/lib/periodBooking';

interface SlotPickerProps {
  slot: PeriodSlotSelection;
  context: PeriodAvailabilityContext;
  onChange: (slot: PeriodSlotSelection) => void;
  partialLabel?: string;
  recurrenceFrequency?: string;
  recurrenceStart?: string | null;
  singleMonth?: boolean;
  noPreferenceDisabled?: boolean;
}

const periodVariants = cva(
  'rounded-control border px-3 py-2.5 text-body-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-40',
  {
    variants: {
      selected: {
        true: 'border-primary bg-primary text-white',
        false: 'border-line bg-white text-ink hover:border-primary',
      },
    },
  },
);

/** Choix des jours puis d’une période, limité à ce que la salle et les règles permettent. */
export default function SlotPicker({
  slot,
  context,
  onChange,
  partialLabel = 'Partiellement réservé',
  recurrenceFrequency,
  recurrenceStart,
  singleMonth = false,
  noPreferenceDisabled = false,
}: SlotPickerProps) {
  const { rules, today } = context;

  const changeDays = (range: DayRange) => {
    onChange({ ...slot, startDay: range.start, endDay: range.end });
  };

  const availablePeriods = getAvailablePeriods(slot, context);
  const noPeriodLeft = slot.startDay !== null && availablePeriods.length === 0;

  return (
    <div className="space-y-6">
      <BookingCalendar
        value={{ start: slot.startDay, end: slot.endDay }}
        onChange={changeDays}
        firstDay={today}
        lastDay={rules.lastDay}
        getDayState={(day) => getPeriodDayState(day, context)}
        getMaxEndDay={(day) => getMaxPeriodEndDay(day, context)}
        partialLabel={partialLabel.toLowerCase()}
        recurrenceFrequency={recurrenceFrequency}
        recurrenceStart={recurrenceStart}
        singleMonth={singleMonth}
      />

      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-line pt-4">
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-meta text-muted">
          <li className="flex items-center gap-2">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-pill bg-ochre" />
            {partialLabel}
          </li>
          <li className="flex items-center gap-2">
            <span aria-hidden="true" className="font-bold line-through">
              15
            </span>
            Complet
          </li>
        </ul>
        {slot.startDay && (
          <button
            type="button"
            onClick={() => onChange(EMPTY_PERIOD_SLOT)}
            className="cursor-pointer text-meta font-bold text-ink underline underline-offset-2 hover:text-primary"
          >
            Effacer les dates
          </button>
        )}
      </div>

      <p className="text-meta text-muted">
        {rules.maxDays > 1 ? `${rules.maxDays} jours consécutifs maximum` : 'Une seule journée'} · réservable jusqu’au{' '}
        {formatLongDay(rules.lastDay)}.
      </p>

      <fieldset className="space-y-3 border-t border-line pt-4">
        <legend className="text-label font-bold uppercase tracking-label text-muted">
          Période facultative {slot.startDay ? `· ${formatShortDay(slot.startDay)}` : ''}
        </legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          <button
            type="button"
            disabled={noPreferenceDisabled && availablePeriods.length !== BOOKING_PERIODS.length}
            aria-pressed={slot.period === null}
            onClick={() => onChange({ ...slot, period: null })}
            className={periodVariants({ selected: slot.period === null })}
          >
            Sans préférence
          </button>
          {BOOKING_PERIODS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              disabled={!availablePeriods.includes(value)}
              aria-pressed={slot.period === value}
              onClick={() => onChange({ ...slot, period: value })}
              className={periodVariants({ selected: slot.period === value })}
            >
              {label}
            </button>
          ))}
        </div>
        {slot.period && (
          <p className="text-meta text-muted">
            Période sélectionnée : {formatBookingPeriod(slot.period)}
          </p>
        )}
        {noPreferenceDisabled && slot.startDay && availablePeriods.length !== BOOKING_PERIODS.length && (
          <p className="text-meta text-muted">
            Sans préférence, toute la journée doit être libre.
          </p>
        )}
        {noPeriodLeft && (
          <p role="alert" className="text-meta font-semibold text-danger">
            Aucune période n’est disponible sur ces dates. Choisissez d’autres jours.
          </p>
        )}
      </fieldset>
    </div>
  );
}
