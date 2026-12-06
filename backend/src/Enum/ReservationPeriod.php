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

    public static function overlaps(?string $first, ?string $second): bool
    {
        if (null === $first || null === $second) {
            return true;
        }

        return self::FULL_DAY === $first || self::FULL_DAY === $second || $first === $second;
    }
}
