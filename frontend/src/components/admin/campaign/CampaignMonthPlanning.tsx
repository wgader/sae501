'use client';

import { useId, useState } from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils';
import { IconChevronLeft, IconChevronRight, IconClock, IconWarning } from '@/components/ui/icons';
import Dialog from '@/components/ui/Dialog';
import CampaignRequestStatusBadge, { CAMPAIGN_REQUEST_STATUS_LABELS } from '@/components/admin/campaign/CampaignRequestStatusBadge';
import { planningControlVariants } from '@/components/admin/campaign/planningStyles';
import { formatDayLabel, formatSlotTime } from '@/lib/campaignDates';
import { addMonths, monthLabel, monthWeeks, requestsByDay, startOfMonth, todayKey } from '@/lib/campaignPlanning';
import type { CampaignRequest } from '@/lib/api/types';

interface CampaignMonthPlanningProps {
  /** Demandes déjà filtrées (statut, salle, association) par les filtres communs aux trois vues. */
  requests: CampaignRequest[];
  /** Premier jour réservable de la campagne (AAAA-MM-JJ). */
  periodStart: string | null;
  /** Jour affiché, partagé avec la vue semaine (AAAA-MM-JJ). */
  day: string;
  onDayChange: (day: string) => void;
  /** Ouvre la vue semaine sur ce jour, pour voir les créneaux heure par heure. */
  onOpenWeek: (day: string) => void;
  onSelect: (request: CampaignRequest) => void;
}

/** Au-delà, la case condense les demandes en « +X autres ». */
const MONTH_MAX_CHIPS = 3;

const WEEKDAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];

const cellVariants = cva('flex min-h-32 min-w-0 flex-col gap-1 border-line p-1.5 max-lg:min-h-16', {
  variants: {
    inMonth: { true: 'bg-white', false: 'bg-paper/70' },
    weekend: { true: '', false: '' },
  },
  compoundVariants: [{ inMonth: true, weekend: true, className: 'bg-paper/40' }],
});

const dayNumberVariants = cva(
  'flex h-7 min-w-7 items-center justify-center rounded-pill px-1 text-body-sm font-black transition-colors cursor-pointer hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
  {
    variants: {
      today: { true: 'bg-primary text-white hover:bg-primary-hover', false: '' },
      inMonth: { true: 'text-ink', false: 'text-muted/60' },
    },
  },
);

const chipVariants = cva(
  'flex w-full min-w-0 flex-col rounded-control border-l-4 px-2 py-1 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer',
  {
    variants: {
      status: {
        pending: 'border-accent bg-accent/25 hover:bg-accent/45',
        accepted: 'border-primary bg-primary-soft/60 hover:bg-primary-soft',
        refused: 'border-line bg-paper text-muted line-through hover:bg-line',
        closed: 'border-line bg-paper text-muted',
      },
      conflict: { true: 'ring-2 ring-danger ring-inset', false: '' },
    },
    defaultVariants: { status: 'pending', conflict: false },
  },
);

const mobileDotVariants = cva('h-1.5 w-1.5 rounded-pill', {
  variants: {
    status: { pending: 'bg-accent', accepted: 'bg-primary', refused: 'bg-line', closed: 'bg-line' },
  },
});

function inConflict(request: CampaignRequest): boolean {
  return request.conflictsWith.length > 0 && request.status !== 'refused';
}

function slotRange(request: CampaignRequest): string {
  return `${formatSlotTime(request.dateDebut)} – ${formatSlotTime(request.dateFin)}`;
}

interface RequestChipProps {
  request: CampaignRequest;
  /** Colonnes de droite : l'info-bulle s'ouvre vers la gauche pour rester dans la page. */
  alignEnd: boolean;
  onSelect: (request: CampaignRequest) => void;
}

