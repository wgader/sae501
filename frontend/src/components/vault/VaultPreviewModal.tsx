'use client';

import Image from 'next/image';
import Button from '@/components/ui/Button';
import Dialog from '@/components/ui/Dialog';
import { IconDownload } from '@/components/ui/icons';
import type { VaultDocument } from '@/lib/api/vault';
import { formatVaultDate, formatVaultFileSize, getVaultFormatLabel } from './vaultConstants';

interface VaultPreviewModalProps {
  document: VaultDocument;
  url: string;
  isPdf: boolean;
  isDownloading: boolean;
  onDownload: (document: VaultDocument) => void;
  onClose: () => void;
}

function buildDescription(document: VaultDocument): string {
  const parts = [getVaultFormatLabel(document)];
  const size = formatVaultFileSize(document.size);
  if (size) {
    parts.push(size);
  }
  parts.push(`Transmis le ${formatVaultDate(document.updatedAt ?? document.createdAt)}`);
  return parts.join(' · ');
}

export default function VaultPreviewModal({
  document,
  url,
  isPdf,
  isDownloading,
  onDownload,
  onClose,
}: VaultPreviewModalProps) {
  return (
    <Dialog
      open
      size="lg"
      title={document.label}
      description={buildDescription(document)}
      onClose={onClose}
      footer={
        <>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onClose}
            className="normal-case tracking-normal text-body-sm"
          >
            Fermer
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            isLoading={isDownloading}
            leftIcon={<IconDownload className="h-4 w-4" />}
            onClick={() => onDownload(document)}
            className="normal-case tracking-normal text-body-sm"
          >
            Télécharger
          </Button>
        </>
      }
    >
      {isPdf ? (
        <iframe
          src={url}
          title={`Aperçu de ${document.label}`}
          className="h-96 w-full rounded-control border border-line bg-paper"
        />
      ) : (
        <div className="relative min-h-96 rounded-control border border-line bg-paper p-4">
          <Image
            src={url}
            alt={`Aperçu de ${document.label}`}
            fill
            sizes="(max-width: 768px) 100vw, 768px"
            unoptimized
            className="object-contain"
          />
        </div>
      )}
    </Dialog>
  );
}
