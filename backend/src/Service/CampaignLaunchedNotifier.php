<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\Campaign;
use App\Entity\User;
use App\Message\SendCampaignLaunchedEmailMessage;
use App\Repository\AssociationRepository;
use App\Repository\CampaignRepository;
use App\Repository\UserRepository;
use Doctrine\ORM\EntityManagerInterface;
use Psr\Log\LoggerInterface;
use Symfony\Bridge\Twig\Mime\TemplatedEmail;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\Mailer\MailerInterface;
use Symfony\Component\Messenger\Exception\ExceptionInterface;
use Symfony\Component\Messenger\MessageBusInterface;
use Symfony\Component\Mime\Address;

final class CampaignLaunchedNotifier
{
    public const NOTIFICATION_TYPE = 'CAMPAIGN_LAUNCHED';

    public function __construct(
        private readonly AssociationRepository $associationRepository,
        private readonly CampaignRepository $campaignRepository,
        private readonly UserRepository $userRepository,
        private readonly EntityManagerInterface $entityManager,
        private readonly NotificationService $notificationService,
        private readonly MessageBusInterface $messageBus,
        private readonly MailerInterface $mailer,
        private readonly LoggerInterface $logger,
        #[Autowire(env: 'MAILER_FROM')] private readonly string $mailerFrom,
        #[Autowire(env: 'FRONTEND_URL')] private readonly string $frontendUrl,
    ) {
    }

    public function notify(Campaign $campaign): void
    {
        if (!in_array('salle', $campaign->getResourceTypes(), true)) {
            return;
        }

        $users = [];
        foreach ($this->associationRepository->findBy([
            'statut' => 'VALIDATED',
            'moduleSalleActif' => true,
        ]) as $association) {
            foreach ($association->getUsers() as $user) {
                if (!$this->isActiveAssociationUser($user)) {
                    continue;
                }

                $users[] = $user;
                $this->notificationService->createForUser(
                    $user,
                    'Nouvelle campagne de vœux ouverte',
                    \sprintf('La campagne « %s » est ouverte. Vous pouvez dès maintenant déposer vos vœux.', $campaign->getSeasonLabel()),
                    self::NOTIFICATION_TYPE,
                    $campaign->getId(),
                );
            }
        }

        $this->entityManager->flush();

        foreach ($users as $user) {
            if (null === $user->getEmail() || '' === trim($user->getEmail())) {
                continue;
            }

            try {
                $this->messageBus->dispatch(new SendCampaignLaunchedEmailMessage(
                    (int) $campaign->getId(),
                    (int) $user->getId(),
                ));
            } catch (ExceptionInterface $exception) {
                $this->logger->error('Mise en file de l’e-mail de lancement de campagne impossible.', [
                    'campaign' => $campaign->getId(),
                    'user' => $user->getId(),
                    'exception' => $exception->getMessage(),
                ]);
            }
        }
    }

    public function sendEmail(int $campaignId, int $userId): void
    {
        $campaign = $this->campaignRepository->find($campaignId);
        $user = $this->userRepository->find($userId);
        if (!$campaign instanceof Campaign || !$user instanceof User || !$this->isActiveAssociationUser($user)) {
            return;
        }

        $association = $user->getAssociation();
        $emailAddress = $user->getEmail();
        if (null === $association || null === $emailAddress || '' === trim($emailAddress)) {
            return;
        }

        $this->mailer->send(
            (new TemplatedEmail())
                ->from(new Address($this->mailerFrom, 'Mairie de Feytiat'))
                ->to($emailAddress)
                ->subject('Une nouvelle campagne de vœux est ouverte — Mairie de Feytiat')
                ->htmlTemplate('emails/campaign_launched.html.twig')
                ->context([
                    'prenom' => $user->getPrenom(),
                    'association' => $association,
                    'campaign' => $campaign,
                    'campaignUrl' => rtrim($this->frontendUrl, '/').'/campagne',
                ]),
        );
    }

    private function isActiveAssociationUser(User $user): bool
    {
        return 'association' === $user->getTypeCompte()
            && $user->isVerified()
            && null === $user->getDeletedAt()
            && null === $user->getInactivatedAt();
    }
}
