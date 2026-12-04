'use client';

import { useCallback, useRef, useState } from 'react';
import { askChatbot, type ChatbotQuestion } from '@/lib/api/chatbot';
import type { ChatbotAction, ChatbotContact, ChatbotHistoryItem } from '@/lib/api/types';
import { logger } from '@/lib/logger';

export type FeoMessage = {
  id: number;
  role: 'user' | 'assistant';
  text: string;
  actions?: ChatbotAction[];
  contact?: ChatbotContact | null;
  degraded?: boolean;
  /** Question à renvoyer quand la réponse a échoué. */
  retry?: ChatbotQuestion;
};

/** Nombre d'échanges renvoyés à l'API pour garder le fil (l'API en garde 6 au plus). */
const HISTORY_SIZE = 6;

function historyOf(messages: FeoMessage[]): ChatbotHistoryItem[] {
  return messages
    .filter((message) => message.retry === undefined)
    .slice(-HISTORY_SIZE)
    .map(({ role, text }) => ({ role, content: text }));
}

/**
 * Conversation avec Féo, gardée en mémoire le temps de la visite seulement : rien n'est écrit
 * dans le navigateur, et une nouvelle conversation efface tout.
 */
export function useChatbot() {
  const [messages, setMessages] = useState<FeoMessage[]>([]);
  const [isSending, setIsSending] = useState(false);
  const nextId = useRef(1);

  const append = useCallback((message: Omit<FeoMessage, 'id'>) => {
    const id = nextId.current++;
    setMessages((current) => [...current, { ...message, id }]);
  }, []);

  const ask = useCallback(async (question: ChatbotQuestion) => {
    setIsSending(true);
    try {
      const reply = await askChatbot(question);
      append({
        role: 'assistant',
        text: reply.answer,
        actions: reply.actions,
        contact: reply.contact,
        degraded: reply.degraded,
      });
    } catch (error) {
      logger.error('Assistant Féo : réponse impossible', error);
      append({
        role: 'assistant',
        text: error instanceof Error ? error.message : 'Féo ne répond pas pour le moment.',
        retry: question,
      });
    } finally {
      setIsSending(false);
    }
  }, [append]);

  const send = useCallback((text: string) => {
    const message = text.trim();
    if (message === '' || isSending) return;
    const history = historyOf(messages);
    append({ role: 'user', text: message });
    void ask({ message, history });
  }, [append, ask, isSending, messages]);

  const choose = useCallback((suggestion: string, label: string) => {
    if (isSending) return;
    append({ role: 'user', text: label });
    void ask({ suggestion });
  }, [append, ask, isSending]);

  const retry = useCallback((message: FeoMessage) => {
    if (message.retry === undefined || isSending) return;
    setMessages((current) => current.filter((item) => item.id !== message.id));
    void ask(message.retry);
  }, [ask, isSending]);

  const reset = useCallback(() => setMessages([]), []);

  return { messages, isSending, send, choose, retry, reset };
}
