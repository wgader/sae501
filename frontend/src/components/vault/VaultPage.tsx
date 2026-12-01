'use client';

import { useState } from 'react';
import { useVault } from '@/hooks/useVault';
import type { VaultDocument, VaultDocumentType } from '@/lib/api/vault';
import VaultDocumentCard from './VaultDocumentCard';
import VaultUploadModal from './VaultUploadModal';
import { IconCoffreFort } from '@/components/ui/icons';

type ModalState =
  | { open: false }
  | { open: true; mode: 'upload' }
  | { open: true; mode: 'renew'; document: VaultDocument };

export default function VaultPage() {
  const { documents, loading, error, upload, renew, remove } = useVault();
  const [modal, setModal] = useState<ModalState>({ open: false });

  const expired = documents.filter((d) => d.status === 'EXPIRED');
  const expiringSoon = documents.filter((d) => d.status === 'EXPIRING_SOON');
  const valid = documents.filter((d) => d.status === 'VALID');

  const handleUpload = async (file: File, documentType: VaultDocumentType, label: string, expiresAt?: string) => {
    await upload({ file, documentType, label, expiresAt });
  };

  const handleRenew = async (file: File | undefined, label: string | undefined, expiresAt?: string | null) => {
    if (modal.open && modal.mode === 'renew') {
      await renew(modal.document.id, { file, label, expiresAt });
    }
  };

  return (
    <div className="flex flex-col gap-6 p-4 md:p-6 lg:p-8 max-w-4xl mx-auto">
      {/* En-tête */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-soft bg-primary/10 text-primary">
            <IconCoffreFort className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-lg font-bold text-ink">Mes documents</h1>
            <p className="text-sm text-muted">Vos pièces administratives récurrentes, centralisées et réutilisables.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setModal({ open: true, mode: 'upload' })}
          className="shrink-0 rounded-control bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary/90 transition-colors cursor-pointer"
        >
          + Déposer
        </button>
      </div>

      {/* Alertes expiration */}
      {expired.length > 0 && (
        <div className="rounded-soft border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger">
          <strong>{expired.length} document{expired.length > 1 ? 's' : ''} expiré{expired.length > 1 ? 's' : ''}</strong>{' '}
          — ces pièces ne peuvent plus être utilisées pour vos démarches. Renouvelez-les.
        </div>
      )}
      {expiringSoon.length > 0 && expired.length === 0 && (
        <div className="rounded-soft border border-warning/30 bg-warning/5 px-4 py-3 text-sm text-warning">
          <strong>{expiringSoon.length} document{expiringSoon.length > 1 ? 's' : ''} expire{expiringSoon.length > 1 ? 'nt' : ''} bientôt</strong>{' '}
          — pensez à les renouveler avant la date d'expiration.
        </div>
      )}

      {/* Contenu */}
      {loading && (
        <div className="flex items-center justify-center py-16 text-muted text-sm">
          Chargement…
        </div>
      )}

      {!loading && error && (
        <div className="rounded-soft border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger">
          {error}
        </div>
      )}

      {!loading && !error && documents.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-soft border border-dashed border-line py-16 text-center">
          <IconCoffreFort className="h-10 w-10 text-muted/40" />
          <p className="text-sm text-muted">Vous n’avez aucun document.</p>
          <button
            type="button"
            onClick={() => setModal({ open: true, mode: 'upload' })}
            className="rounded-control border border-primary/40 bg-primary/5 px-4 py-2 text-sm font-medium text-primary hover:bg-primary/10 transition-colors cursor-pointer"
          >
            Déposer votre premier document
          </button>
        </div>
      )}

      {!loading && !error && documents.length > 0 && (
        <div className="flex flex-col gap-6">
          {expired.length > 0 && (
            <section>
              <h2 className="mb-3 text-sm font-semibold text-danger">Expirés ({expired.length})</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {expired.map((doc) => (
                  <VaultDocumentCard
                    key={doc.id}
                    document={doc}
                    onRenew={(d) => setModal({ open: true, mode: 'renew', document: d })}
                    onDelete={remove}
                  />
                ))}
              </div>
            </section>
          )}

          {expiringSoon.length > 0 && (
            <section>
              <h2 className="mb-3 text-sm font-semibold text-warning">Expire bientôt ({expiringSoon.length})</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {expiringSoon.map((doc) => (
                  <VaultDocumentCard
                    key={doc.id}
                    document={doc}
                    onRenew={(d) => setModal({ open: true, mode: 'renew', document: d })}
                    onDelete={remove}
                  />
                ))}
              </div>
            </section>
          )}

          {valid.length > 0 && (
            <section>
              <h2 className="mb-3 text-sm font-semibold text-success">Valides ({valid.length})</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {valid.map((doc) => (
                  <VaultDocumentCard
                    key={doc.id}
                    document={doc}
                    onRenew={(d) => setModal({ open: true, mode: 'renew', document: d })}
                    onDelete={remove}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Modal */}
      {modal.open && (
        <VaultUploadModal
          mode={modal.mode}
          document={modal.mode === 'renew' ? modal.document : undefined}
          onClose={() => setModal({ open: false })}
          onUpload={handleUpload}
          onRenew={handleRenew}
        />
      )}
    </div>
  );
}
