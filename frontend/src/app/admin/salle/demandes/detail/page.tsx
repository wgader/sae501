'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import AdminReservationDetailLayout from '@/components/admin/AdminReservationDetailLayout';
import AdminRequestAssociationCard from '@/components/admin/request/AdminRequestAssociationCard';
import AdminReservationDecisionCard from '@/components/admin/request/AdminReservationDecisionCard';
import CampaignRequestStatusBadge from '@/components/admin/campaign/CampaignRequestStatusBadge';
import RefuseRequestDialog from '@/components/admin/campaign/RefuseRequestDialog';
import Button from '@/components/ui/Button';
import RoomRequestDetailsCard from '@/components/admin/salle/RoomRequestDetailsCard';
import { useQueryId } from '@/hooks/useQueryParam';
import { downloadRoomReservationDossierPdf } from '@/lib/api';
import { acceptRoomRequest, cancelRoomRequest, getRoomRequest, refuseRoomRequest } from '@/lib/api/campaigns';
import type { CampaignRequest } from '@/lib/api/types';
import { logger } from '@/lib/logger';

function RoomRequestDetailContent() {
  const id = useQueryId();
  const [request, setRequest] = useState<CampaignRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [message, setMessage] = useState('');
  const [cancelDialogRequest, setCancelDialogRequest] = useState<CampaignRequest | null>(null);

  const load = useCallback(async () => {
    if (!Number.isInteger(id) || id <= 0) {
      setError('Identifiant de réservation invalide.');
      setLoading(false);
      return;
    }
    try {
      setError('');
      setRequest(await getRoomRequest(id));
    } catch (requestError: unknown) {
      setError(requestError instanceof Error ? requestError.message : 'Impossible de charger la réservation.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function accept() {
    if (!request) return;
    try {
      setBusy(true);
      setError('');
      setRequest(await acceptRoomRequest(request.id, message));
      setFeedback('La réservation a été acceptée.');
    } catch (requestError: unknown) {
      setError(requestError instanceof Error ? requestError.message : 'Impossible d’accepter la réservation.');
    } finally {
      setBusy(false);
    }
  }

  async function refuse() {
    if (!request) return;
    try {
      setBusy(true);
      setError('');
      const updated = await refuseRoomRequest(request.id, message);
      setRequest(updated);
      setFeedback('La demande a été refusée.');
    } catch (requestError: unknown) {
      setError(requestError instanceof Error ? requestError.message : 'Impossible de refuser la demande.');
    } finally {
      setBusy(false);
    }
  }

  async function cancelWithReason(nextRequest: CampaignRequest, reason: string) {
    try {
      setBusy(true);
      setError('');
      setRequest(await cancelRoomRequest(nextRequest.id, reason));
      setCancelDialogRequest(null);
      setFeedback('La réservation a été annulée.');
    } finally {
      setBusy(false);
    }
  }

  async function exportPdf() {
    if (!request) return;
    try {
      setIsExportingPdf(true);
      setError('');
      await downloadRoomReservationDossierPdf(request.id);
    } catch (requestError: unknown) {
      logger.error('Export PDF de la demande de salle impossible', requestError);
      setError(requestError instanceof Error ? requestError.message : 'Impossible d’exporter le dossier en PDF.');
    } finally {
      setIsExportingPdf(false);
    }
  }

  const canRefuse = request?.status === 'pending';
  const canCancel = request?.status === 'accepted';

  return (
    <AdminReservationDetailLayout
      backHref="/admin/salle"
      backLabel="Retour aux réservations"
      loading={loading}
      loadingLabel="Chargement de la réservation..."
      error={error}
      feedback={feedback}
      title={request ? request.association.nom ?? 'Association inconnue' : null}
      eyebrow="Réservation ponctuelle"
      status={request && <CampaignRequestStatusBadge status={request.status} />}
    >
      {request && (
        <>
          <div className="grid items-start gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-8">
              <AdminRequestAssociationCard association={request.association} />
              <RoomRequestDetailsCard request={request} />
              <div className="flex justify-end">
                <Button variant="secondary" isLoading={isExportingPdf} onClick={() => void exportPdf()}>
                  Exporter en PDF
                </Button>
              </div>
            </div>
            <AdminReservationDecisionCard
              isPending={request.status === 'pending'}
              isAccepted={request.status === 'accepted'}
              isUpdating={busy}
              message={message}
              onMessageChange={setMessage}
              onAccept={accept}
              onRefuse={canRefuse ? refuse : undefined}
              onCancel={canCancel ? () => setCancelDialogRequest(request) : undefined}
              treatedMessage={request.decisionComment || 'Cette demande a déjà été traitée.'}
              messageHint="Obligatoire en cas de refus."
              messageMaxLength={1000}
            />
          </div>

          <RefuseRequestDialog
            request={cancelDialogRequest}
            intent="cancel"
            onClose={() => { if (!busy) setCancelDialogRequest(null); }}
            onConfirm={cancelWithReason}
          />
        </>
      )}
    </AdminReservationDetailLayout>
  );
}

export default function AdminRoomRequestDetailPage() {
  return <Suspense><RoomRequestDetailContent /></Suspense>;
}
