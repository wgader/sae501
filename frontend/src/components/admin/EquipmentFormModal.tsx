'use client';

import { useState, useEffect, useRef, type FormEvent } from 'react';
import Image from 'next/image';
import {
  ApiError,
  checkEquipmentStock,
  createAdminEquipment,
  Equipment,
  getEquipmentSettings,
  getEquipmentStockAdjustments,
  getMediaUrl,
  updateAdminEquipment,
} from '@/lib/api';
import type { StockAdjustment, StockCheckResult } from '@/lib/api/types';
import { useEquipmentCategories } from '@/hooks/useEquipmentCategories';
import { logger } from '@/lib/logger';

interface EquipmentFormModalProps {
  isOpen: boolean;
  editingItem: Equipment | null;
  onClose: () => void;
  onSaved: (equipment: Equipment, wasEditing: boolean) => void;
  onError: (message: string) => void;
}

const PREFERRED_CATEGORY = 'mobilier';
const DEFAULT_STOCK = 10;
const DEFAULT_MAX_DAYS = 7;
const MAX_DAYS_LIMIT = 90;

export default function EquipmentFormModal({
  isOpen,
  editingItem,
  onClose,
  onSaved,
  onError,
}: EquipmentFormModalProps) {
  const [designation, setDesignation] = useState(editingItem?.designation ?? '');
  const { categories } = useEquipmentCategories();
  const [chosenCategory, setCategory] = useState(editingItem?.categorie ?? '');
  // Nouvel équipement : « Mobilier » est proposé d'office, sinon la première catégorie réglée.
  const defaultCategory = categories.find(({ code }) => code === PREFERRED_CATEGORY)?.code ?? categories[0]?.code ?? '';
  const category = chosenCategory || defaultCategory;
  const [reference, setReference] = useState(editingItem?.referenceInterne ?? '');
  const [description, setDescription] = useState(editingItem?.description ?? '');
  const [instructions, setInstructions] = useState(editingItem?.consignesUtilisation ?? '');
  const [stock, setStock] = useState<number | ''>(editingItem?.stockTotal ?? DEFAULT_STOCK);
  const [reason, setReason] = useState('Entrée de stock');
  const [checkingStock, setCheckingStock] = useState(false);
  const [stockConflict, setStockConflict] = useState<StockCheckResult | null>(null);
  const [forceConfirm, setForceConfirm] = useState(false);
  const [stockError, setStockError] = useState<string | null>(null);
  const [history, setHistory] = useState<StockAdjustment[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyVisible, setHistoryVisible] = useState(false);
  const stockCheckSequence = useRef(0);
  const [maxDays, setMaxDays] = useState<number | ''>(editingItem?.maxConsecutiveDays ?? DEFAULT_MAX_DAYS);
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Un nouvel équipement reprend la durée de prêt réglée par la mairie, modifiable ici.
  useEffect(() => {
    if (editingItem) return;
    let active = true;
    getEquipmentSettings()
      .then((settings) => {
        if (active) setMaxDays((current) => (current === DEFAULT_MAX_DAYS ? settings.defaultMaxDays : current));
      })
      .catch((error: unknown) => logger.warn('Durée de prêt par défaut indisponible', error));
    return () => {
      active = false;
    };
  }, [editingItem]);

  useEffect(() => {
    return () => {
      if (photoPreview && photoPreview.startsWith('blob:')) {
        URL.revokeObjectURL(photoPreview);
      }
    };
  }, [photoPreview]);

  const handlePhotoChange = (file: File | null) => {
    if (photoPreview && photoPreview.startsWith('blob:')) {
      URL.revokeObjectURL(photoPreview);
    }
    setPhoto(file);
    setPhotoPreview(file ? URL.createObjectURL(file) : null);
  };

  const handleStockChange = async (value: string) => {
    const sequence = ++stockCheckSequence.current;
    const nextStock = value === '' ? '' : Number(value);
    setStock(nextStock);
    setStockConflict(null);
    setForceConfirm(false);
    setStockError(null);
    setErrors((current) => {
      const remaining = { ...current };
      delete remaining.stockTotal;
      return remaining;
    });

    if (
      !editingItem ||
      nextStock === '' ||
      !Number.isInteger(nextStock) ||
      nextStock < 0 ||
      nextStock >= editingItem.stockTotal
    ) {
      setCheckingStock(false);
      return;
    }

    setCheckingStock(true);
    try {
      const result = await checkEquipmentStock(editingItem.id, nextStock);
      if (sequence === stockCheckSequence.current) {
        setStockConflict(result.hasConflict ? result : null);
      }
    } catch (checkError) {
      logger.error('Erreur lors de la vérification de stock:', checkError);
      if (sequence === stockCheckSequence.current) {
        setStockError('La vérification des réservations a échoué. Réessayez avant de valider.');
      }
    } finally {
      if (sequence === stockCheckSequence.current) setCheckingStock(false);
    }
  };

  const handleHistoryToggle = async () => {
    if (!editingItem) return;
    if (historyVisible) {
      setHistoryVisible(false);
      return;
    }

    setHistoryVisible(true);
    if (history.length > 0) return;

    setHistoryLoading(true);
    setStockError(null);
    try {
      setHistory(await getEquipmentStockAdjustments(editingItem.id));
    } catch (historyError) {
      logger.error('Erreur lors du chargement de l’historique de stock:', historyError);
      setStockError('Impossible de charger l’historique des ajustements.');
    } finally {
      setHistoryLoading(false);
    }
  };

  const stockChanged = editingItem !== null && stock !== editingItem.stockTotal;

  if (!isOpen) return null;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (checkingStock) return;

    const validationErrors: Record<string, string> = {};
    if (!designation.trim()) validationErrors.designation = 'La désignation est obligatoire.';
    if (!category) validationErrors.categorie = 'La catégorie est obligatoire.';
    if (
      stock === '' ||
      !Number.isInteger(Number(stock)) ||
      Number(stock) < (editingItem ? 0 : 1)
    ) {
      validationErrors.stockTotal = editingItem
        ? 'Le stock doit être un entier positif ou nul.'
        : 'Le stock initial doit être un entier strictement supérieur à zéro.';
    }

    if (stockConflict?.hasConflict && !forceConfirm) {
      validationErrors.stockTotal = 'Confirmez explicitement la réduction de stock malgré les réservations affichées.';
    }

    if (maxDays === '' || !Number.isInteger(maxDays) || maxDays < 1 || maxDays > MAX_DAYS_LIMIT) {
      validationErrors.maxConsecutiveDays = `Indiquez un nombre de jours entre 1 et ${MAX_DAYS_LIMIT}.`;
    }

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    setErrors({});

    try {
      const formData = new FormData();
      formData.append('designation', designation.trim());
      formData.append('categorie', category);
      if (reference.trim()) formData.append('referenceInterne', reference.trim());
      if (description.trim()) formData.append('description', description.trim());
      if (instructions.trim()) formData.append('consignesUtilisation', instructions.trim());
      if (!editingItem || stockChanged) {
        formData.append('stockTotal', String(stock));
      }
      if (stockChanged) {
        formData.append('reason', reason);
        formData.append('force', String(forceConfirm));
      }
      formData.append('maxConsecutiveDays', String(maxDays));
      if (photo) formData.append('photo', photo);

      const saved = editingItem
        ? await updateAdminEquipment(editingItem.id, formData)
        : await createAdminEquipment(formData);

      onSaved(saved, editingItem !== null);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409 && editingItem && stockChanged) {
        setForceConfirm(false);
        try {
          setStockConflict(await checkEquipmentStock(editingItem.id, Number(stock)));
          setStockError(error.message);
        } catch (checkError) {
          logger.error('Erreur lors de la vérification de stock après conflit:', checkError);
          setStockError(`${error.message} La vérification des réservations a échoué.`);
        }
      } else if (error instanceof ApiError && isValidationErrorData(error.data)) {
        setErrors(error.data.errors);
      } else {
        onError(error instanceof Error ? error.message : 'Erreur lors de l’enregistrement.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="equipment-form-title"
        className="max-h-screen w-full max-w-lg overflow-y-auto rounded-panel bg-white p-6 shadow-panel"
      >
        <div className="flex items-center justify-between border-b border-line pb-4">
          <h2 id="equipment-form-title" className="text-lg font-bold text-ink">
            {editingItem ? 'Modifier l’équipement' : 'Ajouter un nouvel équipement'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le formulaire"
            className="rounded-control p-1 text-muted hover:bg-paper"
          >
            ✕
          </button>
        </div>

        <form method="post" onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="equipment-designation" className="block text-xs font-bold uppercase tracking-wider text-muted">
              Désignation <span className="text-danger">*</span>
            </label>
            <input
              id="equipment-designation"
              type="text"
              required
              value={designation}
              onChange={(event) => setDesignation(event.target.value)}
              placeholder="Ex: Barnum pliant 3x3m renforcé"
              className="mt-1.5 w-full rounded-control border border-line bg-paper px-3.5 py-2 text-sm text-ink focus:border-primary focus:bg-white focus:outline-none"
            />
            {errors.designation && <p className="mt-1 text-xs text-danger">{errors.designation}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="equipment-category" className="block text-xs font-bold uppercase tracking-wider text-muted">
                Catégorie <span className="text-danger">*</span>
              </label>
              <select
                id="equipment-category"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className="mt-1.5 w-full rounded-control border border-line bg-paper px-3 py-2 text-sm text-ink focus:border-primary focus:bg-white focus:outline-none"
              >
                <option value="" disabled>
                  Choisir une catégorie
                </option>
                {categories.map(({ code, label }) => (
                  <option key={code} value={code}>
                    {label}
                  </option>
                ))}
              </select>
              {errors.categorie && <p className="mt-1 text-xs text-danger">{errors.categorie}</p>}
            </div>

            <div>
              <label htmlFor="equipment-reference" className="block text-xs font-bold uppercase tracking-wider text-muted">
                Référence interne
              </label>
              <input
                id="equipment-reference"
                type="text"
                value={reference}
                onChange={(event) => setReference(event.target.value)}
                placeholder="Ex: MAT-BARN-001"
                className="mt-1.5 w-full rounded-control border border-line bg-paper px-3.5 py-2 text-sm text-ink focus:border-primary focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="equipment-max-days" className="block text-xs font-bold uppercase tracking-wider text-muted">
              Durée maximale d&apos;emprunt (jours d&apos;affilée) <span className="text-danger">*</span>
            </label>
            <input
              id="equipment-max-days"
              type="number"
              min="1"
              max={MAX_DAYS_LIMIT}
              step="1"
              required
              value={maxDays}
              onChange={(event) => setMaxDays(event.target.value === '' ? '' : Number(event.target.value))}
              className="mt-1.5 w-full rounded-control border border-line bg-paper px-3.5 py-2 text-sm text-ink focus:border-primary focus:bg-white focus:outline-none"
            />
            <p className="mt-1 text-xs text-muted">Les associations ne pourront pas réserver ce matériel plus longtemps.</p>
            {errors.maxConsecutiveDays && <p className="mt-1 text-xs text-danger">{errors.maxConsecutiveDays}</p>}
          </div>

          <div>
            <label htmlFor="equipment-stock" className="block text-xs font-bold uppercase tracking-wider text-muted">
              {editingItem ? 'Stock total communal' : 'Stock initial communal'}{' '}
              <span className="text-danger">*{editingItem ? ' (≥ 0)' : ' (> 0)'}</span>
            </label>
            <input
              id="equipment-stock"
              type="number"
              min={editingItem ? '0' : '1'}
              step="1"
              required
              value={stock}
              disabled={checkingStock || submitting}
              onChange={(event) => void handleStockChange(event.target.value)}
              className="mt-1.5 w-full rounded-control border border-line bg-paper px-3.5 py-2 text-sm text-ink focus:border-primary focus:bg-white focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
            />
            {errors.stockTotal && <p className="mt-1 text-xs text-danger">{errors.stockTotal}</p>}
            {checkingStock && (
              <p className="mt-1 text-xs text-muted" role="status">
                Vérification de cohérence avec les réservations...
              </p>
            )}
          </div>
          {editingItem && (
            <div>
              <button
                type="button"
                onClick={() => void handleHistoryToggle()}
                className="text-xs font-bold text-primary underline-offset-2 hover:underline"
              >
                {historyVisible ? 'Masquer l’historique' : 'Afficher l’historique des ajustements'}
              </button>
              {historyVisible && (
                <div className="mt-3 rounded-control border border-line bg-paper p-3">
                  {historyLoading ? (
                    <p className="text-xs text-muted" role="status">Chargement de l’historique...</p>
                  ) : history.length === 0 ? (
                    <p className="text-xs text-muted">Aucun ajustement enregistré.</p>
                  ) : (
                    <ol className="space-y-2">
                      {history.map((adjustment) => (
                        <li key={adjustment.id} className="border-b border-line pb-2 text-xs last:border-0 last:pb-0">
                          <p className="font-bold text-ink">
                            {adjustment.previousStock} → {adjustment.newStock} unités · {adjustment.reason}
                          </p>
                          <p className="text-muted">
                            {new Date(adjustment.createdAt).toLocaleString('fr-FR')} ·{' '}
                            {adjustment.agent.prenom} {adjustment.agent.nom}
                          </p>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              )}
            </div>
          )}
          {editingItem && stockChanged && (
            <div>
              <label htmlFor="stock-adjustment-reason" className="block text-xs font-bold uppercase tracking-wider text-muted">
                Motif de l&apos;ajustement
              </label>
              <select
                id="stock-adjustment-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                className="mt-1.5 w-full rounded-control border border-line bg-paper px-3 py-2 text-sm text-ink focus:border-primary focus:bg-white focus:outline-none"
              >
                <option value="Entrée de stock">Entrée de stock (nouvel achat communal)</option>
                <option value="Casse">Casse constatée</option>
                <option value="Perte">Perte / Vol</option>
                <option value="Maintenance">Maintenance / Réparation temporaire</option>
                <option value="Autre">Autre ajustement d&apos;inventaire</option>
              </select>
            </div>
          )}

          {stockConflict?.hasConflict && (
            <div className="space-y-2 rounded-xl border border-red-300 bg-red-50 p-4 text-xs text-danger">
              <div className="flex items-center gap-2 text-sm font-black">
                <span aria-hidden="true">⚠</span>
                Avertissement de surbooking
              </div>
              <p className="leading-relaxed">
                Le stock demandé ({stock}) est inférieur aux réservations fermes validées
                (jusqu&apos;à {stockConflict.maxBooked} unités réservées).
              </p>
              <div className="space-y-1 rounded-lg bg-white/70 p-2 text-meta">
                <p className="font-bold text-ink">Réservations compromises :</p>
                <ul className="list-disc space-y-0.5 pl-4">
                  {stockConflict.conflictingReservations.map((reservation) => (
                    <li key={reservation.id}>
                      <strong>{reservation.association}</strong> : {reservation.motif} (
                      {reservation.quantite} unités demandées du{' '}
                      {new Date(reservation.dateRetrait).toLocaleDateString('fr-FR')} au{' '}
                      {new Date(reservation.dateRestitution).toLocaleDateString('fr-FR')})
                    </li>
                  ))}
                </ul>
              </div>
              <label className="flex cursor-pointer items-start gap-2 pt-2 font-bold text-ink">
                <input
                  type="checkbox"
                  checked={forceConfirm}
                  onChange={(event) => {
                    setForceConfirm(event.target.checked);
                    if (event.target.checked) {
                      setStockError(null);
                      setErrors((current) => {
                        const remaining = { ...current };
                        delete remaining.stockTotal;
                        return remaining;
                      });
                    }
                  }}
                  className="mt-0.5 h-4 w-4 rounded border-red-300 text-danger focus:ring-red-400"
                />
                <span>Je confirme explicitement cet ajustement malgré le risque de surbooking.</span>
              </label>
            </div>
          )}
          {stockError && <p className="text-xs font-semibold text-danger" role="alert">{stockError}</p>}

          <div>
            <label htmlFor="equipment-description" className="block text-xs font-bold uppercase tracking-wider text-muted">
              Description
            </label>
            <textarea
              id="equipment-description"
              rows={2}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Caractéristiques techniques, dimensions, coloris..."
              className="mt-1.5 w-full rounded-xl border border-line bg-paper px-3.5 py-2 text-sm text-ink focus:border-primary focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="equipment-instructions" className="block text-xs font-bold uppercase tracking-wider text-muted">
              Consignes d&apos;utilisation et de transport
            </label>
            <textarea
              id="equipment-instructions"
              rows={2}
              value={instructions}
              onChange={(event) => setInstructions(event.target.value)}
              placeholder="Précautions d'arrimage, lestage impératif, manipulation..."
              className="mt-1.5 w-full rounded-xl border border-line bg-paper px-3.5 py-2 text-sm text-ink focus:border-primary focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="equipment-photo" className="block text-xs font-bold uppercase tracking-wider text-muted">
              Photo illustrative (JPEG, PNG, WebP)
            </label>

            {(photoPreview || editingItem?.imagePath) && (
              <div className="relative mt-2 h-36 w-full overflow-hidden rounded-xl border border-line bg-paper">
                <Image
                  src={photoPreview || getMediaUrl(editingItem?.imagePath) || ''}
                  alt="Aperçu photo"
                  fill
                  unoptimized
                  className="object-cover"
                />
                {photoPreview && (
                  <button
                    type="button"
                    onClick={() => {
                      handlePhotoChange(null);
                      const fileInput = document.getElementById('equipment-photo') as HTMLInputElement | null;
                      if (fileInput) fileInput.value = '';
                    }}
                    className="absolute top-2 right-2 rounded-lg bg-black/60 px-2.5 py-1 text-xs font-bold text-white shadow-sm hover:bg-black/80"
                  >
                    Supprimer la sélection
                  </button>
                )}
              </div>
            )}

            <input
              id="equipment-photo"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(event) => handlePhotoChange(event.target.files?.[0] ?? null)}
              className="mt-2 w-full text-xs text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-sage file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-primary hover:file:bg-sage cursor-pointer"
            />
            {(errors.photo || errors.image) && (
              <p className="mt-1 text-xs text-danger">{errors.photo || errors.image}</p>
            )}
          </div>

          <div className="flex justify-end gap-3 border-t border-line pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-line px-4 py-2 text-xs font-bold uppercase tracking-wider text-muted hover:bg-paper"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={submitting || checkingStock}
              className="rounded-xl bg-primary px-5 py-2 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition-colors hover:bg-primary-hover disabled:opacity-50"
            >
              {submitting
                ? 'Enregistrement...'
                : editingItem
                  ? 'Enregistrer les modifications'
                  : 'Enregistrer au catalogue'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function isValidationErrorData(
  data: unknown,
): data is { errors: Record<string, string> } {
  return (
    typeof data === 'object' &&
    data !== null &&
    'errors' in data &&
    typeof data.errors === 'object' &&
    data.errors !== null
  );
}
