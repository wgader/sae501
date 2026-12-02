<?php

declare(strict_types=1);

namespace App\Command;

use App\Entity\Association;
use App\Entity\DemandeStatusHistory;
use App\Entity\DemandeSubvention;
use App\Entity\Materiel;
use App\Entity\ReservationMateriel;
use App\Entity\ReservationMaterielLigne;
use App\Entity\ReservationSalle;
use App\Entity\Salle;
use App\Entity\StockAdjustment;
use App\Entity\User;
use App\Security\PasswordPolicy;
use App\Service\AssociationDeletionService;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Input\InputOption;
use Symfony\Component\Console\Output\OutputInterface;
use Symfony\Component\Console\Style\SymfonyStyle;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

/**
 * Données de démonstration pour le jury, ajoutées puis retirées sans toucher aux vraies données.
 *
 * Tout ce qui est créé se reconnaît à l’adresse e-mail en @demo.feytiat.fr de ses comptes :
 * --purge supprime ces associations avec tout ce qu’elles possèdent, puis les comptes mairie
 * de démonstration. Les salles et le matériel ne sont jamais créés ni supprimés : les demandes
 * de démonstration réutilisent ceux déjà en base.
 *
 * Le mot de passe des comptes est saisi au lancement (masqué) : il n’est ni dans le dépôt ni
 * affiché dans la console.
 */
#[AsCommand(
    name: 'app:demo-data',
    description: 'Ajoute (ou retire avec --purge) des associations et demandes de démonstration.',
)]
final class DemoDataCommand extends Command
{
    public const DOMAIN = '@demo.feytiat.fr';

    public function __construct(
        private readonly EntityManagerInterface $em,
        private readonly UserPasswordHasherInterface $passwordHasher,
        private readonly PasswordPolicy $passwordPolicy,
        private readonly AssociationDeletionService $associationDeletion,
    ) {
        parent::__construct();
    }

    protected function configure(): void
    {
        $this->addOption('purge', null, InputOption::VALUE_NONE, 'Retire toutes les données de démonstration.');
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        $io = new SymfonyStyle($input, $output);

        if ($input->getOption('purge')) {
            [$associations, $accounts] = $this->purge();
            $io->success(sprintf('Données de démonstration retirées : %d associations, %d comptes mairie.', $associations, $accounts));

            return Command::SUCCESS;
        }

        if ([] !== $this->demoUsers()) {
            $io->error('Des données de démonstration existent déjà. Retirez-les d’abord avec --purge.');

            return Command::FAILURE;
        }

        if (!$input->isInteractive()) {
            $io->error('Le mot de passe des comptes se saisit au clavier : lancez la commande sans -n.');

            return Command::FAILURE;
        }

        $password = (string) $io->askHidden('Mot de passe des comptes de démonstration (10 caractères, majuscule, minuscule et chiffre)');
        $violations = $this->passwordPolicy->violations($password);
        if ([] !== $violations) {
            $io->error($violations);

            return Command::FAILURE;
        }
        if ($password !== (string) $io->askHidden('Confirmer le mot de passe')) {
            $io->error('Les deux mots de passe ne correspondent pas.');

            return Command::FAILURE;
        }

        $summary = $this->load($password);

        $io->success('Données de démonstration ajoutées.');
        $io->listing([
            sprintf('%d associations, %d demandes de subvention, %d prêts de matériel, %d réservations de salle', ...$summary),
            'Compte mairie (administrateur) : jury.mairie'.self::DOMAIN,
            'Compte association : jury.association'.self::DOMAIN,
            'Pour tout retirer : php bin/console app:demo-data --purge',
        ]);
        if (0 === $summary[2] || 0 === $summary[3]) {
            $io->note('Aucun matériel ou aucune salle active en base : ajoutez-en depuis l’espace mairie pour des démonstrations plus complètes.');
        }

        return Command::SUCCESS;
    }

