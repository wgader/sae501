<?php

declare(strict_types=1);

namespace App\Service\Chatbot;

use App\Entity\Association;
use App\Entity\Campaign;
use App\Repository\CampaignRepository;
use App\Repository\CampaignWishSubmissionRepository;
use App\Service\AssociationRequestAggregationService;

/**
 * Ce que Féo sait du compte connecté : les demandes de SON association, lues à partir de la
 * session côté serveur (jamais d'un identifiant envoyé par le navigateur), et la campagne de
 * créneaux en cours. Les notes internes de la mairie et les coordonnées bancaires sont exclues.
 */
final class ChatbotAccountData
{
    /** Nombre de demandes décrites au modèle, des plus récentes aux plus anciennes. */
    private const MAX_REQUESTS = 40;
    private const TEXT_MAX_LENGTH = 160;

    public function __construct(
        private readonly AssociationRequestAggregationService $requests,
        private readonly CampaignRepository $campaigns,
        private readonly CampaignWishSubmissionRepository $wishSubmissions,
    ) {
    }

    public function forAssociation(Association $association): ChatbotAccountSnapshot
    {
        $consolidated = $this->requests->getConsolidatedRequests($association, ['limit' => 100]);
        $items = array_slice($consolidated['items'], 0, self::MAX_REQUESTS);

        $requests = [];
        foreach ($items as $item) {
            $id = (string) $item['id'];
            $requests[$id] = [
                'id' => $id,
                'type' => (string) $item['type'],
                'typeLabel' => (string) $item['typeLabel'],
                'title' => self::text($item['intitule'] ?? null) ?? $item['typeLabel'],
                'status' => self::text($item['statut'] ?? null),
                'active' => 'active' === $item['statusCategory'],
                'year' => (int) $item['year'],
                'depositedAt' => self::date($item['keyDates']['depot'] ?? null),
                'dates' => $this->keyDates((string) $item['type'], $item['keyDates'] ?? []),
                'summary' => self::text($item['summary'] ?? null),
                // Motif visible par l'association ; pour le matériel, le champ contient la note interne de la mairie.
                'motif' => AssociationRequestAggregationService::TYPE_MATERIEL === $item['type'] ? null : self::text($item['decisionMotif'] ?? null),
            ];
        }

        return new ChatbotAccountSnapshot(
            (string) $association->getNom(),
            $requests,
            (int) $consolidated['totalItems'],
            $this->campaignLine($association),
        );
    }

    /** Campagne de créneaux en cours ou à venir, utile à tous les visiteurs. */
    public function campaignInfo(): ?string
    {
        $campaign = $this->campaigns->findCurrentState(new \DateTimeImmutable());

        return null === $campaign ? null : self::describeCampaign($campaign);
    }

    private function campaignLine(Association $association): ?string
    {
        $campaign = $this->campaigns->findCurrentState(new \DateTimeImmutable());
        if (null === $campaign) {
            return null;
        }

        $submissions = $this->wishSubmissions->findForAssociation($campaign, $association);
        $wishes = 0;
        foreach ($submissions as $submission) {
            $wishes += $submission->getWishes()->count();
        }

        $mine = [] === $submissions
            ? 'aucun vœu transmis par l’association pour cette campagne'
            : sprintf('%d vœu(x) transmis par l’association, dernier envoi le %s', $wishes, $submissions[0]->getSubmittedAt()->format('d/m/Y'));

        return self::describeCampaign($campaign).' ; '.$mine;
    }

    private static function describeCampaign(Campaign $campaign): string
    {
        return sprintf(
            'Campagne « %s » (%s) : vœux ouverts du %s au %s, pour des créneaux du %s au %s',
            (string) $campaign->getSeasonLabel(),
            mb_strtolower($campaign->getStatusLabel()),
            $campaign->getOpeningAt()?->format('d/m/Y') ?? '?',
            $campaign->getClosingAt()?->format('d/m/Y') ?? '?',
            $campaign->getEffectivePeriodStart()?->format('d/m/Y') ?? '?',
            $campaign->getEffectivePeriodEnd()?->format('d/m/Y') ?? '?',
        );
    }

    /**
     * @param array<string, mixed> $keyDates
     */
    private function keyDates(string $type, array $keyDates): ?string
    {
        $labels = match ($type) {
            AssociationRequestAggregationService::TYPE_MATERIEL => ['retrait' => 'retrait', 'restitution' => 'restitution'],
            AssociationRequestAggregationService::TYPE_SALLE, AssociationRequestAggregationService::TYPE_EVENEMENT => ['debut' => 'du', 'fin' => 'au'],
            AssociationRequestAggregationService::TYPE_SUBVENTION => ['exercice' => 'exercice'],
            default => [],
        };

        $parts = [];
        foreach ($labels as $key => $label) {
            $value = $keyDates[$key] ?? null;
            $formatted = 'exercice' === $key ? self::text($value) : self::date($value, true);
            if (null !== $formatted) {
                $parts[] = $label.' '.$formatted;
            }
        }

        return [] === $parts ? null : implode(' ', $parts);
    }

    private static function text(mixed $value): ?string
    {
        if (!is_string($value) && !is_int($value)) {
            return null;
        }
        $text = mb_substr(ChatbotRequest::clean(str_replace(["\r", "\n"], ' ', (string) $value)), 0, self::TEXT_MAX_LENGTH);

        return '' === $text ? null : $text;
    }

    private static function date(mixed $value, bool $withTime = false): ?string
    {
        if (!is_string($value) || '' === $value) {
            return null;
        }
        try {
            $date = new \DateTimeImmutable($value);
        } catch (\Exception) {
            return null;
        }

        return $date->setTimezone(new \DateTimeZone('Europe/Paris'))->format($withTime && '00:00' !== $date->format('H:i') ? 'd/m/Y H\hi' : 'd/m/Y');
    }
}
