import type { VaultDocumentType } from '@/lib/api/vault';

export const VAULT_TYPE_LABELS: Record<VaultDocumentType, string> = {
  ASSURANCE: 'Attestation d\'assurance',
  STATUTS: 'Statuts',
  RECEPISSE: 'Récépissé de déclaration',
  RIB: 'RIB',
  AUTRE: 'Autre',
};

export const VAULT_TYPE_OPTIONS: { value: VaultDocumentType; label: string }[] = [
  { value: 'ASSURANCE', label: 'Attestation d\'assurance' },
  { value: 'STATUTS', label: 'Statuts' },
  { value: 'RECEPISSE', label: 'Récépissé de déclaration en préfecture' },
  { value: 'RIB', label: 'RIB' },
  { value: 'AUTRE', label: 'Autre document' },
];
