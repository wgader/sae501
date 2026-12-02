'use client';

import { cn } from '@/lib/utils';

export interface AdminStatusFilterTab<T extends string> {
  value: T;
  label: string;
  count?: number | null;
}

interface AdminStatusFilterTabsProps<T extends string> {
  activeTab: T;
  onTabChange: (tab: T) => void;
  tabs: readonly AdminStatusFilterTab<T>[];
  ariaLabel: string;
  className?: string;
}

export default function AdminStatusFilterTabs<T extends string>({
  activeTab,
  onTabChange,
  tabs,
  ariaLabel,
  className,
}: AdminStatusFilterTabsProps<T>) {
  return (
    <div role="group" aria-label={ariaLabel} className={cn('flex flex-wrap items-center gap-3', className)}>
      {tabs.map((tab) => {
        const isActive = activeTab === tab.value;

        return (
          <button
            key={tab.value}
            type="button"
            aria-pressed={isActive}
            onClick={() => onTabChange(tab.value)}
            className={`inline-flex cursor-pointer items-center gap-2.5 rounded-pill px-5 py-2.5 text-xs font-bold uppercase tracking-wider transition-all ${
              isActive
                ? 'bg-primary text-white shadow-xs'
                : 'border border-primary bg-transparent text-primary hover:bg-primary/5'
            }`}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined && tab.count !== null && (
              <span
                className={`inline-flex h-5 min-w-5 items-center justify-center rounded-pill px-1.5 text-label font-bold ${
                  isActive ? 'bg-accent text-ink' : 'bg-primary/15 text-primary'
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
