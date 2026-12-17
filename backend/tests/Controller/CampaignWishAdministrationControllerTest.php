<?php

declare(strict_types=1);

namespace App\Tests\Controller;

use App\Entity\Association;
use App\Entity\Campaign;
use App\Entity\CampaignWish;
use App\Entity\CampaignWishSubmission;
use App\Entity\ReservationSalle;
use App\Entity\Salle;
use App\Service\CampaignRequestService;

/**
 * Arbitrage des vœux : dix associations sur le même créneau forment un seul groupe disputé.
 */
final class CampaignWishAdministrationControllerTest extends ControllerRouteTestCase
{
    public function testTenAssociationsOnTheSameSlotFormOneDisputedGroup(): void
    {
        [$campaign, $gym] = $this->setUpCampaign();
        for ($i = 1; $i <= 10; ++$i) {
            $this->wish($campaign, $gym, 'Club '.$i, 2, 'morning');
        }
        $this->wish($campaign, $gym, 'Club seul', 3, 'afternoon');
        $this->signInAgent(['ROLE_GESTION_SALLE']);

        $this->requestJson('GET', '/api/admin/campaign-wishes/campaigns/'.$campaign->getId());

        $this->assertResponseIsSuccessful();
        $data = $this->responseData();
        self::assertCount(2, $data['groups']);
        self::assertTrue($data['groups'][0]['disputed']);
        self::assertCount(10, $data['groups'][0]['wishes']);
        self::assertSame('Matin', $data['groups'][0]['periodeLabel']);
        self::assertFalse($data['groups'][1]['disputed']);
        self::assertSame('Après-midi', $data['groups'][1]['periodeLabel']);
        self::assertSame(['total' => 11, 'pending' => 11, 'accepted' => 0, 'refused' => 0, 'disputed' => 1], $data['counts']);
    }

    public function testFullDayPeriodGroupsAllConflictingPeriodsTogether(): void
    {
        [$campaign, $gym] = $this->setUpCampaign();
        $this->wish($campaign, $gym, 'Matin', 2, 'morning');
        $this->wish($campaign, $gym, 'Après-midi', 2, 'afternoon');
        $this->wish($campaign, $gym, 'Journée', 2, 'full_day');
        $this->signInAgent(['ROLE_GESTION_SALLE']);

        $this->requestJson('GET', '/api/admin/campaign-wishes/campaigns/'.$campaign->getId());

        $this->assertResponseIsSuccessful();
        $groups = $this->responseData()['groups'];
        self::assertCount(1, $groups);
        self::assertTrue($groups[0]['disputed']);
        self::assertCount(3, $groups[0]['wishes']);
        self::assertSame('Matin / Après-midi / Toute la journée', $groups[0]['periodeLabel']);
    }

    public function testAttributingASlotCanRefuseTheCompetitorsInOneGo(): void
    {
        [$campaign, $gym] = $this->setUpCampaign();
        $winner = $this->wish($campaign, $gym, 'Basket', 2, 'morning');
        $other = $this->wish($campaign, $gym, 'Judo', 2, 'morning');
        $elsewhere = $this->wish($campaign, $gym, 'Yoga', 2, 'afternoon');
        $this->signInAgent(['ROLE_GESTION_SALLE']);

        $this->requestJson('POST', '/api/admin/campaign-wishes/'.$winner->getId().'/accept', ['refuseOthers' => true]);

        $this->assertResponseIsSuccessful();
        $this->em->clear();
        self::assertSame(CampaignWish::STATUS_ACCEPTED, $this->em->find(CampaignWish::class, $winner->getId())?->getStatus());
        $refused = $this->em->find(CampaignWish::class, $other->getId());
        self::assertSame(CampaignWish::STATUS_REFUSED, $refused?->getStatus());
        self::assertNotEmpty($refused?->getDecisionComment());
        // Après-midi ne chevauche pas Matin : ce vœu reste à arbitrer.
        self::assertSame(CampaignWish::STATUS_PENDING, $this->em->find(CampaignWish::class, $elsewhere->getId())?->getStatus());
    }

