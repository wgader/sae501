'use client';

import { useId, useState, type ChangeEvent } from 'react';
import Link from 'next/link';
import {
  fetchVaultDocumentBlob,
  getVaultDocuments,
  type VaultDocument,
} from '@/lib/api/vault';
import { cn } from '@/lib/utils';
import VaultStatusBadge from './VaultStatusBadge';
import {
  formatVaultDate,
  formatVaultFileSize,
  getVaultFormatLabel,
  VAULT_TYPE_LABELS,
} from './vaultConstants';

type SelectorMode = 'upload' | 'vault';

interface VaultDocumentSelectorProps {
  /** Appelé lorsqu'un fichier (local ou issu du coffre-fort) est prêt. */
  onFileSelect: (file: File | null) => void;
  /** Types MIME / extensions acceptés pour le téléversement local. */
  accept?: string;
  /** Autorise la sélection de plusieurs fichiers en mode téléversement local. */
  multiple?: boolean;
  /** Appelé en mode multiple lorsqu'un ou plusieurs fichiers locaux sont choisis. */
  onMultipleFilesSelect?: (files: File[]) => void;
  /** Libellé affiché au-dessus du sélecteur. */
  label?: string;
  /** Texte d'aide affiché sous le sélecteur. */
  hint?: string;
  /** Clé pour réinitialiser l'input fichier après soumission. */
  resetKey?: number;
  className?: string;
}

