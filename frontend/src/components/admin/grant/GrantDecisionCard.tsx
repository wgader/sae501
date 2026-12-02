import type { AdminGrantDetail } from '@/lib/api';
import { formatGrantAmount } from '@/lib/grantApplication';
import AdminDecisionCard from '@/components/admin/request/AdminDecisionCard';

interface GrantDecisionCardProps {
  grant: AdminGrantDetail;
  amount: string;
  message: string;
  isUpdating: boolean;
  onAmountChange: (amount: string) => void;
  onMessageChange: (message: string) => void;
  onDecide: (status: 'Validée' | 'Refusée') => void;
}

const PENDING = ['En attente', 'En cours de traitement'];

/** Décision de la mairie, visible à côté du dossier ; le message est envoyé à l'association. */
export default function GrantDecisionCard({
  grant,
  amount,
  message,
  isUpdating,
  onAmountChange,
  onMessageChange,
  onDecide,
}: GrantDecisionCardProps) {
  const isPending = PENDING.includes(grant.statut);

  return (
    <AdminDecisionCard
      isPending={isPending}
      isUpdating={isUpdating}
      message={message}
      onMessageChange={onMessageChange}
      messageHint="Obligatoire en cas de refus."
      amount={{
        value: amount,
        onChange: onAmountChange,
        hint: `Demandé : ${formatGrantAmount(grant.montantDemande)}. Utilisé seulement si vous acceptez.`,
      }}
      onRefuse={() => onDecide('Refusée')}
      onAccept={() => onDecide('Validée')}
      finalContent={(
        <>
          <p className="font-semibold">Ce dossier a déjà été instruit.</p>
          {grant.montantAccorde && <p>Montant accordé : <strong>{formatGrantAmount(grant.montantAccorde)}</strong></p>}
          {grant.observations && <p className="whitespace-pre-wrap text-muted">{grant.observations}</p>}
        </>
      )}
    />
  );
}
