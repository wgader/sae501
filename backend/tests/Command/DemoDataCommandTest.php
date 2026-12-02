<?php

declare(strict_types=1);

namespace App\Tests\Command;

use App\Command\DemoDataCommand;
use App\Entity\Association;
use App\Entity\DemandeSubvention;
use App\Entity\Materiel;
use App\Entity\ReservationMateriel;
use App\Entity\ReservationSalle;
use App\Entity\Salle;
use App\Entity\User;
use Doctrine\ORM\EntityManagerInterface;
use Doctrine\ORM\Tools\SchemaTool;
use Symfony\Bundle\FrameworkBundle\Console\Application;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Tester\CommandTester;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

/**
 * Données de démonstration (app:demo-data) : ajoutées avec un mot de passe saisi au clavier,
 * retirées par --purge sans toucher aux vraies associations, salles ni matériel.
 */
final class DemoDataCommandTest extends KernelTestCase
{
    private EntityManagerInterface $em;
    private CommandTester $tester;
    /** Mot de passe conforme tiré au hasard : aucune valeur fixe dans le dépôt. */
    private string $password;

    protected function setUp(): void
    {
        $kernel = self::bootKernel();
        $this->em = static::getContainer()->get(EntityManagerInterface::class);
        $schemaTool = new SchemaTool($this->em);
        $metadata = $this->em->getMetadataFactory()->getAllMetadata();
        $schemaTool->dropSchema($metadata);
        $schemaTool->createSchema($metadata);

        $this->tester = new CommandTester((new Application($kernel))->find('app:demo-data'));
        $this->password = 'Qz7'.bin2hex(random_bytes(8));
    }

    public function testLoadsDemoDataThenPurgesOnlyIt(): void
    {
        $real = $this->realAssociationWithResources();

        $this->tester->setInputs([$this->password, $this->password]);
        self::assertSame(Command::SUCCESS, $this->tester->execute([]));
        self::assertStringNotContainsString($this->password, $this->tester->getDisplay());

        self::assertSame(7, $this->em->getRepository(Association::class)->count([]));
        self::assertGreaterThan(0, $this->em->getRepository(DemandeSubvention::class)->count([]));
        self::assertGreaterThan(0, $this->em->getRepository(ReservationMateriel::class)->count([]));
        self::assertGreaterThan(0, $this->em->getRepository(ReservationSalle::class)->count([]));

        $jury = $this->em->getRepository(User::class)->findOneBy(['email' => 'jury.association'.DemoDataCommand::DOMAIN]);
        self::assertInstanceOf(User::class, $jury);
        self::assertTrue(static::getContainer()->get(UserPasswordHasherInterface::class)->isPasswordValid($jury, $this->password));
        $admin = $this->em->getRepository(User::class)->findOneBy(['email' => 'jury.mairie'.DemoDataCommand::DOMAIN]);
        self::assertContains('ROLE_ADMIN', $admin?->getRoles() ?? []);

        // Une seconde fois : refusé tant que la démonstration n’est pas retirée.
        $this->tester->setInputs([$this->password, $this->password]);
        self::assertSame(Command::FAILURE, $this->tester->execute([]));

        self::assertSame(Command::SUCCESS, $this->tester->execute(['--purge' => true]));
        $this->em->clear();

        self::assertSame(1, $this->em->getRepository(Association::class)->count([]));
        self::assertNotNull($this->em->find(Association::class, $real));
        self::assertSame(0, $this->em->getRepository(DemandeSubvention::class)->count([]));
        self::assertSame(0, $this->em->getRepository(ReservationMateriel::class)->count([]));
        self::assertSame(0, $this->em->getRepository(ReservationSalle::class)->count([]));
        self::assertSame(1, $this->em->getRepository(User::class)->count([]));
        self::assertSame(1, $this->em->getRepository(Salle::class)->count([]));
        self::assertSame(1, $this->em->getRepository(Materiel::class)->count([]));
    }

    public function testWeakPasswordIsRefused(): void
    {
        $this->tester->setInputs(['court', 'court']);

        self::assertSame(Command::FAILURE, $this->tester->execute([]));
        self::assertSame(0, $this->em->getRepository(User::class)->count([]));
    }

    public function testNonInteractiveLoadIsRefused(): void
    {
        self::assertSame(Command::FAILURE, $this->tester->execute([], ['interactive' => false]));
        self::assertSame(0, $this->em->getRepository(User::class)->count([]));
    }

    /** Une vraie association, une salle et du matériel, qui doivent survivre au retrait. */
    private function realAssociationWithResources(): int
    {
        $association = (new Association())->setNom('Vraie association')->setStatut('VALIDATED');
        $user = (new User())
            ->setEmail('vraie@example.test')->setNom('Vrai')->setPrenom('Contact')
            ->setTypeCompte('association')->setRoles(['ROLE_ASSOCIATION'])->setIsVerified(true)
            ->setAssociation($association);
        $room = (new Salle())
            ->setNom('Salle des fêtes')->setAdresse('Place de la Mairie')->setCapaciteMax(80)->setAccesPmr(true)
            ->setIsActive(true)->setCreatedAt(new \DateTimeImmutable())->setUpdatedAt(new \DateTimeImmutable());
        $equipment = (new Materiel())->setDesignation('Barnum')->setCategorie('mobilier')->setStockTotal(10);
        foreach ([$association, $user, $room, $equipment] as $entity) {
            $this->em->persist($entity);
        }
        $this->em->flush();

        return (int) $association->getId();
    }
}
