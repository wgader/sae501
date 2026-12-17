import { downloadPrivateDocument, request } from './client';
import type {
  AdminAgent,
  AdminAgentsResponse,
  AdminAgentPayload,
  AdminDashboard,
  AssociationRequestDetail,
  AssociationRequestsResponse,
} from './types';
import type { ExternalEvent } from './evenements';

export function getAdminDashboard(): Promise<AdminDashboard> {
  return request<AdminDashboard>('/api/admin/dashboard');
}

export function getAdminAgents(): Promise<AdminAgentsResponse> {
  return request<AdminAgentsResponse>('/api/admin/agents?page=1&itemsPerPage=50');
}

export function createAdminAgent(payload: AdminAgentPayload): Promise<AdminAgent> {
  return request<AdminAgent>('/api/admin/agents', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateAdminAgent(
  id: number,
  payload: Partial<AdminAgentPayload>,
): Promise<AdminAgent> {
  return request<AdminAgent>(`/api/admin/agents/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function resendAdminAgentInvitation(id: number): Promise<{ message: string }> {
  return request<{ message: string }>(`/api/admin/agents/${id}/invitation`, { method: 'POST' });
}

export function deleteAdminAgent(id: number): Promise<void> {
  return request<void>(`/api/admin/agents/${id}`, { method: 'DELETE' });
}

export function getAdminAssociationRequests(id: number): Promise<AssociationRequestsResponse> {
  return request<AssociationRequestsResponse>(`/api/admin/associations/${id}/requests`);
}

export function getAdminAssociationEvents(id: number): Promise<{ items: ExternalEvent[] }> {
  return request<{ items: ExternalEvent[] }>(`/api/admin/associations/${id}/events`);
}

export function getAdminAssociationRequestDetail(
  associationId: number,
  requestId: string,
  type?: string,
): Promise<AssociationRequestDetail> {
  const query = type ? `?type=${encodeURIComponent(type)}` : '';
  return request<AssociationRequestDetail>(
    `/api/admin/associations/${associationId}/requests/${encodeURIComponent(requestId)}${query}`,
  );
}

export function requestAdminAssociationDocuments(
  associationId: number,
  requestId: string,
  type: 'materiel' | 'salle',
  missingFiles: string[],
  message: string,
): Promise<{ message: string; missingFiles: string[]; detail: AssociationRequestDetail }> {
  return request<{ message: string; missingFiles: string[]; detail: AssociationRequestDetail }>(
    `/api/admin/associations/${associationId}/requests/${encodeURIComponent(requestId)}/request-documents`,
    {
      method: 'POST',
      body: JSON.stringify({ type, missingFiles, message }),
    },
  );
}


export type AdminExportModule =
  | 'bookings'
  | 'material_reservations'
  | 'grant_requests'
  | 'external_events';

export type AdminExportStatus =
  | 'En attente de validation par la mairie'
  | 'En attente'
  | 'En cours de traitement'
  | 'Complément requis'
  | 'Validée'
  | 'Refusée'
  | 'Clôturée'
  | 'Annulée'
  | 'Matériel restitué'
  | 'Brouillon'
  | 'PENDING'
  | 'WAITING_DOCUMENTS';

export type AdminExportFormat = 'csv' | 'pdf';

export interface AdminExportOptions {
  modules: AdminExportModule[];
  statuses: Partial<Record<AdminExportModule, AdminExportStatus[]>>;
  from?: string;
  to?: string;
  format: AdminExportFormat;
}

/** Télécharge l'export global des demandes de la plateforme (CSV/Excel ou PDF). */
export function downloadAdminExport({
  modules,
  statuses,
  from,
  to,
  format,
}: AdminExportOptions): Promise<void> {
  const params = new URLSearchParams({ format });
  if (modules.length > 0) params.set('modules', modules.join(','));
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  Object.entries(statuses).forEach(([module, moduleStatuses]) => {
    moduleStatuses?.forEach((status) => params.append(`statuses[${module}][]`, status));
  });

  const today = new Date().toISOString().slice(0, 10);
  const extension = format === 'pdf' ? 'pdf' : 'csv';

  return downloadPrivateDocument(
    `/api/admin/exports?${params.toString()}`,
    `export-demandes-mairie-${today}.${extension}`,
  );
}
