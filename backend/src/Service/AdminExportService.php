<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\Association;
use App\Entity\DemandeSubvention;
use App\Entity\ExternalEvent;
use App\Entity\ReservationMateriel;
use App\Entity\ReservationSalle;
use App\Repository\AssociationRepository;
use App\Repository\DemandeSubventionRepository;
use App\Repository\ExternalEventRepository;
use App\Repository\ReservationMaterielRepository;
use App\Repository\ReservationSalleRepository;
use Dompdf\Dompdf;
use Dompdf\Options;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Twig\Environment;

/**
 * Service d'extraction global pour l'administrateur Mairie :
 * agrège les demandes (salles, matériel, subventions, événements) selon les filtres
 * et génère un export CSV (compatible Excel) ou PDF récapitulatif.
 */
final class AdminExportService
{
    public const MODULE_BOOKINGS = 'bookings';
    public const MODULE_MATERIAL_RESERVATIONS = 'material_reservations';
    public const MODULE_GRANT_REQUESTS = 'grant_requests';
    public const MODULE_EXTERNAL_EVENTS = 'external_events';

    public const MODULES = [
        self::MODULE_BOOKINGS,
        self::MODULE_MATERIAL_RESERVATIONS,
        self::MODULE_GRANT_REQUESTS,
        self::MODULE_EXTERNAL_EVENTS,
    ];

    public const FORMAT_CSV = 'csv';
    public const FORMAT_PDF = 'pdf';
    public const FORMATS = [self::FORMAT_CSV, self::FORMAT_PDF];

    public function __construct(
        private readonly ReservationSalleRepository $reservationSalleRepository,
        private readonly ReservationMaterielRepository $reservationMaterielRepository,
        private readonly DemandeSubventionRepository $demandeSubventionRepository,
        private readonly ExternalEventRepository $externalEventRepository,
        private readonly AssociationRepository $associationRepository,
        private readonly Environment $twig,
        #[Autowire('%kernel.cache_dir%/dompdf')]
        private readonly string $fontCacheDirectory,
    ) {
    }

    /**
     * @param list<string> $modules
     */
    public function export(
        array $modules = [],
        ?\DateTimeImmutable $from = null,
        ?\DateTimeImmutable $to = null,
        ?string $status = null,
        string $format = self::FORMAT_CSV,
    ): string {
        $selectedModules = $this->normalizeModules($modules);
        $this->validateParameters($from, $to, $format);

        $rows = $this->collectRows($selectedModules, $from, $to, $status);

        if (self::FORMAT_PDF === $format) {
            return $this->renderPdf($rows, $selectedModules, $from, $to, $status);
        }

        return $this->renderCsv($rows);
    }

    /**
     * @param list<string> $modules
     *
     * @return list<string>
     */
    private function normalizeModules(array $modules): array
    {
        if ([] === $modules) {
            return self::MODULES;
        }

        $normalized = [];
        foreach ($modules as $module) {
            if (!\in_array($module, self::MODULES, true)) {
                throw new \InvalidArgumentException(\sprintf('Module d’export inconnu : %s.', $module));
            }
            if (!\in_array($module, $normalized, true)) {
                $normalized[] = $module;
            }
        }

        return $normalized;
    }

    private function validateParameters(?\DateTimeImmutable $from, ?\DateTimeImmutable $to, string $format): void
    {
        if (!\in_array($format, self::FORMATS, true)) {
            throw new \InvalidArgumentException(\sprintf('Format d’export non supporté : %s.', $format));
        }

        if (null !== $from && null !== $to && $from > $to) {
            throw new \InvalidArgumentException('La date de début doit précéder la date de fin.');
        }
    }

