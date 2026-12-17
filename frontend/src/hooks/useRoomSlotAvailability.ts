'use client';

import { useCallback, useEffect, useState } from 'react';
import { getRoomAvailability } from '@/lib/api/rooms';
import type { PublicRoom } from '@/lib/api/types';
import { isPeriodConflicted, isPeriodDateRangeComplete, periodDateRange, toPeriodBusyIntervals, type PeriodSlotSelection } from '@/lib/periodBooking';
import { logger } from '@/lib/logger';

interface AvailabilityResult {
  key: string;
  availableRoomIds: ReadonlySet<number> | null;
}

/**
 * Salles libres sur des dates, pour les réservations ponctuelles (premier arrivé, premier servi).
 * Sans dates (`null`), rien n'est vérifié et toutes les salles restent proposées.
 */
export function useRoomSlotAvailability(rooms: PublicRoom[], slot: PeriodSlotSelection | null) {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState<AvailabilityResult | null>(null);

  const range = slot && isPeriodDateRangeComplete(slot)
    ? periodDateRange(slot.startDay, slot.endDay)
    : null;
  const key = range && slot && rooms.length > 0
    ? `${range.start}|${range.end}|${slot.period ?? 'any'}|${rooms.map((room) => room.id).join(',')}|${version}`
    : null;

  useEffect(() => {
    if (!key || !range || !slot || !isPeriodDateRangeComplete(slot)) return;

    let active = true;

    Promise.all(rooms.map((room) => getRoomAvailability(room.id, range.start, range.end)))
      .then((responses) => {
        if (!active) return;
        const free = rooms.filter((_, index) =>
          !isPeriodConflicted(
            slot.startDay,
            slot.endDay,
            slot.period,
            toPeriodBusyIntervals(responses[index].occupiedSlots),
          ),
        );
        setResult({ key, availableRoomIds: new Set(free.map((room) => room.id)) });
      })
      .catch((err: unknown) => {
        logger.error('Vérification des disponibilités impossible', err);
        if (active) setResult({ key, availableRoomIds: null });
      });

    return () => {
      active = false;
    };
  }, [key, rooms, range, slot]);

  const refresh = useCallback(() => setVersion((current) => current + 1), []);
  const isCurrent = key !== null && result?.key === key;

  return {
    availableRoomIds: isCurrent ? result.availableRoomIds : null,
    loading: key !== null && !isCurrent,
    failed: isCurrent && result.availableRoomIds === null,
    refresh,
  };
}
