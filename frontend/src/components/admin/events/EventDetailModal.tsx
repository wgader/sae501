'use client';

import type { ExternalEvent, ExternalEventFile } from '@/lib/api';
import Button from '@/components/ui/Button';

interface EventDetailModalProps {
  event: ExternalEvent;
  isLoading: boolean;
  detailError: string | null;
  downloadingFileId: number | null;
  isExportingPdf: boolean;
  onClose: () => void;
  onDownload: (file: ExternalEventFile) => void;
  onExportPdf: () => void;
}

function formatDate(value: string, withTime = false): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date inconnue';
  return date.toLocaleDateString('fr-FR', withTime
    ? { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }
    : { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

export default function EventDetailModal({
  event,
  isLoading,
  detailError,
  downloadingFileId,
  isExportingPdf,
  onClose,
  onDownload,
  onExportPdf,
}: EventDetailModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs" role="dialog" aria-modal="true" aria-labelledby="event-modal-title" onMouseDown={(mouseEvent) => { if (mouseEvent.target === mouseEvent.currentTarget) onClose(); }}>
      <section className="max-h-screen w-full max-w-2xl overflow-y-auto rounded-card bg-white shadow-2xl">
        <header className="flex items-start justify-between border-b border-line px-6 py-5 sm:px-8">
          <div><p className="text-xs font-bold uppercase tracking-widest text-primary">Fiche événement · #{event.id}</p><h2 id="event-modal-title" className="mt-2 text-xl font-black text-ink">{event.title}</h2></div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" isLoading={isExportingPdf} onClick={onExportPdf}>
              Exporter en PDF
            </Button>
            <button type="button" onClick={onClose} aria-label="Fermer la fiche" className="rounded-lg p-2 text-muted transition hover:bg-paper hover:text-ink">×</button>
          </div>
        </header>
        <div className="space-y-6 px-6 py-6 sm:px-8">
          <div className="flex justify-end"><span className="text-xs text-muted">Déclaré le {formatDate(event.created_at)}</span></div>
          <dl className="grid gap-4 rounded-2xl bg-paper p-5 sm:grid-cols-2">
            <div><dt className="text-xs text-muted">Type de manifestation</dt><dd className="mt-1 text-sm font-bold">{event.event_type}</dd></div>
            <div><dt className="text-xs text-muted">Lieu</dt><dd className="mt-1 text-sm font-bold">{event.location}</dd></div>
            <div><dt className="text-xs text-muted">Début</dt><dd className="mt-1 text-sm font-bold">{formatDate(event.start_date, true)}</dd></div>
            <div><dt className="text-xs text-muted">Fin</dt><dd className="mt-1 text-sm font-bold">{formatDate(event.end_time, true)}</dd></div>
            <div><dt className="text-xs text-muted">Association</dt><dd className="mt-1 text-sm font-bold">Association #{event.asso_id}</dd></div>
          </dl>
          <div>
            <div className="flex items-center justify-between gap-3"><h3 className="text-sm font-black uppercase tracking-wider text-ink">Pièces jointes</h3><span className="text-xs text-muted">{event.files?.length ?? 0} document(s)</span></div>
            {isLoading ? <p className="mt-4 rounded-xl border border-line p-4 text-sm text-muted">Chargement des pièces...</p> : event.files?.length ? <ul className="mt-3 space-y-2">{event.files.map((file) => <li key={file.id} className="flex items-center justify-between gap-3 rounded-xl border border-line p-3"><span className="min-w-0"><span className="block truncate text-sm font-bold text-ink">{file.original_name}</span><span className="text-xs text-muted">{formatFileSize(file.file_size)}</span></span><button type="button" onClick={() => onDownload(file)} disabled={downloadingFileId === file.id} className="shrink-0 rounded-lg border border-primary px-3 py-2 text-xs font-bold text-primary disabled:cursor-wait disabled:opacity-50">{downloadingFileId === file.id ? '...' : 'Télécharger'}</button></li>)}</ul> : <p className="mt-3 rounded-xl border border-dashed border-line p-4 text-sm text-muted">Aucun document joint à ce dossier.</p>}
          </div>
          {detailError && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-xs font-semibold text-danger">{detailError}</p>}
        </div>
      </section>
    </div>
  );
}
