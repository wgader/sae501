'use client';

import { useId, useState, type ReactNode } from 'react';
import Button from '@/components/ui/Button';
import Dialog from '@/components/ui/Dialog';
import {
  DEFAULT_ROOM_FILTERS,
  ROOM_EQUIPEMENT_OPTIONS,
  countActiveRoomFilters,
  type RoomFilters,
} from '@/lib/roomFilters';
import type { RoomTypologie } from '@/lib/api/types';
import { useRoomCategories } from '@/hooks/useRoomCategories';

interface RoomFiltersDialogProps {
  open: boolean;
  filters: RoomFilters;
  hasSearched: boolean;
  isSearching: boolean;
  matchingCount: number;
  onChange: (next: RoomFilters) => void;
  onApply: () => void;
  onClose: () => void;
}

interface FilterAccordionSectionProps {
  title: string;
  children: ReactNode;
}

const CAPACITY_OPTIONS: ReadonlyArray<{ value: number | ''; label: string }> = [
  { value: '', label: 'Toutes les capacités' },
  { value: 20, label: 'Moins de 20' },
  { value: 50, label: 'Moins de 50' },
];

function FilterAccordionSection({ title, children }: FilterAccordionSectionProps) {
  const contentId = useId();
  const [isOpen, setIsOpen] = useState(true);

  return (
    <section className="border-b border-line py-4 last:border-b-0">
      <h3>
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={contentId}
          onClick={() => setIsOpen((open) => !open)}
          className="flex w-full cursor-pointer items-center justify-between text-left"
        >
          <span className="text-label font-black uppercase tracking-label text-ink">{title}</span>
          <span className="text-body font-bold text-muted" aria-hidden="true">
            {isOpen ? '−' : '+'}
          </span>
        </button>
      </h3>
      {isOpen && (
        <div id={contentId} className="mt-3 space-y-2.5">
          {children}
        </div>
      )}
    </section>
  );
}

export default function RoomFiltersDialog({
  open,
  filters,
  hasSearched,
  isSearching,
  matchingCount,
  onChange,
  onApply,
  onClose,
}: RoomFiltersDialogProps) {
  const capacityGroupId = useId();
  const activeCount = countActiveRoomFilters(filters);
  const { categories, failed } = useRoomCategories();
  const selectedTypologies =
    filters.typologies.length > 0
      ? filters.typologies
      : filters.typologie !== 'all'
        ? [filters.typologie]
        : [];

  const toggleTypology = (value: RoomTypologie) => {
    const next = selectedTypologies.includes(value)
      ? selectedTypologies.filter((typology) => typology !== value)
      : [...selectedTypologies, value];
    onChange({ ...filters, typologie: 'all', typologies: next });
  };

  const toggleEquipment = (value: string) => {
    const next = filters.equipements.includes(value)
      ? filters.equipements.filter((equipment) => equipment !== value)
      : [...filters.equipements, value];
    onChange({ ...filters, equipements: next });
  };

  const applyLabel = isSearching
    ? 'Recherche des disponibilités…'
    : hasSearched
      ? `Voir ${matchingCount} espace${matchingCount === 1 ? '' : 's'}`
      : 'Appliquer les filtres';

  return (
    <Dialog
      open={open}
      size="sm"
      title="Filtrer les salles"
      description="Affiner les résultats"
      onClose={onClose}
      footer={
        <div className="flex w-full flex-col-reverse gap-3 sm:flex-row">
          <Button
            variant="secondary"
            size="sm"
            disabled={activeCount === 0}
            onClick={() => onChange(DEFAULT_ROOM_FILTERS)}
          >
            Réinitialiser
          </Button>
          <Button size="sm" className="flex-1" disabled={isSearching} onClick={onApply}>
            {applyLabel}
          </Button>
        </div>
      }
    >
      <div className="max-h-screen overflow-y-auto">
        <FilterAccordionSection title="Types de salles">
          {categories.map((category) => (
            <label
              key={category.code}
              className="flex cursor-pointer items-center gap-3 border-b border-line/60 py-2.5 text-body-sm font-semibold text-ink last:border-b-0"
            >
              <input
                type="checkbox"
                checked={selectedTypologies.includes(category.code)}
                onChange={() => toggleTypology(category.code)}
                className="h-5 w-5 rounded border-line accent-primary"
              />
              <span>{category.label}</span>
            </label>
          ))}
          {failed && (
            <p className="text-xs font-semibold text-danger" role="alert">
              Impossible de charger les typologies.
            </p>
          )}
        </FilterAccordionSection>

        <FilterAccordionSection title="Capacité">
          {CAPACITY_OPTIONS.map((option) => (
            <label
              key={String(option.value)}
              className="flex cursor-pointer items-center gap-3 border-b border-line/60 py-2.5 text-body-sm font-semibold text-ink last:border-b-0"
            >
              <input
                type="radio"
                name={capacityGroupId}
                checked={filters.capacityMax === option.value}
                onChange={() => onChange({ ...filters, capacityMax: option.value })}
                className="h-5 w-5 accent-ink"
              />
              <span>{option.label}</span>
            </label>
          ))}
        </FilterAccordionSection>

        <FilterAccordionSection title="Accessibilité">
          <label className="flex cursor-pointer items-center gap-3 py-2 text-body-sm font-semibold text-ink">
            <input
              type="checkbox"
              checked={filters.accessible}
              onChange={(event) => onChange({ ...filters, accessible: event.target.checked })}
              className="h-5 w-5 rounded border-line accent-primary"
            />
            <span>Accessible aux personnes handicapées</span>
          </label>
        </FilterAccordionSection>

        <FilterAccordionSection title="Équipements">
          {ROOM_EQUIPEMENT_OPTIONS.map((equipment) => (
            <label
              key={equipment.value}
              className="flex cursor-pointer items-center gap-3 py-2 text-body-sm font-semibold text-ink"
            >
              <input
                type="checkbox"
                checked={filters.equipements.includes(equipment.value)}
                onChange={() => toggleEquipment(equipment.value)}
                className="h-5 w-5 rounded border-line accent-primary"
              />
              <span>{equipment.label}</span>
            </label>
          ))}
        </FilterAccordionSection>
      </div>
    </Dialog>
  );
}
