'use client';

import Button from '@/components/ui/Button';
import type { VaultDocument } from '@/lib/api/vault';
import VaultStatusBadge from './VaultStatusBadge';
import {
  formatVaultDate,
  formatVaultFileSize,
  getVaultFormatLabel,
} from './vaultConstants';

interface VaultDocumentCardProps {
  document: VaultDocument;
  onPreview: (document: VaultDocument) => void;
  onEdit: (document: VaultDocument) => void;
  previewing?: boolean;
}

function buildMetaLine(document: VaultDocument): string {
  const parts = [getVaultFormatLabel(document)];
  const size = formatVaultFileSize(document.size);
  if (size) {
    parts.push(size);
  }
  parts.push(`Transmis le ${formatVaultDate(document.updatedAt ?? document.createdAt)}`);
  if (document.expiresAt) {
    parts.push(`Expire le ${formatVaultDate(document.expiresAt)}`);
  }
  return parts.join(' · ');
}

export default function VaultDocumentCard({
  document,
  onPreview,
  onEdit,
  previewing = false,
}: VaultDocumentCardProps) {
  const showStatusBadge = document.status !== 'VALID';
  const metaLine = buildMetaLine(document);

  return (
    <article className="flex flex-col gap-4 px-5 py-5 transition-colors hover:bg-paper/40 sm:flex-row sm:items-center sm:justify-between sm:px-6">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2.5">
          <h3 className="truncate text-body font-bold text-ink">{document.label}</h3>
          {showStatusBadge && <VaultStatusBadge status={document.status} />}
        </div>
        <p className="mt-1 text-body-sm text-muted">{metaLine}</p>
      </div>

      <div className="flex shrink-0 items-center gap-2.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          isLoading={previewing}
          onClick={() => onPreview(document)}
          aria-label={`Voir ${document.label}`}
          className="h-10 px-5 text-body-sm normal-case tracking-normal"
        >
          Voir
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onEdit(document)}
          aria-label={`Modifier ${document.label}`}
          className="h-10 px-5 text-body-sm normal-case tracking-normal"
        >
          Modifier
        </Button>
      </div>
    </article>
  );
}
