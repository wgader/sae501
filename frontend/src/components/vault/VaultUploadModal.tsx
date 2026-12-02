'use client';

import { useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import Button from '@/components/ui/Button';
import Dialog from '@/components/ui/Dialog';
import { formFieldInputVariants, formFieldLabelVariants } from '@/components/ui/FormField';
import Notice from '@/components/ui/Notice';
import { IconTrash, IconUpload } from '@/components/ui/icons';
import type { VaultDocument, VaultDocumentType } from '@/lib/api/vault';
import { cn } from '@/lib/utils';
import {
  VAULT_ALLOWED_MIME_TYPES,
  VAULT_MAX_FILE_SIZE,
  VAULT_TYPE_OPTIONS,
} from './vaultConstants';

type Mode = 'upload' | 'renew';

type VaultUploadModalProps = {
  mode: Mode;
  document?: VaultDocument;
  onClose: () => void;
  onUpload: (file: File, documentType: VaultDocumentType, label: string, expiresAt?: string) => Promise<void>;
  onRenew: (file: File | undefined, label: string | undefined, expiresAt?: string | null) => Promise<void>;
  onRequestDelete?: (document: VaultDocument) => void;
};

function isAllowedFile(file: File): boolean {
  if (VAULT_ALLOWED_MIME_TYPES.includes(file.type as (typeof VAULT_ALLOWED_MIME_TYPES)[number])) {
    return true;
  }
  return /\.(pdf|jpe?g|png|webp)$/i.test(file.name);
}

export default function VaultUploadModal({
  mode,
  document,
  onClose,
  onUpload,
  onRenew,
  onRequestDelete,
}: VaultUploadModalProps) {
  const formId = useId();
  const typeId = useId();
  const labelId = useId();
  const expiresId = useId();
  const fileId = useId();

  const [documentType, setDocumentType] = useState<VaultDocumentType>(
    document?.documentType ?? 'ASSURANCE',
  );
  const [label, setLabel] = useState(document?.label ?? '');
  const [expiresAt, setExpiresAt] = useState(document?.expiresAt ?? '');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleTypeChange = (nextType: VaultDocumentType) => {
    const previousDefault = VAULT_TYPE_OPTIONS.find((opt) => opt.value === documentType)?.label ?? '';
    setDocumentType(nextType);

    if (nextType !== 'AUTRE' && (label.trim() === '' || label.trim() === previousDefault)) {
      const nextDefault = VAULT_TYPE_OPTIONS.find((opt) => opt.value === nextType)?.label ?? '';
      setLabel(nextDefault);
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = event.target.files?.[0] ?? null;
    if (!file) {
      setSelectedFile(null);
      return;
    }

    if (!isAllowedFile(file)) {
      setError('Format non supporté. Formats acceptés : PDF, JPG, PNG ou WebP.');
      event.target.value = '';
      setSelectedFile(null);
      return;
    }

    if (file.size > VAULT_MAX_FILE_SIZE) {
      setError('Le fichier dépasse la taille maximale autorisée de 10 Mo.');
      event.target.value = '';
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const file = selectedFile ?? fileRef.current?.files?.[0];

    if (mode === 'upload' && !file) {
      setError('Veuillez sélectionner un fichier.');
      return;
    }
    if (!label.trim()) {
      setError('Le libellé du document est obligatoire.');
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

  const isEditMode = mode === 'renew';

  return (
    <Dialog
      open
      size="md"
      title={isEditMode ? 'Modifier le document' : 'Ajouter un document'}
      description={
        isEditMode
          ? document?.label
          : 'Transmettez une pièce justificative à la mairie pour vos démarches.'
      }
      onClose={onClose}
      footer={
        <div
          className={cn(
            'flex w-full flex-col-reverse gap-3 sm:flex-row sm:items-center',
            isEditMode && document && onRequestDelete ? 'sm:justify-between' : 'sm:justify-end',
          )}
        >
          {isEditMode && document && onRequestDelete && (
            <Button
              type="button"
              variant="danger"
              size="sm"
              disabled={submitting}
              leftIcon={<IconTrash className="h-4 w-4" />}
              onClick={() => onRequestDelete(document)}
              className="normal-case tracking-normal text-body-sm"
            >
              Supprimer
            </Button>
          )}

          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={submitting}
              onClick={onClose}
              className="normal-case tracking-normal text-body-sm"
            >
              Annuler
            </Button>
            <Button
              type="submit"
              form={formId}
              variant="primary"
              size="sm"
              isLoading={submitting}
              leftIcon={!isEditMode ? <IconUpload className="h-4 w-4" /> : undefined}
              className="normal-case tracking-normal text-body-sm"
            >
              {isEditMode ? 'Enregistrer' : 'Ajouter le document'}
            </Button>
          </div>
        </div>
      }
    >
      <form id={formId} onSubmit={(event) => void handleSubmit(event)} className="flex flex-col gap-5" noValidate>
        {!isEditMode && (
          <label htmlFor={typeId} className={formFieldLabelVariants()}>
            <span>Type de document *</span>
            <select
              id={typeId}
              value={documentType}
              onChange={(event) => handleTypeChange(event.target.value as VaultDocumentType)}
              className={cn(formFieldInputVariants(), 'w-full')}
            >
              {VAULT_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
        )}

        <label htmlFor={labelId} className={formFieldLabelVariants()}>
          <span>Libellé *</span>
          <input
            id={labelId}
            type="text"
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            maxLength={255}
            required
            placeholder="Ex. Statuts de l'association"
            className={cn(formFieldInputVariants(), 'w-full')}
          />
        </label>

        <label htmlFor={expiresId} className={formFieldLabelVariants()}>
          <span>
            Date d&apos;expiration{' '}
            <span className="font-normal normal-case tracking-normal text-muted">(optionnelle)</span>
          </span>
          <input
            id={expiresId}
            type="date"
            value={expiresAt}
            onChange={(event) => setExpiresAt(event.target.value)}
            className={cn(formFieldInputVariants(), 'w-full')}
          />
        </label>

        <div className="flex flex-col gap-2">
          <label htmlFor={fileId} className={formFieldLabelVariants()}>
            <span>
              {isEditMode ? 'Remplacer le fichier ' : 'Fichier *'}
              {isEditMode && (
                <span className="font-normal normal-case tracking-normal text-muted">(optionnel)</span>
              )}
            </span>
          </label>
          <input
            id={fileId}
            type="file"
            ref={fileRef}
            accept=".pdf,.jpg,.jpeg,.png,.webp"
            required={!isEditMode}
            onChange={handleFileChange}
            className={cn(
              formFieldInputVariants(),
              'w-full cursor-pointer py-2.5 file:mr-3 file:cursor-pointer file:rounded-control file:border-0 file:bg-primary-soft file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-primary hover:file:bg-primary-soft/80',
            )}
          />
          {isEditMode && document?.originalName && !selectedFile && (
            <p className="text-xs text-muted">Fichier actuel : {document.originalName}</p>
          )}
          <p className="text-xs text-muted">Formats acceptés : PDF, JPG, PNG, WebP · 10 Mo maximum</p>
        </div>

        {error && <Notice tone="danger">{error}</Notice>}
      </form>
    </Dialog>
  );
}
