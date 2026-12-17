<?php

declare(strict_types=1);

namespace App\MessageHandler;

use App\Message\SendModifiedRoomReservationEmailMessage;
use App\Service\RoomReservationDecisionNotifier;
use Symfony\Component\Messenger\Attribute\AsMessageHandler;

#[AsMessageHandler]
final class SendModifiedRoomReservationEmailMessageHandler
{
    public function __construct(private readonly RoomReservationDecisionNotifier $notifier)
    {
    }

    public function __invoke(SendModifiedRoomReservationEmailMessage $message): void
    {
        $this->notifier->sendModifiedEmail(
            $message->reservationId,
            $message->previousRoom,
            $message->previousSlot,
        );
    }
}
