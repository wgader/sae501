'use client';

import { useState, useCallback, useEffect } from 'react';
import {
  getVaultDocuments,
  uploadVaultDocument,
  renewVaultDocument,
  deleteVaultDocument,
  type VaultDocument,
  type VaultUploadInput,
  type VaultRenewInput,
} from '@/lib/api/vault';

type UseVaultReturn = {
  documents: VaultDocument[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  upload: (input: VaultUploadInput) => Promise<void>;
  renew: (id: number, input: VaultRenewInput) => Promise<void>;
  remove: (id: number) => Promise<void>;
};

export function useVault(): UseVaultReturn {
  const [documents, setDocuments] = useState<VaultDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getVaultDocuments();
      setDocuments(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Une erreur est survenue.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getVaultDocuments()
      .then((data) => {
        if (active) {
          setDocuments(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Une erreur est survenue.');
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const upload = useCallback(async (input: VaultUploadInput) => {
    const doc = await uploadVaultDocument(input);
    setDocuments((prev) => [doc, ...prev]);
  }, []);

  const renew = useCallback(async (id: number, input: VaultRenewInput) => {
    const updated = await renewVaultDocument(id, input);
    setDocuments((prev) => prev.map((d) => (d.id === id ? updated : d)));
  }, []);

  const remove = useCallback(async (id: number) => {
    await deleteVaultDocument(id);
    setDocuments((prev) => prev.filter((d) => d.id !== id));
  }, []);

  return { documents, loading, error, refresh, upload, renew, remove };
}
