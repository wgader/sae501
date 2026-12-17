<?php

declare(strict_types=1);

namespace App\Service;

use App\Entity\Association;
use App\Entity\DemandeSubvention;
use App\Entity\DemandeSubventionLigneBudget;
use App\Entity\ExternalEvent;
use App\Entity\ExternalEventFile;
use App\Entity\ReservationSalle;
use Dompdf\Dompdf;
use Dompdf\Options;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Twig\Environment;

final class DossierPdfService
{
    public function __construct(
        private readonly Environment $twig,
        #[Autowire('%kernel.cache_dir%/dompdf')]
        private readonly string $fontCacheDirectory,
    ) {
    }

    public function grant(DemandeSubvention $grant): string
    {
        $contact = $grant->getAssociation()?->getUsers()->first();
        $budgetLines = array_values(array_filter(
            $grant->getLignesBudget()->toArray(),
            static fn (DemandeSubventionLigneBudget $line): bool => 'subvention_mairie' !== $line->getCategorie(),
        ));

        return $this->render('pdf/grant_dossier.html.twig', [
            'grant' => $grant,
            'association' => $grant->getAssociation(),
            'contact' => false === $contact ? null : $contact,
            'budgetLines' => $budgetLines,
            'issuedAt' => $this->issuedAt(),
        ]);
    }

    public function room(ReservationSalle $reservation): string
    {
        return $this->render('pdf/room_reservation_dossier.html.twig', [
            'reservation' => $reservation,
            'association' => $reservation->getAssociation(),
            'issuedAt' => $this->issuedAt(),
        ]);
    }

    /**
     * @param list<ExternalEventFile> $files
     */
    public function event(ExternalEvent $event, ?Association $association, array $files): string
    {
        return $this->render('pdf/external_event_dossier.html.twig', [
            'event' => $event,
            'association' => $association,
            'files' => $files,
            'issuedAt' => $this->issuedAt(),
        ]);
    }

    /**
     * @param array<string, mixed> $context
     */
    private function render(string $template, array $context): string
    {
        if (!is_dir($this->fontCacheDirectory) && !mkdir($this->fontCacheDirectory, 0775, true) && !is_dir($this->fontCacheDirectory)) {
            throw new \RuntimeException('Le cache de polices PDF ne peut pas être créé.');
        }

        $options = new Options();
        $options->setDefaultFont('DejaVu Sans');
        $options->setIsRemoteEnabled(false);
        $options->setIsPhpEnabled(false);
        $options->setIsJavascriptEnabled(false);
        $options->setFontCache($this->fontCacheDirectory);
        $options->setTempDir(sys_get_temp_dir());

        $dompdf = new Dompdf($options);
        $dompdf->loadHtml($this->twig->render($template, $context), 'UTF-8');
        $dompdf->setPaper('A4', 'portrait');
        $dompdf->render();

        return (string) $dompdf->output();
    }

    private function issuedAt(): \DateTimeImmutable
    {
        return new \DateTimeImmutable('now', new \DateTimeZone('Europe/Paris'));
    }
}
