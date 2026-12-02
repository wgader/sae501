import type { Metadata } from 'next';
import VaultPage from '@/components/vault/VaultPage';

export const metadata: Metadata = {
  title: 'Mes documents · Espace associations | Feytiat',
  description:
    'Consultez et mettez à jour les documents administratifs transmis à la mairie de Feytiat.',
};

export default function CoffreFortPage() {
  return <VaultPage />;
}
