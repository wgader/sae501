<?php

declare(strict_types=1);

namespace App\Controller;

use App\Service\AdminExportService;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\HeaderUtils;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\IsGranted;

#[IsGranted('ROLE_ADMIN')]
#[Route('/api/admin/exports', name: 'admin_exports_')]
final class AdminExportController extends AbstractController
{
    public function __construct(
        private readonly AdminExportService $exportService,
    ) {
    }

    /**
     * Export global des demandes de la plateforme :
     * ?modules=bookings,material_reservations,grant_requests,external_events
     * ?from=AAAA-MM-JJ&to=AAAA-MM-JJ&status=...&format=csv|pdf
     */
    #[Route('', name: 'download', methods: ['GET'])]
    public function download(Request $request): Response
    {
        $modulesParam = $request->query->getString('modules', '');
        $modules = '' !== trim($modulesParam)
            ? array_values(array_filter(array_map('trim', explode(',', $modulesParam)), static fn (string $m): bool => '' !== $m))
            : [];

        $format = strtolower($request->query->getString('format', AdminExportService::FORMAT_CSV));
        $status = $request->query->getString('status', '');

        try {
            $from = $this->parseDate($request->query->getString('from', ''), 'from');
            $to = $this->parseDate($request->query->getString('to', ''), 'to');

            $content = $this->exportService->export(
                $modules,
                $from,
                $to,
                '' !== trim($status) ? $status : null,
                $format,
            );
        } catch (\InvalidArgumentException $exception) {
            return $this->json(['message' => $exception->getMessage()], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $dateSuffix = (new \DateTimeImmutable('now', new \DateTimeZone('Europe/Paris')))->format('Y-m-d');
        $extension = AdminExportService::FORMAT_PDF === $format ? 'pdf' : 'csv';
        $contentType = AdminExportService::FORMAT_PDF === $format ? 'application/pdf' : 'text/csv; charset=UTF-8';
        $filename = \sprintf('export-demandes-mairie-%s.%s', $dateSuffix, $extension);

        return new Response($content, Response::HTTP_OK, [
            'Content-Type' => $contentType,
            'Content-Disposition' => HeaderUtils::makeDisposition(HeaderUtils::DISPOSITION_ATTACHMENT, $filename),
            'Cache-Control' => 'private, no-store',
        ]);
    }

    private function parseDate(string $value, string $field): ?\DateTimeImmutable
    {
        $trimmed = trim($value);
        if ('' === $trimmed) {
            return null;
        }

        $date = \DateTimeImmutable::createFromFormat('!Y-m-d', $trimmed);
        if (false === $date || $date->format('Y-m-d') !== $trimmed) {
            throw new \InvalidArgumentException(\sprintf('Format de date invalide pour "%s" (attendu : AAAA-MM-JJ).', $field));
        }

        return $date;
    }
}
