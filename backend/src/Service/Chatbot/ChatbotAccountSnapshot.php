<?php

declare(strict_types=1);

namespace App\Service\Chatbot;

/**
 * Résumé des demandes d'une association, préparé pour l'assistant.
 *
 * @phpstan-type ChatbotRequestSummary array{
 *     id: string,
 *     type: string,
 *     typeLabel: string,
 *     title: string,
 *     status: string|null,
 *     active: bool,
 *     year: int,
 *     depositedAt: string|null,
 *     dates: string|null,
 *     summary: string|null,
 *     motif: string|null
 * }
 */
final readonly class ChatbotAccountSnapshot
{
    /**
     * @param array<string, ChatbotRequestSummary> $requests demandes indexées par identifiant (« sub-12 »…)
     */
    public function __construct(
        public string $associationName,
        public array $requests,
        public int $totalRequests,
        public ?string $campaign,
    ) {
    }

    /**
     * Lien vers une demande, seulement si elle appartient à cette association.
     *
     * @return array{id: string, label: string, path: string}|null
     */
    public function requestLink(string $id): ?array
    {
        $request = $this->requests[$id] ?? null;
        if (null === $request) {
            return null;
        }

        return [
            'id' => 'demande:'.$id,
            'label' => 'Voir la demande « '.mb_strimwidth($request['title'], 0, 40, '…').' »',
            'path' => '/historique/demande?'.http_build_query(['id' => $id, 'type' => $request['type']]),
        ];
    }

    /** Une ligne par demande, pour le message système. */
    public function describe(): string
    {
        if ([] === $this->requests) {
            return '- (aucune demande transmise pour le moment)';
        }

        $lines = [];
        foreach ($this->requests as $request) {
            $lines[] = sprintf(
                '- [%s] %s « %s » · déposée le %s · statut : %s%s%s%s',
                $request['id'],
                $request['typeLabel'],
                $request['title'],
                $request['depositedAt'] ?? '?',
                $request['status'] ?? 'déclarée',
                null !== $request['dates'] ? ' · '.$request['dates'] : '',
                null !== $request['summary'] ? ' · '.$request['summary'] : '',
                null !== $request['motif'] ? ' · motif de la mairie : '.$request['motif'] : '',
            );
        }
        if ($this->totalRequests > count($this->requests)) {
            $lines[] = sprintf('- (et %d demandes plus anciennes, visibles dans l’historique)', $this->totalRequests - count($this->requests));
        }

        return implode("\n", $lines);
    }

    /**
     * Réponse sans IA à « qu'ai-je déposé ? » : bilan de l'année en cours et demandes en cours.
     */
    public function yearSummary(int $year): string
    {
        $thisYear = array_filter($this->requests, static fn (array $request): bool => $request['year'] === $year);
        $active = array_filter($this->requests, static fn (array $request): bool => $request['active']);

        if ([] === $thisYear) {
            $text = sprintf('Votre association n’a transmis aucune demande en %d pour le moment.', $year);
        } else {
            $byType = [];
            foreach ($thisYear as $request) {
                $byType[$request['typeLabel']] = ($byType[$request['typeLabel']] ?? 0) + 1;
            }
            $parts = [];
            foreach ($byType as $label => $count) {
                $parts[] = sprintf('%d × %s', $count, mb_strtolower($label));
            }
            $text = sprintf('En %d, votre association a transmis %d demande(s) : %s.', $year, count($thisYear), implode(', ', $parts));
        }

        if ([] !== $active) {
            $lines = [];
            foreach (array_slice($active, 0, 5) as $request) {
                $lines[] = sprintf('• %s « %s » : %s', $request['typeLabel'], $request['title'], $request['status'] ?? 'déclarée');
            }
            $text .= "\n\nEn cours :\n".implode("\n", $lines);
        }

        return $text;
    }
}
