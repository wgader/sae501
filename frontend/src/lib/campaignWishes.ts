import type { CampaignWishInput, PublicRoom } from '@/lib/api';
import { BOOKING_PERIODS, type BookingPeriod } from '@/lib/periodBooking';

export const WISH_DAYS = [
  { value: 1, label: 'Lundi' },
  { value: 2, label: 'Mardi' },
  { value: 3, label: 'Mercredi' },
  { value: 4, label: 'Jeudi' },
  { value: 5, label: 'Vendredi' },
  { value: 6, label: 'Samedi' },
  { value: 7, label: 'Dimanche' },
] as const;

export const WISH_AUDIENCES = [
  { value: 'youth', label: 'Jeunes (moins de 18 ans)' },
  { value: 'adults', label: 'Adultes' },
  { value: 'seniors', label: 'Seniors' },
  { value: 'all', label: 'Tous publics' },
  { value: 'disability', label: 'Public en situation de handicap' },
] as const;

export const WISH_PERIODS = BOOKING_PERIODS;
export const MAX_WISHES = 20;

/** Ligne du formulaire : les champs restent des chaînes tant que l'association saisit. */
export type WishDraft = {
  key: string;
  salleId: string;
  startDate: string;
  dayOfWeek: string;
  periode: string;
  activity: string;
  audience: string;
  expectedAttendance: string;
};

export type WishField = Exclude<keyof WishDraft, 'key'>;
export type WishErrors = Partial<Record<WishField, string>>;

let sequence = 0;
export function emptyWish(): WishDraft {
  sequence += 1;
  return {
    key: `wish-${sequence}`,
    salleId: '',
    startDate: '',
    dayOfWeek: '',
    periode: '',
    activity: '',
    audience: 'all',
    expectedAttendance: '',
  };
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;

function isBookingPeriod(value: string): value is BookingPeriod {
  return BOOKING_PERIODS.some((period) => period.value === value);
}

/** Mêmes règles que le serveur : l'association voit l'erreur avant d'envoyer. */
export function validateWish(
  wish: WishDraft,
  rooms: PublicRoom[],
  periodStart?: string | null,
  periodEnd?: string | null,
  today?: string,
): WishErrors {
  const errors: WishErrors = {};
  const room = rooms.find((candidate) => String(candidate.id) === wish.salleId);
  if (!room) errors.salleId = 'Choisissez une salle.';
  const parsedDate = DATE.test(wish.startDate) ? new Date(`${wish.startDate}T00:00:00.000Z`) : null;
  const dateIsValid = parsedDate !== null
    && !Number.isNaN(parsedDate.getTime())
    && parsedDate.toISOString().slice(0, 10) === wish.startDate;
  if (!wish.startDate) errors.startDate = 'Choisissez la date de début.';
  else if (!dateIsValid) errors.startDate = 'La date de début est invalide.';
  else if (
    (periodStart && wish.startDate < periodStart)
    || (periodEnd && wish.startDate > periodEnd)
    || (today && wish.startDate < today)
  ) {
    errors.startDate = 'La date doit être dans la période de la campagne.';
  }
  const day = Number(wish.dayOfWeek);
  if (!Number.isInteger(day) || day < 1 || day > 7) errors.dayOfWeek = 'Choisissez un jour.';
  else if (dateIsValid && parsedDate?.getUTCDay() !== day % 7) {
    errors.dayOfWeek = 'Le jour doit correspondre à la date choisie.';
  }
  if (!isBookingPeriod(wish.periode)) errors.periode = 'Choisissez une période.';
  if (!wish.activity.trim()) errors.activity = 'Décrivez l’activité.';
  else if (wish.activity.trim().length > 120) errors.activity = '120 caractères au plus.';
  if (!WISH_AUDIENCES.some(({ value }) => value === wish.audience)) errors.audience = 'Choisissez le public concerné.';
  if (wish.expectedAttendance !== '') {
    const attendance = Number(wish.expectedAttendance);
    if (!Number.isInteger(attendance) || attendance < 1) errors.expectedAttendance = 'Au moins une personne.';
    else if (room?.capaciteMax != null && attendance > room.capaciteMax) errors.expectedAttendance = `Capacité de la salle : ${room.capaciteMax} personnes.`;
  }
  return errors;
}

/** Deux vœux du même dossier sur la même salle et le même jour pour des périodes incompatibles. */
export function overlappingWishes(wishes: WishDraft[]): Set<string> {
  const keys = new Set<string>();
  wishes.forEach((wish, index) => {
    wishes.slice(index + 1).forEach((other) => {
      if (
        wish.salleId && wish.salleId === other.salleId && wish.dayOfWeek && wish.dayOfWeek === other.dayOfWeek &&
        isBookingPeriod(wish.periode) && isBookingPeriod(other.periode) &&
        (wish.periode === 'full_day' || other.periode === 'full_day' || wish.periode === other.periode)
      ) {
        keys.add(wish.key);
        keys.add(other.key);
      }
    });
  });
  return keys;
}

export function toWishInput(wish: WishDraft): CampaignWishInput {
  const periode = BOOKING_PERIODS.find(({ value }) => value === wish.periode)?.value;
  if (!periode) throw new Error('Choisissez une période.');

  return {
    salleId: Number(wish.salleId),
    startDate: wish.startDate,
    dayOfWeek: Number(wish.dayOfWeek),
    periode,
    frequency: 'weekly',
    activity: wish.activity.trim(),
    audience: 'all',
    expectedAttendance: wish.expectedAttendance === '' ? null : Number(wish.expectedAttendance),
  };
}

export const labelOf = <T extends { value: string | number; label: string }>(options: readonly T[], value: string | number) =>
  options.find((option) => String(option.value) === String(value))?.label ?? '';
