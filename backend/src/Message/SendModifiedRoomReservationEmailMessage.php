<?php

declare(strict_types=1);

namespace App\Message;

final readonly class SendModifiedRoomReservationEmailMessage
{
    public function __construct(
        public int $reservationId,
        public string $previousRoom,
        public string $previousSlot,
    ) {
    }
}
