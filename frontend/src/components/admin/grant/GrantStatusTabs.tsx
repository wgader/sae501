'use client';

import AdminStatusFilterTabs, { type AdminStatusFilterTab } from '@/components/admin/AdminStatusFilterTabs';
import type { AdminGrantFilter, AdminGrantList } from '@/lib/api';

interface GrantStatusTabsProps {
  active: AdminGrantFilter;
  counts: AdminGrantList['counts'];
  onChange: (filter: AdminGrantFilter) => void;
}

const TABS: ReadonlyArray<{ value: AdminGrantFilter; label: string }> = [
  { value: 'pending', label: 'EN ATTENTE' },
  { value: 'validated', label: 'ACCEPTÉ' },
  { value: 'refused', label: 'REFUSÉ' },
];

export default function GrantStatusTabs({ active, counts, onChange }: GrantStatusTabsProps) {
  const tabs: AdminStatusFilterTab<AdminGrantFilter>[] = TABS.map((tab) => ({
    ...tab,
    count: counts[tab.value],
  }));

  return (
    <AdminStatusFilterTabs
      activeTab={active}
      onTabChange={onChange}
      tabs={tabs}
      ariaLabel="Filtrer les demandes de subvention"
    />
  );
}
