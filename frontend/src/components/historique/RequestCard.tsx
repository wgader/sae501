import type { HTMLAttributes } from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import type { AssociationRequestSummary } from '@/lib/api';
import RequestStatusBadge from './RequestStatusBadge';
import RequestTypeBadge from './RequestTypeBadge';

export interface RequestCardProps extends HTMLAttributes<HTMLElement> {
  request: AssociationRequestSummary;
  /** Page de détail : toute la carte y mène. */
  href: string;
}

export function formatDate(dateString: string | undefined): string {
  if (!dateString) return '—';
  try {
    const d = new Date(dateString);
    return new Intl.DateTimeFormat('fr-FR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(d);
  } catch {
    return dateString;
  }
}

export default function RequestCard({
  request,
  href,
  className,
  ...props
}: RequestCardProps) {
  const depositDate = formatDate(request.keyDates?.depot || request.createdAt);

  return (
    <Link
      href={href}
      aria-label={`Consulter le détail de la demande : ${request.intitule}`}
      className="group block rounded-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <article
        className={cn(
          'flex flex-col justify-between gap-4 rounded-soft border border-line bg-white p-5 transition-all duration-200 group-hover:border-primary/40 group-hover:shadow-card md:flex-row md:items-center',
          className,
        )}
        {...props}
      >
        <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
          <div className="shrink-0">
            <RequestTypeBadge requestType={request.type} label={request.typeLabel} />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="truncate text-sm font-bold uppercase text-ink transition-colors group-hover:text-primary">
              {request.intitule}
            </h3>
            <p className="mt-0.5 truncate text-caption text-muted">
              {depositDate}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-between gap-4 border-t border-line/50 pt-3 md:border-t-0 md:pt-0">
          {request.type !== 'evenement' && request.statut && (
            <div className="shrink-0">
              <RequestStatusBadge statusLabel={request.statut} />
            </div>
          )}

          <svg
            className="h-7 w-7 text-ink transition-transform duration-200 group-hover:translate-x-1 group-hover:text-primary"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="2.5"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </div>
      </article>
    </Link>
  );
}
