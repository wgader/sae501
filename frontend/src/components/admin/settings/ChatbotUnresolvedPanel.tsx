'use client';

import { useEffect, useState } from 'react';
import SettingsCard from '@/components/admin/settings/SettingsCard';
import Notice from '@/components/ui/Notice';
import { IconCheck } from '@/components/ui/icons';
import { deleteChatbotUnresolvedQuestion, getChatbotUnresolvedQuestions } from '@/lib/api';
import type { ChatbotUnresolvedList } from '@/lib/api/types';
import { logger } from '@/lib/logger';

const dateFormatter = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' });

/** Questions sans réponse de Féo, anonymisées : de quoi compléter la FAQ. */
export default function ChatbotUnresolvedPanel() {
  const [list, setList] = useState<ChatbotUnresolvedList | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [removing, setRemoving] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    getChatbotUnresolvedQuestions()
      .then((data) => {
        if (active) setList(data);
      })
      .catch((loadError: unknown) => {
        logger.error('Chargement des questions sans réponse impossible', loadError);
        if (active) setError('Impossible de charger les questions sans réponse.');
      });
    return () => {
      active = false;
    };
  }, []);

  async function markHandled(id: number) {
    setRemoving(id);
    setError(null);
    try {
      await deleteChatbotUnresolvedQuestion(id);
      setList((current) =>
        current ? { ...current, total: current.total - 1, items: current.items.filter((item) => item.id !== id) } : current,
      );
    } catch (removeError) {
      logger.error('Suppression d’une question sans réponse impossible', removeError);
      setError('La question n’a pas pu être retirée. Réessayez dans un instant.');
    } finally {
      setRemoving(null);
    }
  }

  const description = list
    ? `Questions auxquelles Féo n’a pas su répondre, sans nom ni coordonnées. Ajoutez les plus fréquentes à la FAQ : Féo s’en sert aussitôt. Conservées ${list.retentionDays} jours.`
    : 'Questions auxquelles Féo n’a pas su répondre, sans nom ni coordonnées.';

  return (
    <SettingsCard title="Questions sans réponse" description={description}>
      {error && <Notice tone="danger">{error}</Notice>}
      {!list && !error && <p className="text-body-sm text-muted" role="status">Chargement…</p>}
      {list && list.items.length === 0 && (
        <p className="text-body-sm text-muted">Aucune question en attente : Féo a répondu à tout le monde.</p>
      )}
      {list && list.items.length > 0 && (
        <>
          <p className="mb-3 text-body-sm text-muted">
            {list.total > list.items.length
              ? `${list.items.length} plus récentes sur ${list.total}`
              : `${list.total} question${list.total > 1 ? 's' : ''}`}
          </p>
          <ul className="divide-y divide-line rounded-soft border border-line">
            {list.items.map((item) => (
              <li key={item.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="break-words text-body-sm text-ink">{item.question}</p>
                  <p className="mt-0.5 text-meta text-muted">
                    <time dateTime={item.createdAt}>{dateFormatter.format(new Date(item.createdAt))}</time>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void markHandled(item.id)}
                  disabled={removing === item.id}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 self-start rounded-pill border border-line bg-white px-3 py-1.5 text-meta font-bold text-ink transition-colors hover:bg-paper disabled:cursor-not-allowed disabled:opacity-50 sm:self-auto"
                >
                  <IconCheck className="h-3.5 w-3.5" />
                  Traitée
                  <span className="sr-only"> : {item.question}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </SettingsCard>
  );
}
