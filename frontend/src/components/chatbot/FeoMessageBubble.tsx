import Link from 'next/link';
import FeoAvatar from '@/components/chatbot/FeoAvatar';
import FeoContactCard from '@/components/chatbot/FeoContactCard';
import { IconArrowRight, IconInfo } from '@/components/ui/icons';
import type { FeoMessage } from '@/hooks/useChatbot';
import { cn } from '@/lib/utils';

type FeoMessageBubbleProps = {
  message: FeoMessage;
  onNavigate: () => void;
  onRetry: (message: FeoMessage) => void;
};

/** Seules les pages du site sont accessibles depuis un bouton de Féo. */
const isInternalPath = (path: string) => path.startsWith('/') && !path.startsWith('//');

/** Une réponse de Féo (avec ses boutons) ou une question de la personne. */
export default function FeoMessageBubble({ message, onNavigate, onRetry }: FeoMessageBubbleProps) {
  if (message.role === 'user') {
    return (
      <li className="flex justify-end">
        <p className="max-w-10/12 whitespace-pre-line break-words rounded-card rounded-br-soft bg-primary px-4 py-2.5 text-sm leading-copy text-white">
          <span className="sr-only">Vous : </span>
          {message.text}
        </p>
      </li>
    );
  }

  const actions = (message.actions ?? []).filter((action) => isInternalPath(action.path));
  const isError = message.retry !== undefined;

  return (
    <li className="flex items-end gap-2">
      <FeoAvatar className="h-8 w-8 shrink-0" />
      <div className="min-w-0 max-w-10/12">
        <div
          className={cn(
            'rounded-card rounded-bl-soft px-4 py-2.5 text-sm leading-copy',
            isError ? 'border border-danger/30 bg-module-grants text-ink' : 'bg-paper text-ink',
          )}
        >
          <p className="whitespace-pre-line break-words">
            <span className="sr-only">Féo : </span>
            {message.text}
          </p>
          {message.contact && <FeoContactCard contact={message.contact} />}
          {message.degraded && (
            <p className="mt-2 flex items-center gap-1.5 text-meta text-muted">
              <IconInfo className="h-3.5 w-3.5 shrink-0" />
              Mode simplifié : l’assistant intelligent est momentanément indisponible.
            </p>
          )}
        </div>
        {actions.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-2">
            {actions.map((action) => (
              <li key={action.id}>
                <Link
                  href={action.path}
                  onClick={onNavigate}
                  className="inline-flex items-center gap-1.5 rounded-pill bg-primary px-3.5 py-2 text-meta font-bold text-white transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  {action.label}
                  <IconArrowRight className="h-3.5 w-3.5" />
                </Link>
              </li>
            ))}
          </ul>
        )}
        {isError && (
          <button
            type="button"
            onClick={() => onRetry(message)}
            className="mt-2 cursor-pointer rounded-pill border border-line bg-white px-3.5 py-2 text-meta font-bold text-ink transition-colors hover:bg-paper"
          >
            Réessayer
          </button>
        )}
      </div>
    </li>
  );
}
