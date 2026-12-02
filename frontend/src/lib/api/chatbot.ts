import { ApiError, apiFetch, request } from './client';
import { readSession } from '@/lib/session';
import type {
  ChatbotHistoryItem,
  ChatbotReply,
  ChatbotSupportSettings,
  ChatbotUnresolvedList,
} from './types';

export type ChatbotQuestion =
  | { suggestion: string }
  | { message: string; history: ChatbotHistoryItem[] };

const UNAVAILABLE_MESSAGE = 'Féo ne répond pas pour le moment. Réessayez dans un instant ou contactez la mairie.';

async function postMessage(question: ChatbotQuestion, withSession: boolean): Promise<Response> {
  return apiFetch('/api/chatbot/message', {
    method: 'POST',
    body: JSON.stringify(question),
    // Sans session, aucun cookie n'est envoyé : la question reste anonyme.
    credentials: withSession ? 'include' : 'omit',
  });
}

/**
 * Question à l'assistant, connecté ou non. Une session expirée ne bloque pas Féo : la question
 * repart sans cookie et la réponse s'adresse alors à un visiteur.
 */
export async function askChatbot(question: ChatbotQuestion): Promise<ChatbotReply> {
  let response: Response;
  try {
    const withSession = readSession()?.kind === 'association';
    response = await postMessage(question, withSession);
    if (response.status === 401 && withSession) {
      response = await postMessage(question, false);
    }
  } catch {
    throw new ApiError(UNAVAILABLE_MESSAGE, 0);
  }

  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      typeof data === 'object' && data !== null && 'message' in data && typeof data.message === 'string'
        ? data.message
        : UNAVAILABLE_MESSAGE;
    throw new ApiError(message, response.status, data);
  }

  return data as ChatbotReply;
}

export function getChatbotSettings(): Promise<ChatbotSupportSettings> {
  return request<ChatbotSupportSettings>('/api/admin/chatbot/settings');
}

export function updateChatbotSettings(input: {
  email: string;
  phone: string | null;
  hours: string | null;
}): Promise<ChatbotSupportSettings> {
  return request<ChatbotSupportSettings>('/api/admin/chatbot/settings', {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export function getChatbotUnresolvedQuestions(): Promise<ChatbotUnresolvedList> {
  return request<ChatbotUnresolvedList>('/api/admin/chatbot/unresolved');
}

export async function deleteChatbotUnresolvedQuestion(id: number): Promise<void> {
  await request<null>(`/api/admin/chatbot/unresolved/${id}`, { method: 'DELETE' });
}
