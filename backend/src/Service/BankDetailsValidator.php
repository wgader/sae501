<?php

declare(strict_types=1);

namespace App\Service;

final class BankDetailsValidator
{
    public function normalize(string $value): string
    {
        return strtoupper((string) preg_replace('/\s+/', '', $value));
    }

    public function isValidBic(string $bic): bool
    {
        return 1 === preg_match('/^[A-Z]{6}[A-Z0-9]{2}(?:[A-Z0-9]{3})?$/', $bic);
    }

    public function isValidIban(string $iban): bool
    {
        if (!preg_match('/^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$/', $iban) || strlen($iban) < 15 || strlen($iban) > 34) {
            return false;
        }

        $rearranged = substr($iban, 4).substr($iban, 0, 4);
        $numeric = preg_replace_callback('/[A-Z]/', static fn (array $matches): string => (string) (ord($matches[0]) - 55), $rearranged);
        if (!is_string($numeric)) {
            return false;
        }

        $remainder = 0;
        foreach (str_split($numeric) as $digit) {
            $remainder = (($remainder * 10) + (int) $digit) % 97;
        }

        return 1 === $remainder;
    }
}
