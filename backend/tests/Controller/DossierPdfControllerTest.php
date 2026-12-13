<?php

declare(strict_types=1);

namespace App\Tests\Controller;

use App\Entity\Association;
use App\Entity\DemandeSubvention;
use App\Entity\ExternalEvent;
use App\Entity\ReservationSalle;
use App\Entity\Salle;

final class DossierPdfControllerTest extends ControllerRouteTestCase
{
    public function testDossierPdfAccessAndDownloads(): void
    {
        $this->assertRequiresAuthentication('GET', '/api/grants/1/pdf');
        $this->assertRequiresAuthentication('GET', '/api/rooms/reservations/1/pdf');
        $this->assertRequiresAuthentication('GET', '/api/events/1/pdf');

        $owner = $this->signInAssociationMember(['subventions', 'salles', 'evenements']);
        $association = $owner->getAssociation();
        self::assertInstanceOf(Association::class, $association);
        $grant = $this->createGrant($association, 'En attente');
        $draft = $this->createGrant($association, 'Brouillon');
        $reservation = $this->createRoomReservation($association);
        $event = $this->createEvent($association);

        $this->client->request('GET', '/api/grants/'.$grant->getId().'/pdf');
        $this->assertPdfResponse('dossier-subvention-'.$grant->getId().'.pdf');
        self::assertStringNotContainsString('FR1420041010050500013M02606', (string) $this->client->getResponse()->getContent());

        $this->client->request('GET', '/api/rooms/reservations/'.$reservation->getId().'/pdf');
        $this->assertPdfResponse('reservation-salle-'.$reservation->getId().'.pdf');

        $this->client->request('GET', '/api/events/'.$event->getId().'/pdf');
        $this->assertPdfResponse('declaration-evenement-'.$event->getId().'.pdf');

        $this->client->request('GET', '/api/grants/'.$draft->getId().'/pdf');
        $this->assertResponseStatusCodeSame(404);

        $this->signInAssociationMember(['subventions', 'salles', 'evenements'], 'autre@example.test');
        $this->client->request('GET', '/api/grants/'.$grant->getId().'/pdf');
        $this->assertResponseStatusCodeSame(404);
        $this->client->request('GET', '/api/rooms/reservations/'.$reservation->getId().'/pdf');
        $this->assertResponseStatusCodeSame(404);
        $this->client->request('GET', '/api/events/'.$event->getId().'/pdf');
        $this->assertResponseStatusCodeSame(404);

        $this->signInAgent(['ROLE_GESTION_SALLE'], 'room-agent@example.test');
        $this->client->request('GET', '/api/grants/'.$grant->getId().'/pdf');
        $this->assertResponseStatusCodeSame(403);
        $this->client->request('GET', '/api/rooms/reservations/'.$reservation->getId().'/pdf');
        $this->assertPdfResponse('reservation-salle-'.$reservation->getId().'.pdf');
        $this->client->request('GET', '/api/events/'.$event->getId().'/pdf');
        $this->assertResponseStatusCodeSame(403);

        $this->signInAgent(['ROLE_GESTION_SUBVENTION'], 'grant-agent@example.test');
        $this->client->request('GET', '/api/grants/'.$grant->getId().'/pdf');
        $this->assertPdfResponse('dossier-subvention-'.$grant->getId().'.pdf');
        $this->client->request('GET', '/api/rooms/reservations/'.$reservation->getId().'/pdf');
        $this->assertResponseStatusCodeSame(403);

        $this->signInAgent(['ROLE_GESTION_EVENT'], 'event-agent@example.test');
        $this->client->request('GET', '/api/events/'.$event->getId().'/pdf');
        $this->assertPdfResponse('declaration-evenement-'.$event->getId().'.pdf');
        $this->client->request('GET', '/api/grants/'.$grant->getId().'/pdf');
        $this->assertResponseStatusCodeSame(403);
    }

    private function assertPdfResponse(string $filename): void
    {
        $this->assertResponseIsSuccessful();
        $this->assertResponseHeaderSame('Content-Type', 'application/pdf');
        $this->assertResponseHeaderSame('X-Content-Type-Options', 'nosniff');
        self::assertStringStartsWith('attachment;', (string) $this->client->getResponse()->headers->get('Content-Disposition'));
        self::assertStringContainsString($filename, (string) $this->client->getResponse()->headers->get('Content-Disposition'));
        self::assertStringContainsString('private', (string) $this->client->getResponse()->headers->get('Cache-Control'));
        self::assertStringContainsString('no-store', (string) $this->client->getResponse()->headers->get('Cache-Control'));
        self::assertStringStartsWith('%PDF-', (string) $this->client->getResponse()->getContent());
    }

    private function createGrant(Association $association, string $status): DemandeSubvention
    {
        $grant = (new DemandeSubvention())
            ->setAssociation($association)
            ->setIntituleProjet('Projet PDF')
            ->setTypeSubvention('Projet')
            ->setMontantDemande('500.00')
            ->setBic('CMCIFRPP')
            ->setIban('FR1420041010050500013M02606')
            ->setStatut($status);
        $this->em->persist($grant);
        $this->em->flush();

        return $grant;
    }

    private function createRoomReservation(Association $association): ReservationSalle
    {
        $room = (new Salle())
            ->setNom('Salle des fêtes')
            ->setAdresse('1 place de la mairie')
            ->setCapaciteMax(100)
            ->setAccesPmr(true)
            ->setEquipementsInclus([])
            ->setCreatedAt(new \DateTimeImmutable())
            ->setUpdatedAt(new \DateTimeImmutable())
            ->setIsActive(true);
        $reservation = (new ReservationSalle())
            ->setAssociation($association)
            ->setSalle($room)
            ->setMotifEvenement('Réunion de l’association')
            ->setDateDebut(new \DateTimeImmutable('2026-06-10 09:00:00'))
            ->setDateFin(new \DateTimeImmutable('2026-06-10 12:00:00'));
        $this->em->persist($room);
        $this->em->persist($reservation);
        $this->em->flush();

        return $reservation;
    }

    private function createEvent(Association $association): ExternalEvent
    {
        $event = (new ExternalEvent())
            ->setAssoId((int) $association->getId())
            ->setTitle('Fête du parc')
            ->setLocation('Parc municipal')
            ->setEventType('festif')
            ->setStartDate(new \DateTime('2026-06-10 09:00:00'))
            ->setEndTime(new \DateTime('2026-06-10 18:00:00'))
            ->setStatus('PENDING')
            ->setCreatedAt(new \DateTimeImmutable());
        $this->em->persist($event);
        $this->em->flush();

        return $event;
    }
}
