<?php

declare(strict_types=1);

namespace App\Enum;

final class ReservationPeriod
{
    public const MORNING = 'morning';
    public const AFTERNOON = 'afternoon';
    public const EVENING = 'evening';
    public const FULL_DAY = 'full_day';

    public const VALUES = [
        self::MORNING,
        self::AFTERNOON,
        self::EVENING,
        self::FULL_DAY,
    ];

    public static function isValid(?string $period): bool
    {
        return null !== $period && in_array($period, self::VALUES, true);
    }

    public static function label(?string $period): ?string
    {
        return match ($period) {
            self::MORNING => 'Matin',
            self::AFTERNOON => 'Après-midi',
            self::EVENING => 'Soirée',
            self::FULL_DAY => 'Toute la journée',
            default => null,
        };
    }

    /**
     * Heures de début et de fin d’une période, bornées par l’ouverture et la fermeture des salles.
     *
     * @return array{int, int}
     */
    public static function hours(string $period, int $openingHour, int $closingHour): array
    {
        [$start, $end] = match ($period) {
            self::MORNING => [$openingHour, 12],
            self::AFTERNOON => [12, 18],
            self::EVENING => [18, $closingHour],
            default => [$openingHour, $closingHour],
        };
        $start = max($openingHour, min($start, $closingHour - 1));

        return [$start, max($start + 1, min($end, $closingHour))];
    }

    public static function overlaps(?string $first, ?string $second): bool
    {
        if (null === $first || null === $second) {
            return true;
        }

        return self::FULL_DAY === $first || self::FULL_DAY === $second || $first === $second;
    }
}
