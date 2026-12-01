'use client';

import AdminStatusFilterTabs, { type AdminStatusFilterTab } from '@/components/admin/AdminStatusFilterTabs';
import type { AdminEquipmentReservation } from '@/lib/api';

export type EquipmentReservationStatus = AdminEquipmentReservation['statut'] | '';

type Props = {
  activeStatus: EquipmentReservationStatus;
  counts: { pending: number; validated: number; refused: number };
  onChange: (status: EquipmentReservationStatus) => void;
};

const tabs: Array<{ value: EquipmentReservationStatus; label: string; count: keyof Props['counts'] | null }> = [
  { value: 'En attente', label: 'EN ATTENTE', count: 'pending' },
  { value: 'Validée', label: 'ACCEPTÉ', count: 'validated' },
  { value: 'Refusée', label: 'REFUSÉ', count: 'refused' },
];

export default function EquipmentReservationStatusTabs({ activeStatus, counts, onChange }: Props) {
  const filterTabs: AdminStatusFilterTab<EquipmentReservationStatus>[] = tabs.map((tab) => ({
    value: tab.value,
    label: tab.label,
    count: tab.count === null ? null : counts[tab.count],
  }));

  return (
    <AdminStatusFilterTabs
      activeTab={activeStatus}
      onTabChange={onChange}
      tabs={filterTabs}
      ariaLabel="Filtres de statut des réservations"
    />
  );
}
