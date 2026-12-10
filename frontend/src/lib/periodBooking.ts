import { addDays } from '@/lib/campaignPlanning';
import type { BookingPeriod, OccupiedSlot, RoomBookingRules } from '@/lib/api/types';
import type { DayState } from '@/lib/bookingAvailability';

export type { BookingPeriod } from '@/lib/api/types';

export const BOOKING_PERIODS: { value: BookingPeriod; label: string }[] = [
  { value: 'morning', label: 'Matin' },
  { value: 'afternoon', label: 'Après-midi' },
  { value: 'evening', label: 'Soirée' },
  { value: 'full_day', label: 'Toute la journée' },
];

export interface PeriodSlotSelection {
  startDay: string | null;
  endDay: string | null;
  period: BookingPeriod | null;
}

export interface PeriodBusyInterval {
  startDay: string;
  endDay: string;
  period: BookingPeriod | null;
}

export interface PeriodAvailabilityContext {
  rules: RoomBookingRules;
  busy: PeriodBusyInterval[];
  today: string;
  limitedDays?: ReadonlySet<string>;
}

export const EMPTY_PERIOD_SLOT: PeriodSlotSelection = {
  startDay: null,
  endDay: null,
  period: null,
};

export function isPeriodDateRangeComplete(
  slot: PeriodSlotSelection,
): slot is PeriodSlotSelection & { startDay: string; endDay: string } {
  return Boolean(slot.startDay && slot.endDay);
}

export function toPeriodBusyIntervals(slots: OccupiedSlot[]): PeriodBusyInterval[] {
  return slots.map((slot) => ({
    startDay: slot.start.slice(0, 10),
    endDay: slot.end.slice(0, 10),
    period: slot.periode ?? null,
  }));
}

function periodsOverlap(first: BookingPeriod | null, second: BookingPeriod | null): boolean {
  if (first === null || second === null) return true;
  return first === 'full_day' || second === 'full_day' || first === second;
}

export function isPeriodAvailable(
  startDay: string,
  endDay: string,
  period: BookingPeriod,
  context: PeriodAvailabilityContext,
): boolean {
  return !isPeriodConflicted(startDay, endDay, period, context.busy);
}

export function isPeriodConflicted(
  startDay: string,
  endDay: string,
  period: BookingPeriod | null,
  busyIntervals: PeriodBusyInterval[],
): boolean {
  return busyIntervals.some(
    (busy) =>
      busy.startDay <= endDay &&
      busy.endDay >= startDay &&
      periodsOverlap(period, busy.period),
  );
}

export function getAvailablePeriods(
  slot: Pick<PeriodSlotSelection, 'startDay' | 'endDay'>,
  context: PeriodAvailabilityContext,
): BookingPeriod[] {
  const { startDay, endDay } = slot;
  if (!startDay || !endDay) return [];
  return BOOKING_PERIODS
    .map(({ value }) => value)
    .filter((period) => isPeriodAvailable(startDay, endDay, period, context));
}

function blockedPeriod(day: string, rules: RoomBookingRules) {
  return rules.blockedPeriods.find((period) => day >= period.start && day <= period.end);
}

export function getPeriodDayState(day: string, context: PeriodAvailabilityContext): DayState {
  if (day < context.today || day > context.rules.lastDay) return 'unavailable';
  if (blockedPeriod(day, context.rules)) return 'blocked';

  const availableCount = getAvailablePeriods({ startDay: day, endDay: day }, context).length;
  if (availableCount === 0) return 'full';
  if (availableCount < BOOKING_PERIODS.length || context.limitedDays?.has(day)) return 'partial';
  return 'free';
}

export function getMaxPeriodEndDay(startDay: string, context: PeriodAvailabilityContext): string {
  let last = startDay;
  for (let offset = 1; offset < context.rules.maxDays; offset += 1) {
    const day = addDays(startDay, offset);
    const state = getPeriodDayState(day, context);
    if (state === 'unavailable' || state === 'blocked' || state === 'full') return last;
    last = day;
  }
  return last;
}

export function normalizePeriodSlot(
  slot: PeriodSlotSelection,
  context: PeriodAvailabilityContext,
): PeriodSlotSelection {
  const { startDay } = slot;
  if (!startDay) return EMPTY_PERIOD_SLOT;

  const startState = getPeriodDayState(startDay, context);
  if (startState === 'unavailable' || startState === 'blocked' || startState === 'full') return EMPTY_PERIOD_SLOT;

  const maxEnd = getMaxPeriodEndDay(startDay, context);
  const endDay = slot.endDay && slot.endDay >= startDay && slot.endDay <= maxEnd ? slot.endDay : startDay;
  const available = getAvailablePeriods({ startDay, endDay }, context);
  const period = slot.period && available.includes(slot.period) ? slot.period : null;

  return { startDay, endDay, period };
}

export function isPeriodSlotComplete(
  slot: PeriodSlotSelection,
): slot is { startDay: string; endDay: string; period: BookingPeriod } {
  return Boolean(slot.startDay && slot.endDay && slot.period);
}

export function formatBookingPeriod(period: BookingPeriod | null): string {
  return BOOKING_PERIODS.find((option) => option.value === period)?.label ?? 'Période non renseignée';
}

export function countPeriodDays(startDay: string, endDay: string): number {
  const start = new Date(`${startDay}T12:00:00`);
  const end = new Date(`${endDay}T12:00:00`);
  return Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1;
}

export function periodDateRange(startDay: string, endDay: string): { start: string; end: string } {
  return {
    start: `${startDay}T00:00:00`,
    end: `${endDay}T23:59:59`,
  };
}
