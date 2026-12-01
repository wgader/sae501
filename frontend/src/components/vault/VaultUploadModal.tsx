'use client';

import { useState, useRef, type FormEvent } from 'react';
import type { VaultDocument, VaultDocumentType } from '@/lib/api/vault';
import { VAULT_TYPE_OPTIONS } from './vaultConstants';

type Mode = 'upload' | 'renew';

type VaultUploadModalProps = {
  mode: Mode;
  document?: VaultDocument;
  onClose: () => void;
  onUpload: (file: File, documentType: VaultDocumentType, label: string, expiresAt?: string) => Promise<void>;
  onRenew: (file: File | undefined, label: string | undefined, expiresAt?: string | null) => Promise<void>;
};

export default function VaultUploadModal({ mode, document, onClose, onUpload, onRenew }: VaultUploadModalProps) {
  const [documentType, setDocumentType] = useState<VaultDocumentType>(document?.documentType ?? 'ASSURANCE');
  const [label, setLabel] = useState(document?.label ?? '');
  const [expiresAt, setExpiresAt] = useState(document?.expiresAt ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const file = fileRef.current?.files?.[0];

    if (mode === 'upload' && !file) {
      setError('Veuillez sélectionner un fichier.');
      return;
    }
    if (!label.trim()) {
      setError('Le libellé est obligatoire.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'upload') {
        await onUpload(file!, documentType, label.trim(), expiresAt || undefined);
      } else {
        await onRenew(file ?? undefined, label.trim() || undefined, expiresAt || null);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Une erreur est survenue.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-soft border border-line bg-white shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-base font-semibold text-ink">
            {mode === 'upload' ? 'Déposer un document' : `Renouveler — ${document?.label}`}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="flex h-7 w-7 items-center justify-center rounded-control text-muted hover:bg-paper cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 p-5">
          {mode === 'upload' && (
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-ink" htmlFor="vault-type">
                Type de document
              </label>
              <select
                id="vault-type"
                value={documentType}
                onChange={(e) => {
                  const val = e.target.value as VaultDocumentType;
                  setDocumentType(val);
                  if (val !== 'AUTRE' && label === '') {
                    setLabel(VAULT_TYPE_OPTIONS.find((o) => o.value === val)?.label ?? '');
                  }
                }}
                className="w-full rounded-control border border-line bg-white px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none"
              >
                {VAULT_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-ink" htmlFor="vault-label">
              Libellé
            </label>
            <input
              id="vault-label"
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              maxLength={255}
              placeholder="Ex. Attestation d'assurance 2026"
              className="w-full rounded-control border border-line bg-white px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-primary focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-ink" htmlFor="vault-expires">
              Date d'expiration{' '}
              <span className="text-xs font-normal text-muted">(optionnelle)</span>
            </label>
            <input
              id="vault-expires"
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="w-full rounded-control border border-line bg-white px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-ink" htmlFor="vault-file">
              Fichier{mode === 'renew' ? ' (optionnel si mise à jour de la date uniquement)' : ''}
            </label>
            <input
              id="vault-file"
              type="file"
              ref={fileRef}
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              required={mode === 'upload'}
              className="w-full rounded-control border border-line bg-white px-3 py-2 text-sm text-ink file:mr-3 file:rounded-control file:border-0 file:bg-paper file:px-3 file:py-1 file:text-xs file:font-medium file:text-ink cursor-pointer"
            />
            <p className="text-xs text-muted">PDF, JPEG, PNG ou WebP — max 10 Mo</p>
          </div>

          {error && (
            <p className="rounded-soft border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger">
              {error}
            </p>
          )}

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-control border border-line bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-paper transition-colors cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 rounded-control bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary/90 transition-colors cursor-pointer disabled:opacity-50"
            >
              {submitting ? 'En cours…' : mode === 'upload' ? 'Déposer' : 'Renouveler'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
