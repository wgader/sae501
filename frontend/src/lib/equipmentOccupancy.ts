import { addDays } from '@/lib/campaignPlanning';
import type { EquipmentOccupancy, RoomBookingRules } from '@/lib/api/types';
import type { PeriodAvailabilityContext, PeriodBusyInterval } from '@/lib/periodBooking';
import { roomDayKey } from '@/lib/roomFilters';

function engagedByDay(occupancy: EquipmentOccupancy): Map<string, number> {
  const engaged = new Map<string, number>();

  occupancy.reservations.forEach(({ start, end, quantite }) => {
    const lastDay = roomDayKey(new Date(end));
    for (let day = roomDayKey(new Date(start)); day <= lastDay; day = addDays(day, 1)) {
      engaged.set(day, (engaged.get(day) ?? 0) + quantite);
    }
  });

  return engaged;
}

/** Traduit le stock engagé en calendrier : jour sans stock complet, jour entamé signalé. */
export function buildEquipmentContext(
  occupancy: EquipmentOccupancy,
  clock: { today: string; nowMinutes: number },
): PeriodAvailabilityContext {
  const rules: RoomBookingRules = {
    lastDay: occupancy.lastDay,
    maxDays: occupancy.maxConsecutiveDays,
    stepMinutes: 30,
    minMinutes: 30,
    openingTime: occupancy.deskOpening,
    closingTime: occupancy.deskClosing,
    blockedPeriods: [],
  };

  const busy: PeriodBusyInterval[] = [];
  const limitedDays = new Set<string>();
  engagedByDay(occupancy).forEach((quantity, day) => {
    if (quantity >= occupancy.stockTotal) busy.push({ startDay: day, endDay: day, period: null });
    else limitedDays.add(day);
  });

  return { rules, busy, limitedDays, today: clock.today };
}

export function toEquipmentDateRange(startDay: string, endDay: string): { start: string; end: string } {
  return { start: startDay, end: endDay };
}
