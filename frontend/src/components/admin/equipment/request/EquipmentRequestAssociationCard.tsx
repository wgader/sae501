import type { AdminEquipmentReservation } from '@/lib/api';
import AdminRequestAssociationCard from '@/components/admin/request/AdminRequestAssociationCard';

interface EquipmentRequestAssociationCardProps {
  association: AdminEquipmentReservation['association'];
}

export default function EquipmentRequestAssociationCard({ association }: EquipmentRequestAssociationCardProps) {
  return <AdminRequestAssociationCard association={association} />;
}