    /**
     * @param list<string> $modules
     *
     * @return list<array<string, string>>
     */
    private function collectRows(
        array $modules,
        ?\DateTimeImmutable $from,
        ?\DateTimeImmutable $to,
        ?string $status,
    ): array {
        $rows = [];
        $statusFilter = null !== $status && '' !== trim($status) ? mb_strtolower(trim($status)) : null;

        if (\in_array(self::MODULE_BOOKINGS, $modules, true)) {
            foreach ($this->reservationSalleRepository->findAll() as $booking) {
                $row = $this->mapBooking($booking);
                if ($this->matchesFilters($row, $booking->getDateDebut(), $from, $to, $statusFilter)) {
                    $rows[] = $row;
                }
            }
        }

        if (\in_array(self::MODULE_MATERIAL_RESERVATIONS, $modules, true)) {
            foreach ($this->reservationMaterielRepository->findAll() as $reservation) {
                $row = $this->mapMaterialReservation($reservation);
                if ($this->matchesFilters($row, $reservation->getDateRetrait(), $from, $to, $statusFilter)) {
                    $rows[] = $row;
                }
            }
        }

        if (\in_array(self::MODULE_GRANT_REQUESTS, $modules, true)) {
            foreach ($this->demandeSubventionRepository->findAll() as $grant) {
                $row = $this->mapGrantRequest($grant);
                if ($this->matchesFilters($row, $grant->getDateDebutProjet(), $from, $to, $statusFilter)) {
                    $rows[] = $row;
                }
            }
        }

        if (\in_array(self::MODULE_EXTERNAL_EVENTS, $modules, true)) {
            $associationsById = $this->indexAssociationsById();
            foreach ($this->externalEventRepository->findAll() as $event) {
                $row = $this->mapExternalEvent($event, $associationsById);
                $startDate = $event->getStartDate();
                $immutableDate = null !== $startDate ? \DateTimeImmutable::createFromInterface($startDate) : null;
                if ($this->matchesFilters($row, $immutableDate, $from, $to, $statusFilter)) {
                    $rows[] = $row;
                }
            }
        }

        return $rows;
    }

    /**
     * @return array<int, Association>
     */
    private function indexAssociationsById(): array
    {
        $map = [];
        foreach ($this->associationRepository->findAll() as $association) {
            if (null !== $association->getId()) {
                $map[$association->getId()] = $association;
            }
        }

        return $map;
    }

    /**
     * @return array<string, string>
     */
    private function mapBooking(ReservationSalle $booking): array
    {
        return [
            'module' => 'Réservation de salle',
            'id' => (string) ($booking->getId() ?? ''),
            'association' => (string) ($booking->getAssociation()?->getNom() ?? ''),
            'objet' => (string) ($booking->getMotifEvenement() ?? ''),
            'detail' => (string) ($booking->getSalle()?->getNom() ?? ''),
            'dateDebut' => $booking->getDateDebut()?->format('d/m/Y') ?? '',
            'dateFin' => $booking->getDateFin()?->format('d/m/Y') ?? '',
            'montant' => '',
            'statut' => $booking->getStatut(),
            'createdAt' => $booking->getCreatedAt()?->format('d/m/Y H:i') ?? '',
        ];
    }

    /**
     * @return array<string, string>
     */
    private function mapMaterialReservation(ReservationMateriel $reservation): array
    {
        $lineCount = $reservation->getLignes()->count();

        return [
            'module' => 'Réservation de matériel',
            'id' => (string) ($reservation->getId() ?? ''),
            'association' => (string) ($reservation->getAssociation()?->getNom() ?? ''),
            'objet' => (string) ($reservation->getMotifEvenement() ?? ''),
            'detail' => \sprintf('%d équipement(s)', $lineCount),
            'dateDebut' => $reservation->getDateRetrait()?->format('d/m/Y') ?? '',
            'dateFin' => $reservation->getDateRestitution()?->format('d/m/Y') ?? '',
            'montant' => null !== $reservation->getCautionMontant() ? $reservation->getCautionMontant().' €' : '',
            'statut' => $reservation->getStatut(),
            'createdAt' => $reservation->getCreatedAt()?->format('d/m/Y H:i') ?? '',
        ];
    }

    /**
     * @return array<string, string>
     */
    private function mapGrantRequest(DemandeSubvention $grant): array
    {
        $amount = $grant->getMontantAccorde() ?? $grant->getMontantDemande();

        return [
            'module' => 'Demande de subvention',
            'id' => (string) ($grant->getId() ?? ''),
            'association' => (string) ($grant->getAssociation()?->getNom() ?? ''),
            'objet' => (string) ($grant->getIntituleProjet() ?? ''),
            'detail' => $grant->getTypeSubvention(),
            'dateDebut' => $grant->getDateDebutProjet()?->format('d/m/Y') ?? '',
            'dateFin' => $grant->getDateFinProjet()?->format('d/m/Y') ?? '',
            'montant' => null !== $amount ? $amount.' €' : '',
            'statut' => $grant->getStatut(),
            'createdAt' => '',
        ];
    }

