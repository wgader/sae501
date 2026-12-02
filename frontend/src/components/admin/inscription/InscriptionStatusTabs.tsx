'use client';

import AdminStatusFilterTabs, { type AdminStatusFilterTab } from '@/components/admin/AdminStatusFilterTabs';

export type TabStatus = 'PENDING_VALIDATION' | 'VALIDATED' | 'REFUSED';

interface TabCounts {
  pending: number;
  validated: number;
  refused: number;
}

interface InscriptionStatusTabsProps {
  activeTab: TabStatus;
  onTabChange: (tab: TabStatus) => void;
  counts: TabCounts | null;
}

const TABS: { label: string; value: TabStatus; countKey: keyof TabCounts }[] = [
  { label: 'EN ATTENTE', value: 'PENDING_VALIDATION', countKey: 'pending' },
  { label: 'ACCEPTÉ', value: 'VALIDATED', countKey: 'validated' },
  { label: 'REFUSÉ', value: 'REFUSED', countKey: 'refused' },
];

export default function InscriptionStatusTabs({
  activeTab,
  onTabChange,
  counts,
}: InscriptionStatusTabsProps) {
  const tabs: AdminStatusFilterTab<TabStatus>[] = TABS.map((tab) => ({
    value: tab.value,
    label: tab.label,
    count: counts?.[tab.countKey],
  }));

  return (
    <AdminStatusFilterTabs
      activeTab={activeTab}
      onTabChange={onTabChange}
      tabs={tabs}
      ariaLabel="Filtres de statut des inscriptions"
      className="mt-5"
    />
  );
}