/** Une demande dans une case : association, salle, horaire ; le détail s'affiche au survol. */
function RequestChip({ request, alignEnd, onSelect }: RequestChipProps) {
  const tooltipId = useId();
  const conflict = inConflict(request);

  return (
    <li className="group relative">
      <button
        type="button"
        onClick={() => onSelect(request)}
        aria-label={`${request.association.nom}, ${request.salle.nom}, ${slotRange(request)}`}
        aria-describedby={tooltipId}
        className={chipVariants({ status: request.status, conflict })}
      >
        <span className={cn('flex min-w-0 items-center gap-1 text-caption font-black text-ink', conflict && 'text-danger')}>
          {conflict && <IconWarning className="h-3 w-3 shrink-0" />}
          <span className="truncate">{request.association.nom}</span>
        </span>
        <span className="truncate text-caption text-muted">{request.salle.nom}</span>
        <span className="flex items-center gap-1 text-caption font-bold text-muted">
          <IconClock className="h-3 w-3 shrink-0" />
          {slotRange(request)}
        </span>
      </button>
      <div
        id={tooltipId}
        role="tooltip"
        className={cn(
          'pointer-events-none absolute top-full z-30 mt-1 hidden w-64 space-y-1 rounded-soft bg-ink px-3 py-2.5 text-left text-caption text-white shadow-lg group-hover:block group-focus-within:block',
          alignEnd ? 'right-0' : 'left-0',
        )}
      >
        <p className="text-meta font-black">{request.association.nom}</p>
        {request.motifEvenement && <p className="opacity-90">{request.motifEvenement}</p>}
        <p className="opacity-90">
          {request.salle.nom} · {slotRange(request)}
        </p>
        <p className="font-bold uppercase tracking-label opacity-80">
          {CAMPAIGN_REQUEST_STATUS_LABELS[request.status]}
          {conflict ? ' · en conflit' : ''}
        </p>
      </div>
    </li>
  );
}

/**
 * Vue mensuelle du planning de la campagne : une case par jour, les trois premières demandes en
 * clair puis « +X autres ». Au survol, une info-bulle détaille l'association, l'activité, la
 * salle et le créneau ; un clic ouvre la demande pour l'accepter, la refuser ou la déplacer.
 */
