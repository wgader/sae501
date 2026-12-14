'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import AdminLayout from '@/components/admin/AdminLayout';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import EventDetailModal from '@/components/admin/events/EventDetailModal';
import EventFilters, { type EventPeriodFilter } from '@/components/admin/events/EventFilters';
import EventList from '@/components/admin/events/EventList';
import Notice from '@/components/ui/Notice';
import {
  downloadExternalEventFile,
  downloadExternalEventDossierPdf,
  getExternalEvent,
  getExternalEvents,
  type ExternalEvent,
  type ExternalEventFile,
} from '@/lib/api';
import { logger } from '@/lib/logger';

export default function AdminEvenementsPage() {
  return (
    <AdminLayout>
      <Suspense fallback={<section className="mx-auto max-w-328" aria-busy="true" />}>
        <AdminEvenementsContent />
      </Suspense>
    </AdminLayout>
  );
}

function AdminEvenementsContent() {
  const searchParams = useSearchParams();
  const searchTerm = searchParams.get('search') ?? '';
  const [events, setEvents] = useState<ExternalEvent[]>([]);
  const [periodFilter, setPeriodFilter] = useState<EventPeriodFilter>('CURRENT');
  const [currentTime] = useState(() => Date.now());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<ExternalEvent | null>(null);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [downloadingFileId, setDownloadingFileId] = useState<number | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  useEffect(() => {
    let active = true;
    getExternalEvents(1, 50)
      .then((result) => { if (active) setEvents(result.items); })
      .catch((requestError: unknown) => { if (active) setError(requestError instanceof Error ? requestError.message : 'Impossible de charger les événements.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!selectedEvent) return;
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setSelectedEvent(null);
    }
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [selectedEvent]);

  const filteredEvents = useMemo(() => {
    const query = searchTerm.trim().toLocaleLowerCase('fr-FR');
    const getTime = (value: string) => new Date(value).getTime();
    const matchesPeriod = (event: ExternalEvent) => {
      const start = getTime(event.start_date);
      const end = getTime(event.end_time);
      if (Number.isNaN(start) || Number.isNaN(end)) return false;
      if (periodFilter === 'CURRENT') return start <= currentTime && end >= currentTime;
      if (periodFilter === 'FUTURE') return start > currentTime;
      return end < currentTime;
    };

    return events
      .filter((event) => {
      const matchesSearch = !query || [event.title, event.location, event.event_type]
        .some((value) => value.toLocaleLowerCase('fr-FR').includes(query));
      return matchesPeriod(event) && matchesSearch;
      })
      .sort((first, second) => {
        const firstDate = periodFilter === 'PAST' ? getTime(first.end_time) : getTime(first.start_date);
        const secondDate = periodFilter === 'PAST' ? getTime(second.end_time) : getTime(second.start_date);
        return periodFilter === 'PAST' ? secondDate - firstDate : firstDate - secondDate;
      });
  }, [currentTime, events, periodFilter, searchTerm]);

  async function openEvent(event: ExternalEvent) {
    setSelectedEvent(event);
    setDetailError(null);
    setIsDetailLoading(true);
    try {
      setSelectedEvent(await getExternalEvent(event.id));
    } catch (requestError: unknown) {
      setDetailError(requestError instanceof Error ? requestError.message : 'Impossible de charger le dossier.');
    } finally {
      setIsDetailLoading(false);
    }
  }

  async function handleDownload(file: ExternalEventFile) {
    setDownloadingFileId(file.id);
    setDetailError(null);
    try {
      await downloadExternalEventFile(file.id, file.original_name);
    } catch (requestError: unknown) {
      setDetailError(requestError instanceof Error ? requestError.message : 'Impossible de télécharger le fichier.');
    } finally {
      setDownloadingFileId(null);
    }
  }

  async function handleExportPdf() {
    if (!selectedEvent) return;
    setIsExportingPdf(true);
    setDetailError(null);
    try {
      await downloadExternalEventDossierPdf(selectedEvent.id);
    } catch (requestError: unknown) {
      logger.error('Export PDF de la déclaration impossible', requestError);
      setDetailError(requestError instanceof Error ? requestError.message : 'Impossible d’exporter le dossier en PDF.');
    } finally {
      setIsExportingPdf(false);
    }
  }

  return (
    <section className="mx-auto max-w-328 space-y-8">
      <AdminPageHeader
        title="Événements extérieurs"
        description="Consultez les manifestations déclarées par les associations et leurs justificatifs."
      >
        <EventFilters
          periodFilter={periodFilter}
          onPeriodChange={setPeriodFilter}
        />
      </AdminPageHeader>
      {error && <Notice tone="danger">{error}</Notice>}
      <EventList events={filteredEvents} loading={loading} onOpen={openEvent} />
      {selectedEvent && (
        <EventDetailModal
          event={selectedEvent}
          isLoading={isDetailLoading}
          detailError={detailError}
          downloadingFileId={downloadingFileId}
          isExportingPdf={isExportingPdf}
          onClose={() => setSelectedEvent(null)}
          onDownload={handleDownload}
          onExportPdf={() => void handleExportPdf()}
        />
      )}
    </section>
  );
}
