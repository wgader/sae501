'use client';

import { useEffect, useState } from 'react';
import Button from '@/components/ui/Button';
import ConfirmationModal from '@/components/ui/ConfirmationModal';
import Notice from '@/components/ui/Notice';
import { IconDocuments } from '@/components/ui/icons';
import { useVault } from '@/hooks/useVault';
import {
  downloadVaultDocument,
  fetchVaultDocumentBlob,
  type VaultDocument,
  type VaultDocumentType,
} from '@/lib/api/vault';
import VaultDocumentCard from './VaultDocumentCard';
import VaultPreviewModal from './VaultPreviewModal';
import VaultUploadModal from './VaultUploadModal';
import { isVaultImage, isVaultPdf } from './vaultConstants';

type ModalState =
  | { open: false }
  | { open: true; mode: 'upload' }
  | { open: true; mode: 'renew'; document: VaultDocument };

type PreviewState = {
  document: VaultDocument;
  url: string;
  isPdf: boolean;
};

function formatSharedCount(count: number): string {
  if (count === 0) return 'Aucun document partagé avec la mairie';
  if (count === 1) return '1 document partagé avec la mairie';
  return `${count} documents partagés avec la mairie`;
}

export default function VaultPage() {
  const { documents, loading, error, refresh, upload, renew, remove } = useVault();
  const [modal, setModal] = useState<ModalState>({ open: false });
  const [actionError, setActionError] = useState<string | null>(null);
  const [previewingId, setPreviewingId] = useState<number | null>(null);
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const [deletingDoc, setDeletingDoc] = useState<VaultDocument | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    return () => {
      if (preview) {
        URL.revokeObjectURL(preview.url);
      }
    };
  }, [preview]);

  const expired = documents.filter((d) => d.status === 'EXPIRED');
  const expiringSoon = documents.filter((d) => d.status === 'EXPIRING_SOON');

  const handleUpload = async (
    file: File,
    documentType: VaultDocumentType,
    label: string,
    expiresAt?: string,
  ) => {
    setActionError(null);
    await upload({ file, documentType, label, expiresAt });
  };

  const handleRenew = async (
    file: File | undefined,
    label: string | undefined,
    expiresAt?: string | null,
  ) => {
    if (modal.open && modal.mode === 'renew') {
      setActionError(null);
      await renew(modal.document.id, { file, label, expiresAt });
    }
  };

  const handlePreview = async (doc: VaultDocument) => {
    setActionError(null);

    if (!isVaultPdf(doc) && !isVaultImage(doc)) {
      await handleDownload(doc);
      return;
    }

    setPreviewingId(doc.id);
    try {
      const blob = await fetchVaultDocumentBlob(doc.id);
      const url = URL.createObjectURL(blob);
      setPreview({ document: doc, url, isPdf: isVaultPdf(doc) });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Impossible d’afficher ce document.');
    } finally {
      setPreviewingId(null);
    }
  };

  const handleDownload = async (doc: VaultDocument) => {
    setActionError(null);
    setDownloadingId(doc.id);
    try {
      await downloadVaultDocument(doc.id, doc.originalName ?? doc.label);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Impossible de télécharger ce document.');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleRequestDelete = (doc: VaultDocument) => {
    setModal({ open: false });
    setDeletingDoc(doc);
  };

  const handleConfirmDelete = async () => {
    if (!deletingDoc) return;
    setIsDeleting(true);
    setActionError(null);
    try {
      await remove(deletingDoc.id);
      setDeletingDoc(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Impossible de supprimer ce document.');
    } finally {
      setIsDeleting(false);
    }
  };

  const isEmpty = !loading && !error && documents.length === 0;
  const hasDocuments = !loading && !error && documents.length > 0;

  return (
    <main className="min-h-screen bg-white px-6 py-8 sm:px-10 lg:px-14 lg:py-10">
      <div className="mx-auto max-w-328 space-y-8">
        <header className="border-b border-line pb-6">
          <p className="text-label font-bold uppercase tracking-eyebrow text-primary">
            Mon association
          </p>
          <h1 className="mt-2 text-3xl font-black tracking-display text-ink sm:text-4xl">
            Mes documents
          </h1>
          <p className="mt-2 max-w-2xl text-body-sm text-muted">
            Consultez et mettez à jour les documents transmis à la mairie.
          </p>
        </header>

        {expired.length > 0 && (
          <Notice
            tone="danger"
            title={`${expired.length} document${expired.length > 1 ? 's' : ''} expiré${expired.length > 1 ? 's' : ''}`}
          >
            Ces pièces ne peuvent plus être utilisées pour vos démarches. Cliquez sur « Modifier » pour les renouveler.
          </Notice>
        )}

        {expiringSoon.length > 0 && expired.length === 0 && (
          <Notice
            tone="warning"
            title={`${expiringSoon.length} document${expiringSoon.length > 1 ? 's' : ''} expire${expiringSoon.length > 1 ? 'nt' : ''} bientôt`}
          >
            Pensez à renouveler vos pièces avant leur date d&apos;expiration.
          </Notice>
        )}

        {actionError && <Notice tone="danger">{actionError}</Notice>}

        <section aria-labelledby="vault-documents-heading" className="space-y-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 id="vault-documents-heading" className="text-xl font-bold text-ink sm:text-2xl">
                Documents transmis
              </h2>
              <p className="mt-1 text-body-sm text-muted">
                {formatSharedCount(documents.length)}
              </p>
            </div>

            <Button
              type="button"
              size="md"
              onClick={() => setModal({ open: true, mode: 'upload' })}
              className="h-11 shrink-0 px-5 text-body-sm normal-case tracking-normal"
            >
              Ajouter un document
            </Button>
          </div>

          {loading && (
            <div className="flex flex-col items-center justify-center rounded-soft border border-line bg-white py-16 text-center" role="status">
              <div className="h-8 w-8 animate-spin rounded-pill border-2 border-primary border-t-transparent" />
              <p className="mt-4 text-xs font-bold uppercase tracking-label text-muted">
                Chargement des documents…
              </p>
            </div>
          )}

          {!loading && error && (
            <Notice
              tone="danger"
              title="Impossible de charger vos documents"
              action={
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => void refresh()}
                  className="normal-case tracking-normal text-body-sm"
                >
                  Réessayer
                </Button>
              }
            >
              {error}
            </Notice>
          )}

          {isEmpty && (
            <div className="flex flex-col items-center gap-3 rounded-soft border border-dashed border-line bg-paper/40 px-6 py-14 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft text-primary">
                <IconDocuments className="h-6 w-6" />
              </span>
              <p className="text-body font-bold text-ink">Aucun document transmis</p>
              <p className="max-w-md text-body-sm text-muted">
                Déposez vos pièces administratives récurrentes (statuts, attestation d&apos;assurance, récépissé…) pour les retrouver à tout moment.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setModal({ open: true, mode: 'upload' })}
                className="mt-2 h-10 px-5 text-body-sm normal-case tracking-normal"
              >
                Ajouter un document
              </Button>
            </div>
          )}

          {hasDocuments && (
            <div className="overflow-hidden rounded-soft border border-line bg-white">
              <div className="flex items-center justify-between border-b border-line bg-paper px-5 py-3.5 sm:px-6">
                <p className="text-label font-bold uppercase tracking-label text-primary">
                  Documents transmis · {documents.length}
                </p>
                <p className="hidden text-label font-bold uppercase tracking-label text-primary sm:block">
                  Actions
                </p>
              </div>

              <ul className="divide-y divide-line">
                {documents.map((doc) => (
                  <li key={doc.id}>
                    <VaultDocumentCard
                      document={doc}
                      previewing={previewingId === doc.id}
                      onPreview={(item) => void handlePreview(item)}
                      onEdit={(item) => setModal({ open: true, mode: 'renew', document: item })}
                    />
                  </li>
                ))}
              </ul>
            </div>
          )}

          <p className="text-body-sm text-muted">
            Formats acceptés : PDF, JPG, PNG, WebP · 10 Mo maximum par document
          </p>
        </section>
      </div>

      {modal.open && (
        <VaultUploadModal
          mode={modal.mode}
          document={modal.mode === 'renew' ? modal.document : undefined}
          onClose={() => setModal({ open: false })}
          onUpload={handleUpload}
          onRenew={handleRenew}
          onRequestDelete={handleRequestDelete}
        />
      )}

      {preview && (
        <VaultPreviewModal
          document={preview.document}
          url={preview.url}
          isPdf={preview.isPdf}
          isDownloading={downloadingId === preview.document.id}
          onDownload={(item) => void handleDownload(item)}
          onClose={() => setPreview(null)}
        />
      )}

      {deletingDoc && (
        <ConfirmationModal
          isOpen
          title="Supprimer ce document ?"
          description={`Êtes-vous sûr de vouloir supprimer « ${deletingDoc.label} » de vos documents transmis ? Cette action est irréversible.`}
          confirmLabel="Supprimer"
          cancelLabel="Annuler"
          confirmVariant="danger"
          isLoading={isDeleting}
          onConfirm={() => void handleConfirmDelete()}
          onClose={() => setDeletingDoc(null)}
        />
      )}
    </main>
  );
}
