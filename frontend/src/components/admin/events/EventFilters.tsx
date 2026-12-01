'use client';

import AdminStatusFilterTabs, { type AdminStatusFilterTab } from '@/components/admin/AdminStatusFilterTabs';

type EventPeriodFilter = 'CURRENT' | 'FUTURE' | 'PAST';

interface EventFiltersProps {
  periodFilter: EventPeriodFilter;
  onPeriodChange: (value: EventPeriodFilter) => void;
}

const periods: ReadonlyArray<AdminStatusFilterTab<EventPeriodFilter>> = [
  { value: 'CURRENT', label: 'EN COURS' },
  { value: 'FUTURE', label: 'FUTUR' },
  { value: 'PAST', label: 'PASSÉ' },
];

export default function EventFilters({
  periodFilter,
  onPeriodChange,
}: EventFiltersProps) {
  return (
    <div className="mt-6">
      <AdminStatusFilterTabs
        activeTab={periodFilter}
        onTabChange={onPeriodChange}
        tabs={periods}
        ariaLabel="Afficher les événements par période"
      />
    </div>
  );
}

export type { EventPeriodFilter };