    public function testASlotCannotBeGivenTwiceAndARefusalNeedsAReason(): void
    {
        [$campaign, $gym] = $this->setUpCampaign();
        $first = $this->wish($campaign, $gym, 'Basket', 2, 'morning');
        $second = $this->wish($campaign, $gym, 'Judo', 2, 'morning');
        $this->signInAgent(['ROLE_GESTION_SALLE']);

        $this->requestJson('POST', '/api/admin/campaign-wishes/'.$first->getId().'/accept');
        $this->assertResponseIsSuccessful();
        $this->requestJson('POST', '/api/admin/campaign-wishes/'.$second->getId().'/accept');
        $this->assertResponseStatusCodeSame(409);

        $this->requestJson('POST', '/api/admin/campaign-wishes/'.$second->getId().'/refuse', ['comment' => '']);
        $this->assertResponseStatusCodeSame(422);
        $this->requestJson('POST', '/api/admin/campaign-wishes/'.$second->getId().'/refuse', ['comment' => 'Salle déjà occupée']);
        $this->assertResponseIsSuccessful();

        $this->requestJson('POST', '/api/admin/campaign-wishes/'.$first->getId().'/reset');
        $this->assertResponseIsSuccessful();
        $this->em->clear();
        self::assertSame(CampaignWish::STATUS_PENDING, $this->em->find(CampaignWish::class, $first->getId())?->getStatus());
    }

    public function testAnAttributedWishFillsThePlanningUntilItIsReset(): void
    {
        [$campaign, $gym] = $this->setUpCampaign();
        $wish = $this->wish($campaign, $gym, 'Chorale', 3, 'evening');
        $this->signInAgent(['ROLE_GESTION_SALLE']);

        $this->requestJson('POST', '/api/admin/campaign-wishes/'.$wish->getId().'/accept');

        $this->assertResponseIsSuccessful();
        $data = $this->responseData();
        $this->em->clear();
        $planned = $this->em->getRepository(ReservationSalle::class)->findBy(['campaignWish' => $wish->getId()], ['dateDebut' => 'ASC']);
        // Une occurrence par semaine, du 1er septembre au 31 décembre 2027.
        self::assertCount(18, $planned);
        self::assertSame(18, $data['reservations']);
        self::assertSame([], $data['skipped']);
        self::assertSame('2027-09-01 18:00', $planned[0]->getDateDebut()?->format('Y-m-d H:i'));
        self::assertSame('2027-09-08', $planned[1]->getDateDebut()?->format('Y-m-d'));
        // Campagne en cours : le créneau attend la validation de la campagne.
        self::assertSame(CampaignRequestService::STATUS_PENDING, $planned[0]->getStatut());
        self::assertSame('Chorale', $planned[0]->getAssociation()?->getNom());
        self::assertSame($campaign->getId(), $planned[0]->getCampaign()?->getId());

        $this->requestJson('POST', '/api/admin/campaign-wishes/'.$wish->getId().'/reset');

        $this->assertResponseIsSuccessful();
        $this->em->clear();
        foreach ($this->em->getRepository(ReservationSalle::class)->findBy(['campaignWish' => $wish->getId()]) as $reservation) {
            self::assertSame('Annulée', $reservation->getStatut());
        }
    }

    public function testACancelledAttributionFreesTheSlotForAnotherWish(): void
    {
        [$campaign, $gym] = $this->setUpCampaign();
        $first = $this->wish($campaign, $gym, 'Chorale', 3, 'evening');
        $second = $this->wish($campaign, $gym, 'Théâtre', 3, 'evening');
        $this->signInAgent(['ROLE_GESTION_SALLE']);

        $this->requestJson('POST', '/api/admin/campaign-wishes/'.$first->getId().'/accept');
        $this->assertResponseIsSuccessful();
        // L’annulation libère le créneau ; une fois réattribué, le premier vœu ne peut plus l’obtenir.
        $this->requestJson('POST', '/api/admin/campaign-wishes/'.$first->getId().'/reset');
        $this->requestJson('POST', '/api/admin/campaign-wishes/'.$second->getId().'/accept');
        $this->assertResponseIsSuccessful();
        $this->requestJson('POST', '/api/admin/campaign-wishes/'.$first->getId().'/accept');
        $this->assertResponseStatusCodeSame(409);
    }

