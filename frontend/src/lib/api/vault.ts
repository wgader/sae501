import { accountRequest, apiFetch, ApiError, downloadPrivateDocument, requestBlob } from './client';

export type VaultDocumentType = 'ASSURANCE' | 'STATUTS' | 'RECEPISSE' | 'RIB' | 'AUTRE';
export type VaultDocumentStatus = 'VALID' | 'EXPIRING_SOON' | 'EXPIRED';

export type VaultDocument = {
  id: number;
  documentType: VaultDocumentType;
  label: string;
  status: VaultDocumentStatus;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string | null;
  originalName: string | null;
  mimeType: string | null;
  size: number | null;
};

export type VaultUploadInput = {
  file: File;
  documentType: VaultDocumentType;
  label: string;
  expiresAt?: string;
};

export type VaultRenewInput = {
  file?: File;
  label?: string;
  expiresAt?: string | null;
};

export function getVaultDocuments(): Promise<VaultDocument[]> {
  return accountRequest<VaultDocument[]>(
    '/api/associations/me/vault',
    {},
    'Impossible de récupérer vos documents.',
  );
}

export function getUsableVaultDocuments(): Promise<VaultDocument[]> {
  return accountRequest<VaultDocument[]>(
    '/api/associations/me/vault/usable',
    {},
    'Impossible de récupérer vos documents.',
  );
}

export async function uploadVaultDocument(input: VaultUploadInput): Promise<VaultDocument> {
  const form = new FormData();
  form.append('file', input.file);
  form.append('documentType', input.documentType);
  form.append('label', input.label);
  if (input.expiresAt) {
    form.append('expiresAt', input.expiresAt);
  }

  const response = await apiFetch('/api/associations/me/vault', {
    method: 'POST',
    body: form,
    credentials: 'include',
  });

  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new ApiError(
      typeof data?.message === 'string' ? data.message : 'Impossible de déposer le document.',
      response.status,
      data,
    );
  }

  return response.json() as Promise<VaultDocument>;
}

export async function renewVaultDocument(id: number, input: VaultRenewInput): Promise<VaultDocument> {
  const form = new FormData();
  if (input.file) form.append('file', input.file);
  if (input.label) form.append('label', input.label);
  if (input.expiresAt !== undefined) {
    form.append('expiresAt', input.expiresAt ?? '');
  }

  const response = await apiFetch(`/api/associations/me/vault/${id}`, {
    method: 'POST',
    body: form,
    credentials: 'include',
  });

  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new ApiError(
      typeof data?.message === 'string' ? data.message : 'Impossible de renouveler le document.',
      response.status,
      data,
    );
  }

  return response.json() as Promise<VaultDocument>;
}

export async function deleteVaultDocument(id: number): Promise<void> {
  const response = await apiFetch(`/api/associations/me/vault/${id}`, {
    method: 'DELETE',
    credentials: 'include',
  });

  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new ApiError(
      typeof data?.message === 'string' ? data.message : 'Impossible de supprimer le document.',
      response.status,
      data,
    );
  }
}

export function fetchVaultDocumentBlob(id: number): Promise<Blob> {
  return requestBlob(`/api/associations/me/vault/${id}/download`);
}

export function downloadVaultDocument(id: number, originalName?: string | null): Promise<void> {
  return downloadPrivateDocument(`/api/associations/me/vault/${id}/download`, originalName ?? 'document');
}
