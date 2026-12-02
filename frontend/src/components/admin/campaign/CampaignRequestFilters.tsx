import { useId } from 'react';
import AdminStatusFilterTabs, { type AdminStatusFilterTab } from '@/components/admin/AdminStatusFilterTabs';
import { fieldControlVariants, fieldLabelVariants } from '@/components/admin/campaign/fieldStyles';
import type { CampaignRequestStatus } from '@/lib/api/types';

/** « conflict » : demandes en attente qui visent la même salle au même moment. */
export type CampaignRequestStatusFilter = CampaignRequestStatus | 'conflict' | 'all';

export interface CampaignRequestFilterValues {
  status: CampaignRequestStatusFilter;
  salleId: string;
  search: string;
}

interface CampaignRequestFiltersProps {
  values: CampaignRequestFilterValues;
  counts: Record<CampaignRequestStatusFilter, number>;
  salles: { id: number; nom: string }[];
  onChange: (values: CampaignRequestFilterValues) => void;
  /** Onglet « En conflit » : seulement pour les campagnes, où la mairie départage les demandes. */
  withConflicts?: boolean;
}

const STATUS_TABS: { value: CampaignRequestStatusFilter; label: string }[] = [
  { value: 'pending', label: 'EN ATTENTE' },
  { value: 'conflict', label: 'EN CONFLIT' },
  { value: 'accepted', label: 'ACCEPTÉ' },
  { value: 'refused', label: 'REFUSÉ' },
  { value: 'all', label: 'TOUTES' },
];

export default function CampaignRequestFilters({ values, counts, salles, onChange, withConflicts = true }: CampaignRequestFiltersProps) {
  const salleId = useId();
  const searchId = useId();
  const statusTabs: AdminStatusFilterTab<CampaignRequestStatusFilter>[] = STATUS_TABS
    .filter((tab) => withConflicts || tab.value !== 'conflict')
    .map((tab) => ({
      ...tab,
      count: counts[tab.value],
    }));

  return (
    <div className="space-y-4">
      <AdminStatusFilterTabs
        activeTab={values.status}
        onTabChange={(status) => onChange({ ...values, status })}
        tabs={statusTabs}
        ariaLabel="Filtrer par décision"
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={salleId} className={fieldLabelVariants()}>
            Salle
          </label>
          <select
            id={salleId}
            value={values.salleId}
            onChange={(event) => onChange({ ...values, salleId: event.target.value })}
            className={fieldControlVariants()}
          >
            <option value="">Toutes les salles</option>
            {salles.map((salle) => (
              <option key={salle.id} value={String(salle.id)}>
                {salle.nom}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={searchId} className={fieldLabelVariants()}>
            Association
          </label>
          <input
            id={searchId}
            type="search"
            value={values.search}
            placeholder="Rechercher une association"
            onChange={(event) => onChange({ ...values, search: event.target.value })}
            className={fieldControlVariants()}
          />
        </div>
      </div>
    </div>
  );
}
