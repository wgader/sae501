'use client';

import { useId, useState, type FormEvent } from 'react';
import { cva } from 'class-variance-authority';
import Dialog from '@/components/ui/Dialog';
import Button from '@/components/ui/Button';
import { IconDownload } from '@/components/ui/icons';
import { fieldControlVariants, fieldLabelVariants } from '@/components/admin/campaign/fieldStyles';
import type {
  AdminExportFormat,
  AdminExportModule,
  AdminExportOptions,
  AdminExportStatus,
} from '@/lib/api/admin';

const MODULES: { value: AdminExportModule; label: string }[] = [
  { value: 'bookings', label: 'Réservations de salles' },
  { value: 'material_reservations', label: 'Réservations de matériel' },
  { value: 'grant_requests', label: 'Demandes de subventions' },
  { value: 'external_events', label: 'Déclarations d’événements' },
];

const FORMATS: { value: AdminExportFormat; label: string; hint: string }[] = [
  { value: 'csv', label: 'CSV (Excel)', hint: 'Tableau structuré compatible Excel (UTF-8).' },
  { value: 'pdf', label: 'PDF récapitulatif', hint: 'Document prêt à imprimer ou partager.' },
];

const STATUS_OPTIONS: Record<AdminExportModule, { value: AdminExportStatus; label: string }[]> = {
  bookings: [
    { value: 'En attente de validation par la mairie', label: 'En attente de validation par la mairie' },
    { value: 'En attente', label: 'En attente' },
    { value: 'En cours de traitement', label: 'En cours de traitement' },
    { value: 'Complément requis', label: 'Complément requis' },
    { value: 'Validée', label: 'Validée' },
    { value: 'Refusée', label: 'Refusée' },
    { value: 'Clôturée', label: 'Clôturée' },
    { value: 'Annulée', label: 'Annulée' },
  ],
  material_reservations: [
    { value: 'En attente', label: 'En attente' },
    { value: 'En cours de traitement', label: 'En cours de traitement' },
    { value: 'Complément requis', label: 'Complément requis' },
    { value: 'Validée', label: 'Validée' },
    { value: 'Refusée', label: 'Refusée' },
    { value: 'Clôturée', label: 'Clôturée' },
    { value: 'Annulée', label: 'Annulée' },
    { value: 'Matériel restitué', label: 'Matériel restitué' },
  ],
  grant_requests: [
    { value: 'En attente', label: 'En attente' },
    { value: 'En cours de traitement', label: 'En cours de traitement' },
    { value: 'Complément requis', label: 'Complément requis' },
    { value: 'Validée', label: 'Validée' },
    { value: 'Refusée', label: 'Refusée' },
    { value: 'Clôturée', label: 'Clôturée' },
    { value: 'Brouillon', label: 'Brouillon' },
  ],
  external_events: [
    { value: 'PENDING', label: 'En attente (événement)' },
    { value: 'WAITING_DOCUMENTS', label: 'Pièces complémentaires demandées (événement)' },
  ],
};

const choiceVariants = cva(
  'flex cursor-pointer items-start gap-3 rounded-soft border px-4 py-3 transition-colors has-focus-visible:ring-2 has-focus-visible:ring-primary-soft',
  {
    variants: {
      checked: {
        true: 'border-primary bg-primary-soft/50',
        false: 'border-line bg-white hover:bg-paper',
      },
    },
  },
);

interface AdminExportDialogProps {
  open: boolean;
  onClose: () => void;
  onExport: (options: AdminExportOptions) => Promise<void>;
}