    /**
     * @return array{int, int, int, int} associations, subventions, prêts de matériel, réservations de salle
     */
    private function load(string $password): array
    {
        $now = new \DateTimeImmutable();
        $equipment = $this->em->getRepository(Materiel::class)->findBy(['isArchived' => false], ['id' => 'ASC'], 4);
        $rooms = $this->em->getRepository(Salle::class)->findBy(['isActive' => true, 'deletedAt' => null], ['id' => 'ASC'], 3);
        $counts = [0, 0, 0, 0];

        $this->em->persist($this->account('jury.mairie', 'Camille', 'Jury', 'mairie', ['ROLE_MAIRIE', 'ROLE_ADMIN'], $password, null));

        foreach (self::associations() as $index => [$name, $category, $members, $email, $firstName, $lastName, $validated]) {
            $association = (new Association())
                ->setNom($name)
                ->setCategorie($category)
                ->setNombreMembres($members)
                ->setStatut($validated ? 'VALIDATED' : 'PENDING_VALIDATION');
            $this->em->persist($association);
            // Une inscription reste en attente : le jury peut la valider lui-même.
            $this->em->persist($this->account($email, $firstName, $lastName, 'association', ['ROLE_ASSOCIATION'], $validated ? $password : null, $association));
            ++$counts[0];

            if (!$validated) {
                continue;
            }
            $this->em->flush();

            foreach (self::grants() as $grantIndex => [$title, $type, $amount, $status, $granted, $daysAgo]) {
                // Chaque association reçoit quatre des six dossiers, dans des états variés.
                if ($grantIndex % 3 !== $index % 3 && ($grantIndex + 1) % 3 !== $index % 3) {
                    continue;
                }
                $createdAt = $now->modify(sprintf('-%d days', $daysAgo));
                $grant = (new DemandeSubvention())
                    ->setAssociation($association)
                    ->setIntituleProjet($title)
                    ->setTypeSubvention($type)
                    ->setDescription('Dossier de démonstration.')
                    ->setMontantDemande($amount)
                    ->setMontantAccorde($granted)
                    ->setAnneeExercice((int) $createdAt->format('Y'))
                    ->setStatut($status)
                    ->setCreatedAt($createdAt);
                $this->em->persist($grant);
                $this->em->flush();
                $this->history('subvention', (int) $grant->getId(), $status, $name, $createdAt);
                ++$counts[1];
            }

            if ([] !== $equipment) {
                foreach ([['En attente', 12], ['Validée', 30], ['Matériel restitué', -40]] as $loanIndex => [$status, $inDays]) {
                    if ($loanIndex === $index % 3) {
                        continue;
                    }
                    $loan = (new ReservationMateriel())
                        ->setAssociation($association)
                        ->setMotifEvenement(self::events()[($index + $loanIndex) % count(self::events())])
                        ->setDateRetrait($now->modify(sprintf('%+d days 09:00', $inDays)))
                        ->setDateRestitution($now->modify(sprintf('%+d days 18:00', $inDays + 2)))
                        ->setStatut($status);
                    $loan->addLigne((new ReservationMaterielLigne())->setMateriel($equipment[($index + $loanIndex) % count($equipment)])->setQuantite(2 + $loanIndex));
                    $this->em->persist($loan);
                    $this->em->flush();
                    $this->history('materiel', (int) $loan->getId(), $status, $name, $now->modify(sprintf('%+d days', min($inDays, 0) - 10)));
                    ++$counts[2];
                }
            }

            if ([] !== $rooms) {
                foreach ([['En attente de validation par la mairie', 9], ['Validée', 21], ['Validée', -25]] as $bookingIndex => [$status, $inDays]) {
                    if ($bookingIndex === ($index + 1) % 3) {
                        continue;
                    }
                    $booking = (new ReservationSalle())
                        ->setAssociation($association)
                        ->setSalle($rooms[($index + $bookingIndex) % count($rooms)])
                        ->setMotifEvenement(self::events()[($index + $bookingIndex + 1) % count(self::events())])
                        ->setDateDebut($now->modify(sprintf('%+d days 18:00', $inDays)))
                        ->setDateFin($now->modify(sprintf('%+d days 21:00', $inDays)))
                        ->setCapaciteAttendue(20 + 10 * $bookingIndex)
                        ->setStatut($status);
                    $this->em->persist($booking);
                    $this->em->flush();
                    $this->history('salle', (int) $booking->getId(), $status, $name, $now->modify(sprintf('%+d days', min($inDays, 0) - 10)));
                    ++$counts[3];
                }
            }
        }

        $this->em->flush();

        return $counts;
    }