    public function testClosingTheCampaignConfirmsOnlyUncontestedSlots(): void
    {
        [$campaign, $gym] = $this->setUpCampaign();
        $wish = $this->wish($campaign, $gym, 'Chorale', 3, 'evening');
        $this->signInAgent(['ROLE_GESTION_SALLE']);
        $this->requestJson('POST', '/api/admin/campaign-wishes/'.$wish->getId().'/accept');
        $this->assertResponseIsSuccessful();

        // Une autre association demande la même salle le premier mercredi : ce créneau reste à départager.
        $this->em->clear();
        $first = $this->em->getRepository(ReservationSalle::class)->findOneBy(['campaignWish' => $wish->getId()], ['dateDebut' => 'ASC']);
        self::assertNotNull($first);
        $theatre = (new Association())->setNom('Théâtre')->setStatut('VALIDATED')->setModuleSalleActif(true);
        $this->em->persist($theatre);
        $rival = (new ReservationSalle())
            ->setAssociation($theatre)
            ->setSalle($first->getSalle())
            ->setCampaign($first->getCampaign())
            ->setMotifEvenement('Répétition')
            ->setDateDebut($first->getDateDebut())
            ->setDateFin($first->getDateFin())
            ->setStatut(CampaignRequestService::STATUS_PENDING)
            ->setCreatedAt(new \DateTimeImmutable());
        $this->em->persist($rival);
        $this->em->flush();

        $this->requestJson('POST', '/api/admin/campaigns/'.$campaign->getId().'/close');
        $this->assertResponseIsSuccessful();

        $this->em->clear();
        $planned = $this->em->getRepository(ReservationSalle::class)->findBy(['campaignWish' => $wish->getId()], ['dateDebut' => 'ASC']);
        self::assertSame(CampaignRequestService::STATUS_PENDING, $planned[0]->getStatut());
        self::assertSame(CampaignRequestService::STATUS_ACCEPTED, $planned[1]->getStatut());
        self::assertSame(CampaignRequestService::STATUS_PENDING, $this->em->find(ReservationSalle::class, $rival->getId())?->getStatut());
    }

    public function testOnlyRoomAgentsCanArbitrate(): void
    {
        [$campaign] = $this->setUpCampaign();
        $this->signInAgent(['ROLE_GESTION_MATERIEL']);
        $this->requestJson('GET', '/api/admin/campaign-wishes/campaigns/'.$campaign->getId());
        $this->assertResponseStatusCodeSame(403);
    }

    /**
     * @return array{Campaign, Salle}
     */
    private function setUpCampaign(): array
    {
        $campaign = (new Campaign())
            ->setSeasonLabel('Saison 2027-2028')
            ->setOpeningAt(new \DateTimeImmutable('-1 day'))
            ->setClosingAt(new \DateTimeImmutable('+5 days'))
            ->setResourceTypes(['salle'])
            ->setStatus(Campaign::STATUS_ACTIVE);
        $gym = (new Salle())
            ->setNom('Gymnase')
            ->setAdresse('Place de la Mairie, Feytiat')
            ->setCapaciteMax(80)
            ->setAccesPmr(true)
            ->setEquipementsInclus([])
            ->setIsActive(true)
            ->setCreatedAt(new \DateTimeImmutable())
            ->setUpdatedAt(new \DateTimeImmutable());
        $this->em->persist($campaign);
        $this->em->persist($gym);
        $this->em->flush();

        return [$campaign, $gym];
    }

    private function wish(Campaign $campaign, Salle $salle, string $club, int $day, string $period): CampaignWish
    {
        $association = (new Association())->setNom($club)->setStatut('VALIDATED')->setModuleSalleActif(true);
        $this->em->persist($association);
        $wish = new CampaignWish($salle, $day, new \DateTimeImmutable('2027-09-01'), $period, 'weekly', 'Entraînement', 'youth', 20);
        $submission = (new CampaignWishSubmission($campaign, $association, null))->addWish($wish);
        $this->em->persist($submission);
        $this->em->flush();

        return $wish;
    }

    /**
     * @return array<string, mixed>
     */
    private function responseData(): array
    {
        $data = json_decode((string) $this->client->getResponse()->getContent(), true);
        self::assertIsArray($data);

        return $data;
    }
}