/** Modale d'export global des demandes pour l'administrateur Mairie. */
export default function AdminExportDialog({ open, onClose, onExport }: AdminExportDialogProps) {
  const formId = useId();
  const fromId = useId();
  const toId = useId();

  const [selectedModules, setSelectedModules] = useState<AdminExportModule[]>([]);
  const [selectedStatuses, setSelectedStatuses] = useState<
    Partial<Record<AdminExportModule, AdminExportStatus[]>>
  >({});
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [format, setFormat] = useState<AdminExportFormat>('csv');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const close = () => {
    setError(null);
    onClose();
  };

  const toggleModule = (mod: AdminExportModule) => {
    if (selectedModules.includes(mod)) {
      const nextModules = selectedModules.filter((item) => item !== mod);
      setSelectedModules(nextModules);
      setSelectedStatuses((prev) => {
        const nextStatuses = { ...prev };
        delete nextStatuses[mod];
        return nextStatuses;
      });
      setError(null);
      return;
    }

    if (selectedModules.length >= 2) {
      setError('Vous pouvez sélectionner deux modules au maximum.');
      return;
    }

    setSelectedModules([...selectedModules, mod]);
    setError(null);
  };

  const toggleStatus = (module: AdminExportModule, status: AdminExportStatus) => {
    setSelectedStatuses((prev) => {
      const currentStatuses = prev[module] ?? [];
      const nextStatuses = currentStatuses.includes(status)
        ? currentStatuses.filter((item) => item !== status)
        : [...currentStatuses, status];
      return { ...prev, [module]: nextStatuses };
    });
    setError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (selectedModules.length === 0) {
      setError('Sélectionnez au moins un module à exporter.');
      return;
    }
    if (selectedModules.length > 2) {
      setError('Vous pouvez sélectionner deux modules au maximum.');
      return;
    }
    if (!from || !to) {
      setError('Les dates de début et de fin sont obligatoires.');
      return;
    }
    if (from > to) {
      setError('La date de début doit précéder la date de fin.');
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      await onExport({
        modules: selectedModules,
        statuses: selectedStatuses,
        from,
        to,
        format,
      });
      close();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'L’export n’a pas pu être généré.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      title="Exporter les données"
      description="Téléchargez les demandes reçues sur la plateforme selon vos filtres."
      size="lg"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={close} disabled={isSubmitting}>
            Annuler
          </Button>
          <Button
            type="submit"
            form={formId}
            className="inline-flex items-center gap-2 whitespace-nowrap"
            disabled={isSubmitting}
            leftIcon={<IconDownload className="size-4 shrink-0" />}
          >
            <span>{isSubmitting ? 'Génération…' : 'Télécharger l’export'}</span>
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-5">
        <fieldset className="space-y-2">
          <legend className={fieldLabelVariants()}>Modules à exporter (1 ou 2 maximum)</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {MODULES.map((mod) => {
              const checked = selectedModules.includes(mod.value);
              return (
                <label key={mod.value} className={choiceVariants({ checked })}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleModule(mod.value)}
                    disabled={!checked && selectedModules.length >= 2}
                    className="mt-0.5 size-4 rounded border-line text-primary focus:ring-primary-soft"
                  />
                  <span className="text-body-sm font-semibold text-ink">{mod.label}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={fromId} className={fieldLabelVariants()}>
              Du
            </label>
            <input
              id={fromId}
              type="date"
              required
              value={from}
              onChange={(e) => {
                setFrom(e.target.value);
                setError(null);
              }}
              className={fieldControlVariants()}
            />
          </div>
          <div>
            <label htmlFor={toId} className={fieldLabelVariants()}>
              Au
            </label>
            <input
              id={toId}
              type="date"
              required
              value={to}
              onChange={(e) => {
                setTo(e.target.value);
                setError(null);
              }}
              className={fieldControlVariants()}
            />
          </div>
        </div>

        <fieldset className="space-y-2">
          <legend className={fieldLabelVariants()}>Filtrer par statut</legend>
          {selectedModules.length === 0 ? (
            <p className="text-body-sm text-muted">Sélectionnez un module pour afficher ses statuts.</p>
          ) : (
            <div className="space-y-4">
              {selectedModules.map((module) => (
                <fieldset key={module} className="space-y-2">
                  <legend className="text-body-sm font-semibold text-ink">
                    {MODULES.find((item) => item.value === module)?.label}
                  </legend>
                  <p className="text-meta text-muted">
                    Laissez tout décoché pour inclure tous les statuts de ce module.
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {STATUS_OPTIONS[module].map((status) => {
                      const checked = selectedStatuses[module]?.includes(status.value) ?? false;
                      return (
                        <label key={status.value} className={choiceVariants({ checked })}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleStatus(module, status.value)}
                            className="mt-0.5 size-4 rounded border-line text-primary focus:ring-primary-soft"
                          />
                          <span className="text-body-sm font-semibold text-ink">{status.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              ))}
            </div>
          )}
        </fieldset>

        <fieldset className="space-y-2">
          <legend className={fieldLabelVariants()}>Format du fichier</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {FORMATS.map((item) => {
              const checked = format === item.value;
              return (
                <label key={item.value} className={choiceVariants({ checked })}>
                  <input
                    type="radio"
                    name="export-format"
                    value={item.value}
                    checked={checked}
                    onChange={() => setFormat(item.value)}
                    className="mt-1 size-4 border-line text-primary focus:ring-primary-soft"
                  />
                  <span>
                    <span className="block text-body-sm font-semibold text-ink">{item.label}</span>
                    <span className="block text-meta text-muted">{item.hint}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {error && (
          <p role="alert" className="rounded-soft border border-danger/30 bg-danger-soft px-3 py-2 text-body-sm text-danger">
            {error}
          </p>
        )}
      </form>
    </Dialog>
  );
}
