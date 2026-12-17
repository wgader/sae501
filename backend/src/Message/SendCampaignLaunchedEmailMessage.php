<?php

declare(strict_types=1);

namespace App\Message;

final readonly class SendCampaignLaunchedEmailMessage
{
    public function __construct(
        public int $campaignId,
        public int $userId,
    ) {
    }
}