    /**
     * @return array{int, int} associations et comptes mairie retirés
     */
    private function purge(): array
    {
        $associationIds = [];
        $townHallAccounts = [];
        foreach ($this->demoUsers() as $user) {
            if (null !== $user->getAssociation()) {
                $associationIds[(int) $user->getAssociation()->getId()] = true;
            } else {
                $townHallAccounts[] = (int) $user->getId();
            }
        }

        // Supprime chaque association avec ses comptes, demandes, pièces, évènements et photo.
        foreach (array_keys($associationIds) as $id) {
            $association = $this->em->find(Association::class, $id);
            if (null !== $association) {
                $this->associationDeletion->delete($association);
            }
        }

        foreach ($townHallAccounts as $id) {
            $user = $this->em->find(User::class, $id);
            if (null === $user) {
                continue;
            }
            // Un ajustement de stock garde son auteur (historique) : le compte est alors seulement fermé.
            if ($this->em->getRepository(StockAdjustment::class)->count(['agent' => $user]) > 0) {
                $user->setDeletedAt(new \DateTimeImmutable())->setEmail('supprime-'.$id.'.'.bin2hex(random_bytes(4)).'@invalid.local');
            } else {
                $this->em->remove($user);
            }
        }
        $this->em->flush();

        return [count($associationIds), count($townHallAccounts)];
    }

    /**
     * @return list<User>
     */
    private function demoUsers(): array
    {
        /* @var list<User> */
        return $this->em->getRepository(User::class)->createQueryBuilder('u')
            ->andWhere('u.email LIKE :domain')
            ->setParameter('domain', '%'.self::DOMAIN)
            ->getQuery()
            ->getResult();
    }

    /**
     * @param list<string> $roles
     */
    private function account(string $local, string $firstName, string $lastName, string $type, array $roles, ?string $password, ?Association $association): User
    {
        $user = (new User())
            ->setEmail($local.self::DOMAIN)
            ->setPrenom($firstName)
            ->setNom($lastName)
            ->setTypeCompte($type)
            ->setRoles($roles)
            ->setIsVerified(null !== $password)
            ->setCguValidateAt(new \DateTimeImmutable())
            ->setAssociation($association);
        if (null !== $password) {
            $user->setPassword($this->passwordHasher->hashPassword($user, $password));
        }

        return $user;
    }

    /** Dépôt de la demande, puis décision de la mairie si elle a déjà été prise. */
    private function history(string $type, int $id, string $status, string $associationName, \DateTimeImmutable $createdAt): void
    {
        $this->em->persist(new DemandeStatusHistory($type, $id, 'En attente', 'Demande déposée', null, $associationName, $createdAt));
        if (!in_array($status, ['En attente', 'En attente de validation par la mairie'], true)) {
            $this->em->persist(new DemandeStatusHistory($type, $id, $status, $status, 'Décision de démonstration.', 'Mairie de Feytiat', $createdAt->modify('+3 days')));
        }
    }

    /**
     * Nom, catégorie, adhérents, identifiant e-mail, prénom, nom du contact, inscription validée.
     *
     * @return list<array{string, string, int, string, string, string, bool}>
     */
    private static function associations(): array
    {
        return [
            ['Feytiat Basket Club', 'Sport', 120, 'jury.association', 'Lucie', 'Moreau', true],
            ['Les Arts en Scène', 'Culture & patrimoine', 45, 'arts.scene', 'Hugo', 'Lambert', true],
            ['Solidarité Feytiat', 'Solidarité', 80, 'solidarite', 'Nadia', 'Roux', true],
            ['Jardins partagés du Mas', 'Cadre de vie', 30, 'jardins', 'Paul', 'Fabre', true],
            ['Club des Aînés du Bourg', 'Loisirs', 65, 'aines', 'Yvette', 'Garnier', true],
            ['Jeunes Pousses', 'Éducation & jeunesse', 25, 'jeunes.pousses', 'Inès', 'Perrin', false],
        ];
    }

    /**
     * Intitulé, type, montant demandé, statut, montant accordé, ancienneté en jours.
     *
     * @return list<array{string, string, string, string, string|null, int}>
     */
    private static function grants(): array
    {
        return [
            ['Tournoi de printemps', 'Projet', '1200.00', 'En attente', null, 4],
            ['Fonctionnement de l’année', 'Fonctionnement', '2500.00', 'Validée', '2000.00', 60],
            ['Achat de matériel pédagogique', 'Projet', '900.00', 'Complément requis', null, 15],
            ['Festival d’été', 'Projet', '3000.00', 'En cours de traitement', null, 9],
            ['Sortie annuelle des adhérents', 'Projet', '600.00', 'Refusée', null, 120],
            ['Fonctionnement de l’année précédente', 'Fonctionnement', '1800.00', 'Clôturée', '1500.00', 400],
        ];
    }

    /** @return list<string> */
    private static function events(): array
    {
        return [
            'Assemblée générale',
            'Fête de fin de saison',
            'Atelier découverte',
            'Repas des bénévoles',
            'Portes ouvertes',
        ];
    }
}
