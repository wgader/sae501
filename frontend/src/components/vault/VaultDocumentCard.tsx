'use client';

import { useState } from 'react';
import type { VaultDocument } from '@/lib/api/vault';
import { downloadVaultDocument } from '@/lib/api/vault';
import VaultStatusBadge from './VaultStatusBadge';
import { VAULT_TYPE_LABELS } from './vaultConstants';

type VaultDocumentCardProps = {
  document: VaultDocument;
  onRenew: (document: VaultDocument) => void;
  onDelete: (id: number) => Promise<void>;
};

function formatFileSize(bytes: number | null): string {
  if (bytes === null) return '';
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
}

export default function VaultDocumentCard({ document, onRenew, onDelete }: VaultDocumentCardProps) {
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!confirm(`Supprimer le document « ${document.label} » ? Cette action est irréversible.`)) return;
    setDeleting(true);
    try {
      await onDelete(document.id);
    } finally {
      setDeleting(false);
    }
  };

  const isExpired = document.status === 'EXPIRED';

  return (
    <article className={`flex flex-col gap-3 rounded-soft border p-4 bg-white ${isExpired ? 'border-danger/30' : 'border-line'}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-ink">{document.label}</p>
          <p className="text-xs text-muted mt-0.5">{VAULT_TYPE_LABELS[document.documentType]}</p>
        </div>
        <VaultStatusBadge status={document.status} />
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-muted">
        <dt>Expiration</dt>
        <dd className="text-ink font-medium">{formatDate(document.expiresAt)}</dd>
        <dt>Déposé le</dt>
        <dd className="text-ink">{formatDate(document.createdAt)}</dd>
        {document.originalName && (
          <>
            <dt>Fichier</dt>
            <dd className="truncate text-ink">{document.originalName}</dd>
          </>
        )}
        {document.size !== null && (
          <>
            <dt>Taille</dt>
            <dd className="text-ink">{formatFileSize(document.size)}</dd>
          </>
        )}
      </dl>

      <div className="flex gap-2 pt-1 border-t border-line">
        <button
          type="button"
          onClick={() => downloadVaultDocument(document.id, document.originalName)}
          className="flex-1 rounded-control border border-line bg-white px-3 py-1.5 text-xs font-medium text-ink hover:bg-paper transition-colors cursor-pointer"
        >
          Télécharger
        </button>
        <button
          type="button"
          onClick={() => onRenew(document)}
          className="flex-1 rounded-control border border-primary/40 bg-primary/5 px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/10 transition-colors cursor-pointer"
        >
          Renouveler
        </button>
        <button
          type="button"
          onClick={handleDelete}
          disabled={deleting}
          className="rounded-control border border-danger/30 bg-danger/5 px-3 py-1.5 text-xs font-medium text-danger hover:bg-danger/10 transition-colors cursor-pointer disabled:opacity-50"
        >
          {deleting ? '…' : 'Supprimer'}
        </button>
      </div>
    </article>
  );
}