export default function VaultDocumentSelector({
  onFileSelect,
  accept = '.pdf,.jpg,.jpeg,.png,.webp',
  multiple = false,
  onMultipleFilesSelect,
  label,
  hint,
  resetKey = 0,
  className,
}: VaultDocumentSelectorProps) {
  const inputId = useId();
  const [mode, setMode] = useState<SelectorMode>('upload');
  const [documents, setDocuments] = useState<VaultDocument[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [selectedDocId, setSelectedDocId] = useState<number | null>(null);
  const [isFetchingBlob, setIsFetchingBlob] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [lastResetKey, setLastResetKey] = useState(resetKey);

  // Le formulaire parent vide sa sélection : on oublie le document choisi (ajustement pendant le rendu).
  if (resetKey !== lastResetKey) {
    setLastResetKey(resetKey);
    setSelectedDocId(null);
  }

  // Le coffre-fort n’est chargé qu’à la première ouverture de l’onglet, depuis l’action de l’utilisateur.
  const loadDocuments = () => {
    if (hasLoaded || isLoading) return;
    setIsLoading(true);
    setLoadError('');

    getVaultDocuments()
      .then((data) => {
        setDocuments(data);
        setHasLoaded(true);
      })
      .catch(() => setLoadError('Impossible de charger votre coffre-fort.'))
      .finally(() => setIsLoading(false));
  };

  const handleModeChange = (nextMode: SelectorMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    setSelectedDocId(null);
    onFileSelect(null);
    if (nextMode === 'vault') loadDocuments();
  };

  const handleLocalFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) {
      onFileSelect(null);
      return;
    }

    if (multiple && onMultipleFilesSelect) {
      onMultipleFilesSelect(Array.from(fileList));
      event.target.value = '';
      return;
    }

    onFileSelect(fileList[0] ?? null);
  };

  const handleVaultSelect = async (doc: VaultDocument) => {
    if (doc.status === 'EXPIRED' || isFetchingBlob) return;

    setSelectedDocId(doc.id);
    setIsFetchingBlob(true);
    setLoadError('');

    try {
      const blob = await fetchVaultDocumentBlob(doc.id);
      const fileName = doc.originalName ?? `${doc.label}.pdf`;
      const file = new File([blob], fileName, {
        type: doc.mimeType ?? (blob.type || 'application/pdf'),
      });

      if (multiple && onMultipleFilesSelect) {
        onMultipleFilesSelect([file]);
      } else {
        onFileSelect(file);
      }
    } catch {
      setSelectedDocId(null);
      setLoadError('Impossible de récupérer ce document depuis le coffre-fort.');
      onFileSelect(null);
    } finally {
      setIsFetchingBlob(false);
    }
  };

  return (
    <div className={cn('space-y-3', className)}>
      {label && (
        <span className="block text-xs font-bold uppercase tracking-wider text-muted">
          {label}
        </span>
      )}

      <div
        role="tablist"
        aria-label="Source du document"
        className="inline-flex rounded-control border border-line bg-paper p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'upload'}
          onClick={() => handleModeChange('upload')}
          className={cn(
            'rounded-lg px-3 py-1.5 text-xs font-bold transition',
            mode === 'upload'
              ? 'bg-white text-primary shadow-sm'
              : 'text-muted hover:text-ink',
          )}
        >
          Téléverser un nouveau fichier
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'vault'}
          onClick={() => handleModeChange('vault')}
          className={cn(
            'rounded-lg px-3 py-1.5 text-xs font-bold transition',
            mode === 'vault'
              ? 'bg-white text-primary shadow-sm'
              : 'text-muted hover:text-ink',
          )}
        >
          Choisir dans mon coffre-fort
        </button>
      </div>

      {mode === 'upload' ? (
        <div>
          <input
            key={resetKey}
            id={inputId}
            type="file"
            accept={accept}
            multiple={multiple}
            onChange={handleLocalFileChange}
            className="block w-full cursor-pointer text-xs text-muted file:mr-3 file:cursor-pointer file:rounded-control file:border-0 file:bg-paper file:px-3 file:py-2 file:text-xs file:font-bold file:text-ink hover:file:bg-line/60"
          />
          {hint && <p className="mt-1.5 text-caption text-muted">{hint}</p>}
        </div>
      ) : (
        <div className="space-y-2 rounded-soft border border-line bg-paper/40 p-3">
          {isLoading && (
            <p className="text-xs text-muted">Chargement de votre coffre-fort…</p>
          )}

          {loadError && (
            <p role="alert" className="text-xs font-semibold text-danger">
              {loadError}
            </p>
          )}

          {!isLoading && !loadError && documents.length === 0 && (
            <div className="text-xs text-muted">
              Votre coffre-fort ne contient aucun document.{' '}
              <Link href="/coffre-fort" className="font-bold text-primary underline">
                Accéder au coffre-fort
              </Link>
            </div>
          )}

          {!isLoading && documents.length > 0 && (
            <ul className="max-h-60 space-y-2 overflow-y-auto pr-1">
              {documents.map((doc) => {
                const isExpired = doc.status === 'EXPIRED';
                const isSelected = selectedDocId === doc.id;
                const format = getVaultFormatLabel(doc);
                const size = formatVaultFileSize(doc.size);

                return (
                  <li key={doc.id}>
                    <button
                      type="button"
                      disabled={isExpired || isFetchingBlob}
                      aria-disabled={isExpired}
                      title={
                        isExpired
                          ? 'Document expiré — veuillez le renouveler dans votre coffre-fort'
                          : undefined
                      }
                      onClick={() => void handleVaultSelect(doc)}
                      className={cn(
                        'flex w-full items-center justify-between gap-3 rounded-control border px-3 py-2.5 text-left transition',
                        isExpired
                          ? 'cursor-not-allowed border-line/60 bg-paper/70 opacity-55'
                          : isSelected
                            ? 'border-primary bg-primary-soft/40 ring-1 ring-primary'
                            : 'border-line bg-white hover:border-primary/50',
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-xs font-bold text-ink">
                            {doc.label}
                          </span>
                          <VaultStatusBadge status={doc.status} />
                        </div>
                        <p className="mt-0.5 truncate text-caption text-muted">
                          {VAULT_TYPE_LABELS[doc.documentType]}
                          {format ? ` · ${format}` : ''}
                          {size ? ` · ${size}` : ''}
                          {doc.expiresAt ? ` · Expire le ${formatVaultDate(doc.expiresAt)}` : ''}
                        </p>
                        {isExpired && (
                          <p className="mt-1 text-caption font-semibold text-danger">
                            Expiré — à renouveler dans le coffre-fort
                          </p>
                        )}
                      </div>
                      {isSelected && (
                        <span className="shrink-0 text-xs font-bold text-primary">
                          {isFetchingBlob ? 'Chargement…' : 'Sélectionné'}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
