import type { AdminEquipmentReservation } from '@/lib/api';
import AdminReservationDecisionCard from '@/components/admin/request/AdminReservationDecisionCard';

interface EquipmentRequestDecisionCardProps {
  reservation: AdminEquipmentReservation;
  message: string;
  isUpdating: boolean;
  onMessageChange: (message: string) => void;
  onDecide: (status: 'Validée' | 'Refusée') => void;
}

/** Décision de la mairie, toujours visible à côté du dossier. */
export default function EquipmentRequestDecisionCard({ reservation, message, isUpdating, onMessageChange, onDecide }: EquipmentRequestDecisionCardProps) {
  return (
    <AdminReservationDecisionCard
      isPending={reservation.statut === 'En attente'}
      isUpdating={isUpdating}
      message={message}
      onMessageChange={onMessageChange}
      onRefuse={() => onDecide('Refusée')}
      onAccept={() => onDecide('Validée')}
      treatedMessage={reservation.observations || 'Cette demande a déjà été traitée.'}
    />
  );
}
