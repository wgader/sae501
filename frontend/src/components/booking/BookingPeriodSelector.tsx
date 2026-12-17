'use client';

import { cva } from 'class-variance-authority';
import { BOOKING_PERIODS, type BookingPeriod } from '@/lib/periodBooking';

interface BookingPeriodSelectorProps {
  selectedPeriod: BookingPeriod | null;
  availablePeriods?: readonly BookingPeriod[];
  onSelect: (period: BookingPeriod) => void;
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

export default function BookingPeriodSelector({
  selectedPeriod,
  availablePeriods = BOOKING_PERIODS.map(({ value }) => value),
  onSelect,
}: BookingPeriodSelectorProps) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {BOOKING_PERIODS.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          disabled={!availablePeriods.includes(value)}
          aria-pressed={selectedPeriod === value}
          onClick={() => onSelect(value)}
          className={periodVariants({ selected: selectedPeriod === value })}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
