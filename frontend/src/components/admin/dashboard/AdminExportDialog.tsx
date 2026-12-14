'use client';

import { useId, useState, type FormEvent } from 'react';
import { cva } from 'class-variance-authority';
import Dialog from '@/components/ui/Dialog';
import Button from '@/components/ui/Button';
import { IconDownload } from '@/components/ui/icons';
import { fieldControlVariants, fieldLabelVariants } from '@/components/admin/campaign/fieldStyles';
import type { AdminExportFormat, AdminExportModule, AdminExportOptions } from '@/lib/api/admin';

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
  const statusId = useId();

  const [selectedModules, setSelectedModules] = useState<AdminExportModule[]>(
    MODULES.map((m) => m.value),
  );
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [status, setStatus] = useState('');
  const [format, setFormat] = useState<AdminExportFormat>('csv');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const close = () => {
    setError(null);
    onClose();
  };

  const toggleModule = (mod: AdminExportModule) => {
    setSelectedModules((prev) =>
      prev.includes(mod) ? prev.filter((item) => item !== mod) : [...prev, mod],
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (selectedModules.length === 0) {
      setError('Sélectionnez au moins un module à exporter.');
      return;
    }
    if (from && to && from > to) {
      setError('La date de début doit précéder la date de fin.');
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      await onExport({
        modules: selectedModules,
        from: from || undefined,
        to: to || undefined,
        status: status.trim() || undefined,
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
          <legend className={fieldLabelVariants()}>Modules à exporter</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {MODULES.map((mod) => {
              const checked = selectedModules.includes(mod.value);
              return (
                <label key={mod.value} className={choiceVariants({ checked })}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleModule(mod.value)}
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
              Du (optionnel)
            </label>
            <input
              id={fromId}
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className={fieldControlVariants()}
            />
          </div>
          <div>
            <label htmlFor={toId} className={fieldLabelVariants()}>
              Au (optionnel)
            </label>
            <input
              id={toId}
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className={fieldControlVariants()}
            />
          </div>
        </div>

        <div>
          <label htmlFor={statusId} className={fieldLabelVariants()}>
            Filtrer par statut (optionnel)
          </label>
          <input
            id={statusId}
            type="text"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            placeholder="Ex. En attente, Acceptée, Refusée…"
            className={fieldControlVariants()}
          />
        </div>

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
