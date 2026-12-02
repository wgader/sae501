import type { VaultDocument, VaultDocumentType } from '@/lib/api/vault';

export const VAULT_MAX_FILE_SIZE = 10 * 1024 * 1024;

export const VAULT_ALLOWED_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const VAULT_TYPE_LABELS: Record<VaultDocumentType, string> = {
  ASSURANCE: 'Attestation d’assurance',
  STATUTS: 'Statuts',
  RECEPISSE: 'Récépissé de déclaration',
  RIB: 'RIB',
  AUTRE: 'Autre',
};

export const VAULT_TYPE_OPTIONS: { value: VaultDocumentType; label: string }[] = [
  { value: 'ASSURANCE', label: 'Attestation d’assurance' },
  { value: 'STATUTS', label: 'Statuts' },
  { value: 'RECEPISSE', label: 'Récépissé de déclaration en préfecture' },
  { value: 'RIB', label: 'RIB' },
  { value: 'AUTRE', label: 'Autre document' },
];

export function formatVaultFileSize(bytes: number | null): string {
  if (bytes === null || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} Mo`;
}

export function formatVaultDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function isVaultPdf(document: VaultDocument): boolean {
  return Boolean(
    document.mimeType?.includes('pdf') ||
      document.originalName?.toLowerCase().endsWith('.pdf'),
  );
}

export function isVaultImage(document: VaultDocument): boolean {
  return Boolean(
    document.mimeType?.startsWith('image/') ||
      /\.(jpe?g|png|webp|gif)$/i.test(document.originalName ?? ''),
  );
}

export function getVaultFormatLabel(document: VaultDocument): string {
  if (isVaultPdf(document)) return 'PDF';

  const mimeSubtype = document.mimeType?.split('/')[1]?.toUpperCase();
  if (mimeSubtype === 'JPEG') return 'JPG';
  if (mimeSubtype) return mimeSubtype;

  const extension = document.originalName?.split('.').pop()?.toUpperCase();
  if (extension === 'JPEG') return 'JPG';
  if (extension) return extension;

  return 'DOC';
}
