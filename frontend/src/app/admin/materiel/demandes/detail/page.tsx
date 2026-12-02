'use client';

import { useQueryId } from '@/hooks/useQueryParam';
import { Suspense, useCallback, useEffect, useState } from 'react';
import AdminReservationDetailLayout from '@/components/admin/AdminReservationDetailLayout';
import EquipmentRequestAssociationCard from '@/components/admin/equipment/request/EquipmentRequestAssociationCard';
import EquipmentRequestDecisionCard from '@/components/admin/equipment/request/EquipmentRequestDecisionCard';
import EquipmentRequestDetailsCard from '@/components/admin/equipment/request/EquipmentRequestDetailsCard';
import EquipmentRequestDocumentsCard from '@/components/admin/equipment/request/EquipmentRequestDocumentsCard';
import EquipmentReservationPdfActions from '@/components/admin/equipment/request/EquipmentReservationPdfActions';
import ConfirmationModal from '@/components/ui/ConfirmationModal';
import StatusBadge from '@/components/ui/StatusBadge';
import {
  getAdminEquipmentReservation,
  requestAdminAssociationDocuments,
  updateAdminEquipmentReservationStatus,
  type AdminEquipmentReservation,
} from '@/lib/api';

function statusCode(status: AdminEquipmentReservation['statut']) {
  return status === 'En attente'
    ? 'PENDING_VALIDATION'
    : status === 'Validée'
      ? 'VALIDATED'
      : status === 'Refusée'
        ? 'REFUSED'
        : 'PENDING_VALIDATION';
}

function AdminEquipmentReservationDetailPageContent() {
  const reservationId = useQueryId();
  const [reservation, setReservation] = useState<AdminEquipmentReservation | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [message, setMessage] = useState('');
  const [pendingStatus, setPendingStatus] = useState<'Validée' | 'Refusée' | null>(null);
  const [requestingDocuments, setRequestingDocuments] = useState(false);

  const loadReservation = useCallback(async () => {
    if (!Number.isInteger(reservationId) || reservationId <= 0) {
      setError('Identifiant de réservation invalide.');
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setError('');
      const loaded = await getAdminEquipmentReservation(reservationId);
      setReservation(loaded);
      setMessage(loaded.observations ?? '');
    } catch (requestError: unknown) {
      setError(requestError instanceof Error ? requestError.message : 'Impossible de charger la demande.');
    } finally {
      setLoading(false);
    }
  }, [reservationId]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadReservation(), 0);
    return () => window.clearTimeout(timer);
  }, [loadReservation]);

  async function handleStatusUpdate() {
    if (!reservation || !pendingStatus) return;
    try {
      setUpdating(true);
      const updated = await updateAdminEquipmentReservationStatus(
        reservation.id ?? 0,
        pendingStatus,
        message,
      );
      setReservation(updated);
      setFeedback(pendingStatus === 'Validée' ? 'La demande a été acceptée.' : 'La demande a été refusée.');
    } catch (requestError: unknown) {
      setError(requestError instanceof Error ? requestError.message : 'Impossible de mettre à jour la demande.');
    } finally {
      setUpdating(false);
      setPendingStatus(null);
    }
  }

  async function handleRequestDocuments(missingFile: string, message: string): Promise<boolean> {
    if (!reservation?.association.id || !reservation.id) return false;

    try {
      setRequestingDocuments(true);
      setError('');
      await requestAdminAssociationDocuments(reservation.association.id, String(reservation.id), 'materiel', [missingFile], message);
      await loadReservation();
      setFeedback('La demande de pièces a été envoyée à l’association.');
      return true;
    } catch (requestError: unknown) {
      setError(requestError instanceof Error ? requestError.message : 'Impossible d’envoyer la demande de pièces.');
      return false;
    } finally {
      setRequestingDocuments(false);
    }
  }

  return (
    <AdminReservationDetailLayout
      backHref="/admin/materiel/demandes"
      backLabel="Retour aux demandes"
      loading={loading}
      loadingLabel="Chargement de la demande..."
      error={error}
      feedback={feedback}
      title={reservation ? reservation.association.nom || 'Association non renseignée' : null}
      eyebrow="Demande de réservation"
      status={reservation && <StatusBadge status={statusCode(reservation.statut)} />}
      actions={reservation && <EquipmentReservationPdfActions reservation={reservation} onError={setError} />}
    >
      {reservation && (
        <>
          <div className="grid items-start gap-8 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-8">
                <EquipmentRequestAssociationCard association={reservation.association} />
                <EquipmentRequestDetailsCard reservation={reservation} />
                <EquipmentRequestDocumentsCard reservation={reservation} isSending={requestingDocuments} onRequest={handleRequestDocuments} />
              </div>
              <EquipmentRequestDecisionCard
                reservation={reservation}
                message={message}
                isUpdating={updating}
                onMessageChange={setMessage}
                onDecide={setPendingStatus}
              />
          </div>
        </>
      )}
        {pendingStatus && reservation && (
          <ConfirmationModal
            isOpen
            associationName={reservation.association.nom ?? undefined}
            currentStatus={statusCode(reservation.statut)}
            targetStatus={statusCode(pendingStatus)}
            confirmVariant={pendingStatus === 'Refusée' ? 'danger' : 'primary'}
            isLoading={updating}
            onConfirm={handleStatusUpdate}
            onClose={() => { if (!updating) setPendingStatus(null); }}
          />
        )}
    </AdminReservationDetailLayout>
  );
}

// Lit l'identifiant dans la query string : l'export statique exige une frontière <Suspense>.
export default function AdminEquipmentReservationDetailPage() {
  return (
    <Suspense>
      <AdminEquipmentReservationDetailPageContent />
    </Suspense>
  );
}