    /**
     * @param array<int, Association> $associationsById
     *
     * @return array<string, string>
     */
    private function mapExternalEvent(ExternalEvent $event, array $associationsById): array
    {
        $assoId = $event->getAssoId();
        $associationName = null !== $assoId && isset($associationsById[$assoId])
            ? (string) ($associationsById[$assoId]->getNom() ?? '')
            : '';

        return [
            'module' => 'Déclaration d’événement',
            'id' => (string) ($event->getId() ?? ''),
            'association' => $associationName,
            'objet' => (string) ($event->getTitle() ?? ''),
            'detail' => (string) ($event->getLocation() ?? ''),
            'dateDebut' => $event->getStartDate()?->format('d/m/Y') ?? '',
            'dateFin' => '',
            'montant' => '',
            'statut' => (string) ($event->getStatus() ?? ''),
            'createdAt' => $event->getCreatedAt()?->format('d/m/Y H:i') ?? '',
        ];
    }

    /**
     * @param array<string, string> $row
     */
    private function matchesFilters(
        array $row,
        ?\DateTimeImmutable $referenceDate,
        ?\DateTimeImmutable $from,
        ?\DateTimeImmutable $to,
        ?string $statusFilter,
    ): bool {
        if (null !== $statusFilter && !str_contains(mb_strtolower($row['statut']), $statusFilter)) {
            return false;
        }

        if (null === $from && null === $to) {
            return true;
        }

        if (null === $referenceDate) {
            return false;
        }

        $dateKey = $referenceDate->format('Y-m-d');
        if (null !== $from && $dateKey < $from->format('Y-m-d')) {
            return false;
        }
        if (null !== $to && $dateKey > $to->format('Y-m-d')) {
            return false;
        }

        return true;
    }

    /**
     * @param list<array<string, string>> $rows
     */
    private function renderCsv(array $rows): string
    {
        $handle = fopen('php://temp', 'rb+');
        if (false === $handle) {
            throw new \RuntimeException('Impossible d’ouvrir le flux temporaire pour l’export CSV.');
        }

        // BOM UTF-8 pour une ouverture directe dans Excel sans problème d'accents.
        fwrite($handle, "\xEF\xBB\xBF");
        fputcsv($handle, [
            'Module',
            'ID',
            'Association',
            'Objet',
            'Détail',
            'Date début',
            'Date fin',
            'Montant',
            'Statut',
            'Créée le',
        ], ';');

        foreach ($rows as $row) {
            fputcsv($handle, array_map(self::neutralizeFormula(...), [
                $row['module'],
                $row['id'],
                $row['association'],
                $row['objet'],
                $row['detail'],
                $row['dateDebut'],
                $row['dateFin'],
                $row['montant'],
                $row['statut'],
                $row['createdAt'],
            ]), ';');
        }

        rewind($handle);
        $content = stream_get_contents($handle);
        fclose($handle);

        return false !== $content ? $content : '';
    }

    /**
     * Les noms et objets sont saisis par les associations : une cellule qui commence par =, +, -, @,
     * une tabulation ou un retour chariot serait exécutée comme une formule à l'ouverture dans Excel
     * (injection CSV). L'apostrophe initiale la fait lire comme du texte.
     */
    private static function neutralizeFormula(string $value): string
    {
        return '' !== $value && str_contains("=+-@\t\r", $value[0]) ? "'".$value : $value;
    }

    /**
     * @param list<array<string, string>> $rows
     * @param list<string>                $modules
     */
    private function renderPdf(
        array $rows,
        array $modules,
        ?\DateTimeImmutable $from,
        ?\DateTimeImmutable $to,
        ?string $status,
    ): string {
        $html = $this->twig->render('pdf/admin_export.html.twig', [
            'rows' => $rows,
            'modules' => $modules,
            'from' => $from?->format('d/m/Y'),
            'to' => $to?->format('d/m/Y'),
            'status' => $status,
            'generatedAt' => (new \DateTimeImmutable('now', new \DateTimeZone('Europe/Paris')))->format('d/m/Y à H:i'),
        ]);

        if (!is_dir($this->fontCacheDirectory)) {
            @mkdir($this->fontCacheDirectory, 0775, true);
        }

        $options = new Options();
        $options->set('defaultFont', 'DejaVu Sans');
        $options->set('fontDir', $this->fontCacheDirectory);
        $options->set('fontCache', $this->fontCacheDirectory);
        $options->set('isRemoteEnabled', false);

        $dompdf = new Dompdf($options);
        $dompdf->loadHtml($html);
        $dompdf->setPaper('A4', 'landscape');
        $dompdf->render();

        return (string) $dompdf->output();
    }
}
