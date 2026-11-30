<?php

declare(strict_types=1);

namespace App\Command;

use App\Entity\Salle;
use App\Service\AddressGeocoder;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Output\OutputInterface;

/**
 * Place sur la carte les salles qui n’ont pas encore de coordonnées (salles créées avant la
 * carte, ou adresse introuvable au moment de l’enregistrement). Sans effet sur les autres :
 * le déploiement peut la lancer à chaque fois.
 */
#[AsCommand(
    name: 'app:rooms:geocode',
    description: 'Géocode l’adresse des salles qui n’ont pas encore de coordonnées.',
)]
final class GeocodeRoomsCommand extends Command
{
    public function __construct(
        private readonly EntityManagerInterface $entityManager,
        private readonly AddressGeocoder $geocoder,
    ) {
        parent::__construct();
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        /** @var list<Salle> $rooms */
        $rooms = $this->entityManager->getRepository(Salle::class)->createQueryBuilder('s')
            ->andWhere('s.latitude IS NULL OR s.longitude IS NULL')
            ->andWhere('s.adresse IS NOT NULL')
            ->getQuery()
            ->getResult();

        $located = 0;
        foreach ($rooms as $room) {
            $coordinates = $this->geocoder->geocode((string) $room->getAdresse());
            if (null === $coordinates) {
                $output->writeln(sprintf('Adresse introuvable pour la salle n°%d.', $room->getId()));
                continue;
            }
            $room->setLatitude($coordinates['latitude'])->setLongitude($coordinates['longitude']);
            ++$located;
        }
        $this->entityManager->flush();

        $output->writeln(sprintf('%d salle(s) placée(s) sur la carte sur %d sans coordonnées.', $located, count($rooms)));

        return Command::SUCCESS;
    }
}