export default function CampaignMonthPlanning({
  requests,
  periodStart,
  day,
  onDayChange,
  onOpenWeek,
  onSelect,
}: CampaignMonthPlanningProps) {
  const titleId = useId();
  const [openDay, setOpenDay] = useState<string | null>(null);

  const month = startOfMonth(day);
  const weeks = monthWeeks(month);
  const byDay = requestsByDay(requests);
  const monthRequests = requests.filter((request) => request.dateDebut?.startsWith(month.slice(0, 7)));
  const conflicts = monthRequests.filter(inConflict).length;
  const today = todayKey();
  const openRequests = openDay ? (byDay.get(openDay) ?? []) : [];

  return (
    <section aria-labelledby={titleId} className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            <button type="button" aria-label="Mois précédent" onClick={() => onDayChange(addMonths(month, -1))} className={planningControlVariants({ shape: 'icon' })}>
              <IconChevronLeft className="h-4 w-4" />
            </button>
            <button type="button" aria-label="Mois suivant" onClick={() => onDayChange(addMonths(month, 1))} className={planningControlVariants({ shape: 'icon' })}>
              <IconChevronRight className="h-4 w-4" />
            </button>
          </div>
          <div className="min-w-0">
            <h3 id={titleId} className="text-body-lg font-black capitalize leading-tight text-ink">
              {monthLabel(month)}
            </h3>
            <p className="text-meta text-muted">
              {monthRequests.length} demande{monthRequests.length > 1 ? 's' : ''}
              {conflicts > 0 && (
                <span className="font-bold text-danger">
                  {' '}· {conflicts} en conflit
                </span>
              )}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {periodStart && (
            <button type="button" onClick={() => onDayChange(periodStart)} className={planningControlVariants()}>
              Début de campagne
            </button>
          )}
          <button type="button" onClick={() => onDayChange(today)} className={planningControlVariants()}>
            Aujourd’hui
          </button>
        </div>
      </div>

      <div className="rounded-card border border-line bg-white">
        <div className="grid grid-cols-7 rounded-t-card border-b border-line bg-paper" aria-hidden="true">
          {WEEKDAYS.map((weekday) => (
            <span key={weekday} className="px-2 py-2 text-label font-bold uppercase tracking-label text-muted">
              <span className="max-lg:hidden">{weekday}</span>
              <span className="lg:hidden">{weekday.slice(0, 3)}</span>
            </span>
          ))}
        </div>

        <ol className="grid grid-cols-7" aria-label={`Demandes de ${monthLabel(month)}`}>
          {weeks.flat().map((cell, index) => {
            const dayRequests = byDay.get(cell.key) ?? [];
            const shown = dayRequests.length > MONTH_MAX_CHIPS ? dayRequests.slice(0, MONTH_MAX_CHIPS - 1) : dayRequests;
            const hidden = dayRequests.length - shown.length;
            const column = index % 7;

            return (
              <li
                key={cell.key}
                aria-label={`${formatDayLabel(cell.key)}, ${dayRequests.length} demande${dayRequests.length > 1 ? 's' : ''}`}
                className={cn(
                  cellVariants({ inMonth: cell.inMonth, weekend: column >= 5 }),
                  column > 0 && 'border-l',
                  index >= 7 && 'border-t',
                )}
              >
                <div className="flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onClick={() => setOpenDay(cell.key)}
                    aria-label={`Voir les demandes du ${formatDayLabel(cell.key)}`}
                    className={dayNumberVariants({ today: cell.key === today, inMonth: cell.inMonth })}
                  >
                    {cell.dayNumber}
                  </button>
                  {dayRequests.length > 0 && (
                    <span className="truncate rounded-pill bg-paper px-2 py-0.5 text-caption font-bold text-muted ring-1 ring-line max-lg:hidden">
                      {dayRequests.length} demande{dayRequests.length > 1 ? 's' : ''}
                    </span>
                  )}
                </div>

                {dayRequests.length > 0 && (
                  <>
                    <ul className="flex flex-col gap-1 max-lg:hidden">
                      {shown.map((request) => (
                        <RequestChip key={request.id} request={request} alignEnd={column >= 4} onSelect={onSelect} />
                      ))}
                      {hidden > 0 && (
                        <li>
                          <button
                            type="button"
                            onClick={() => setOpenDay(cell.key)}
                            className={cn(
                              'w-full rounded-control px-2 py-1 text-left text-caption font-black text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer',
                              dayRequests.slice(shown.length).some(inConflict) && 'text-danger hover:bg-danger/10',
                            )}
                          >
                            +{hidden} autre{hidden > 1 ? 's' : ''}
                          </button>
                        </li>
                      )}
                    </ul>
                    <button
                      type="button"
                      onClick={() => setOpenDay(cell.key)}
                      aria-label={`${dayRequests.length} demande${dayRequests.length > 1 ? 's' : ''} le ${formatDayLabel(cell.key)}`}
                      className="flex flex-wrap gap-1 px-1 lg:hidden"
                    >
                      {dayRequests.slice(0, 6).map((request) => (
                        <span key={request.id} className={mobileDotVariants({ status: request.status })} />
                      ))}
                    </button>
                  </>
                )}
              </li>
            );
          })}
        </ol>
      </div>

      <Dialog
        open={openDay !== null}
        title={openDay ? formatDayLabel(openDay) : ''}
        description={`${openRequests.length} demande${openRequests.length > 1 ? 's' : ''} ce jour-là : ouvrez-en une pour la traiter.`}
        onClose={() => setOpenDay(null)}
      >
        {openRequests.length === 0 ? (
          <p className="py-6 text-center text-body-sm text-muted">Aucune demande ce jour-là.</p>
        ) : (
          <ul className="max-h-planning-viewport divide-y divide-line overflow-y-auto custom-scrollbar">
            {openRequests.map((request) => (
              <li key={request.id}>
                <button
                  type="button"
                  onClick={() => {
                    setOpenDay(null);
                    onSelect(request);
                  }}
                  className="flex w-full cursor-pointer items-center justify-between gap-3 px-1 py-3 text-left hover:bg-paper"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-body-sm font-black text-ink">{request.association.nom}</span>
                    <span className="block truncate text-meta text-muted">
                      {request.salle.nom} · {slotRange(request)}
                      {request.motifEvenement ? ` · ${request.motifEvenement}` : ''}
                    </span>
                  </span>
                  <CampaignRequestStatusBadge status={request.status} conflict={inConflict(request)} className="shrink-0" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {openDay && (
          <button
            type="button"
            onClick={() => {
              onOpenWeek(openDay);
              setOpenDay(null);
            }}
            className={cn(planningControlVariants(), 'mt-4 w-full')}
          >
            Voir la semaine heure par heure
          </button>
        )}
      </Dialog>
    </section>
  );
}
