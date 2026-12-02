'use client';

import type { ExternalEvent } from '@/lib/api';
import AdminEmptyState from '@/components/admin/AdminEmptyState';
import AdminLoadingState from '@/components/admin/AdminLoadingState';

interface EventListProps {
  events: ExternalEvent[];
  loading: boolean;
  onOpen: (event: ExternalEvent) => void;
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date inconnue';
  return date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function EventList({ events, loading, onOpen }: EventListProps) {
  if (loading) {
    return <AdminLoadingState label="Chargement des événements..." />;
  }

  if (events.length === 0) {
    return <AdminEmptyState title="Aucun événement trouvé" description="Modifiez vos filtres ou votre recherche." />;
  }

  return (
    <div className="overflow-hidden rounded-card border border-line bg-white shadow-xs">
      <div className="hidden grid-cols-3 gap-5 border-b border-line bg-paper px-6 py-3 text-xs font-bold uppercase tracking-wider text-muted md:grid">
        <span>Manifestation</span>
        <span>Date</span>
        <span className="text-right">Action</span>
      </div>
      <ul className="divide-y divide-line">
        {events.map((event) => (
          <li key={event.id}>
            <button
              type="button"
              onClick={() => onOpen(event)}
              aria-label={`Voir le dossier de l’événement ${event.title}`}
              className="group grid w-full cursor-pointer gap-4 px-5 py-5 text-left transition-colors hover:bg-paper focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary md:grid-cols-3 md:items-center md:gap-5 md:px-6"
            >
              <span className="min-w-0">
                <span className="block truncate font-bold text-ink">{event.title}</span>
                <span className="mt-1 block truncate text-xs text-muted">{event.event_type} · {event.location}</span>
              </span>
              <span>
                <span className="block text-sm font-semibold text-ink">{formatDate(event.start_date)}</span>
                <span className="mt-1 block text-xs text-muted">Dossier #{event.id}</span>
              </span>
              <span className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition group-hover:opacity-90">
                Voir les pièces
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
