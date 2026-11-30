<?php

declare(strict_types=1);

namespace App\Tests\Command;

use App\Entity\Salle;
use App\Service\AddressGeocoder;
use Doctrine\ORM\EntityManagerInterface;
use Doctrine\ORM\Tools\SchemaTool;
use Psr\Log\NullLogger;
use Symfony\Bundle\FrameworkBundle\Console\Application;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Tester\CommandTester;
use Symfony\Component\HttpClient\MockHttpClient;
use Symfony\Component\HttpClient\Response\JsonMockResponse;
use Symfony\Component\HttpClient\Response\MockResponse;

/**
 * Placement sur la carte des salles sans coordonnées (app:rooms:geocode), sans appel réseau.
 */
final class GeocodeRoomsCommandTest extends KernelTestCase
{
    public function testOnlyRoomsWithoutCoordinatesAreGeocoded(): void
    {
        $kernel = self::bootKernel();
        $requests = 0;
        // Le service d’adresses répond pour la mairie et ne trouve pas l’adresse inconnue.
        $http = new MockHttpClient(static function (string $method, string $url) use (&$requests): MockResponse {
            ++$requests;

            return str_contains(urldecode($url), 'Place de Leun')
                ? new JsonMockResponse(['features' => [['geometry' => ['coordinates' => [1.3301, 45.7743]]]]])
                : new JsonMockResponse(['features' => []]);
        });
        static::getContainer()->set(AddressGeocoder::class, new AddressGeocoder($http, new NullLogger()));

        $em = static::getContainer()->get(EntityManagerInterface::class);
        $schemaTool = new SchemaTool($em);
        $metadata = $em->getMetadataFactory()->getAllMetadata();
        $schemaTool->dropSchema($metadata);
        $schemaTool->createSchema($metadata);

        $townHall = $this->room('Salle du conseil', 'Place de Leun, 87220 Feytiat');
        $unknown = $this->room('Salle fantôme', 'Adresse qui n’existe pas');
        $placed = $this->room('Gymnase', '1 rue du stade, 87220 Feytiat')->setLatitude(45.77)->setLongitude(1.33);
        foreach ([$townHall, $unknown, $placed] as $room) {
            $em->persist($room);
        }
        $em->flush();

        $tester = new CommandTester((new Application($kernel))->find('app:rooms:geocode'));
        self::assertSame(Command::SUCCESS, $tester->execute([]));

        $em->clear();
        $repository = $em->getRepository(Salle::class);
        self::assertSame(45.7743, $repository->find($townHall->getId())?->getLatitude());
        self::assertSame(1.3301, $repository->find($townHall->getId())?->getLongitude());
        self::assertNull($repository->find($unknown->getId())?->getLatitude());
        // La salle déjà placée n’est pas regéocodée : deux appels seulement.
        self::assertSame(2, $requests);
        self::assertStringContainsString('1 salle(s) placée(s) sur la carte sur 2', $tester->getDisplay());
    }

    private function room(string $name, string $address): Salle
    {
        return (new Salle())
            ->setNom($name)
            ->setAdresse($address)
            ->setCapaciteMax(50)
            ->setAccesPmr(true)
            ->setEquipementsInclus([])
            ->setCreatedAt(new \DateTimeImmutable())
            ->setUpdatedAt(new \DateTimeImmutable())
            ->setIsActive(true);
    }
}
