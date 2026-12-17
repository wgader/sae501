<?php

declare(strict_types=1);

namespace App\MessageHandler;

use App\Message\SendCampaignLaunchedEmailMessage;
use App\Service\CampaignLaunchedNotifier;
use Symfony\Component\Messenger\Attribute\AsMessageHandler;

#[AsMessageHandler]
final class SendCampaignLaunchedEmailMessageHandler
{
    public function __construct(private readonly CampaignLaunchedNotifier $notifier)
    {
    }

    public function __invoke(SendCampaignLaunchedEmailMessage $message): void
    {
        $this->notifier->sendEmail($message->campaignId, $message->userId);
    }
}
