'use client';

import { useEffect, useId, useRef, useState } from 'react';
import FeoAvatar from '@/components/chatbot/FeoAvatar';
import FeoComposer from '@/components/chatbot/FeoComposer';
import FeoMessageBubble from '@/components/chatbot/FeoMessageBubble';
import { FEO_SUGGESTIONS } from '@/components/chatbot/feoSuggestions';
import { IconClose, IconRestart } from '@/components/ui/icons';
import { useChatbot } from '@/hooks/useChatbot';
import { useSessionKind } from '@/hooks/useSessionKind';
import { cn } from '@/lib/utils';

/** Points animés pendant que Féo écrit, décalés les uns des autres. */
const TYPING_DOTS = ['0ms', '150ms', '300ms'] as const;

/**
 * Bulle de l'assistant Féo, en bas à droite de chaque page de l'espace associations.
 * Fenêtre non modale : la page reste utilisable, Échap la referme et rend le focus au bouton.
 */
export default function FeoWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const { messages, isSending, send, choose, retry, reset } = useChatbot();
  const isAssociation = useSessionKind() === 'association';
  const titleId = useId();
  const launcherRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const suggestions = FEO_SUGGESTIONS.filter((suggestion) => !suggestion.visitorOnly || !isAssociation);
  const showSuggestions = messages.length === 0;

  // À l'ouverture, le focus va au champ ; à la fermeture, il revient au bouton (affiché de nouveau sur mobile).
  const restoreFocus = useRef(false);
  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
    } else if (restoreFocus.current) {
      restoreFocus.current = false;
      launcherRef.current?.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages, isSending]);

  const close = () => {
    restoreFocus.current = true;
    setIsOpen(false);
  };

  return (
    <div className="print:hidden">
      {isOpen && (
        <section
          role="dialog"
          aria-labelledby={titleId}
          onKeyDown={(event) => {
            if (event.key === 'Escape') close();
          }}
          className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-white shadow-panel sm:inset-auto sm:bottom-24 sm:right-5 sm:h-chat-panel sm:max-h-chat-panel-max sm:w-100 sm:rounded-panel sm:border sm:border-line"
        >
          <header className="flex items-center gap-3 bg-primary px-4 py-3 text-white">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-pill bg-white">
              <FeoAvatar className="h-9 w-9" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 id={titleId} className="truncate text-body font-black">
                Féo, votre assistant
              </h2>
              <p className="flex items-center gap-1.5 truncate text-meta text-white/80">
                <span className="h-2 w-2 rounded-pill bg-brand-dot" aria-hidden="true" />
                Démarches des associations
              </p>
            </div>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={reset}
                aria-label="Nouvelle conversation"
                title="Nouvelle conversation"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-pill transition-colors hover:bg-white/15"
              >
                <IconRestart className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={close}
              aria-label="Fermer l’assistant"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-pill transition-colors hover:bg-white/15"
            >
              <IconClose className="h-4 w-4" />
            </button>
          </header>

          <div className="flex-1 overflow-y-auto px-4 py-4">
            <div className="flex items-end gap-2">
              <FeoAvatar className="h-8 w-8 shrink-0" />
              <p className="max-w-10/12 rounded-card rounded-bl-soft bg-paper px-4 py-2.5 text-sm leading-copy text-ink">
                Bonjour, je suis Féo ! Je vous guide dans vos démarches auprès de la mairie de Feytiat.
                Posez votre question ou choisissez un sujet.
              </p>
            </div>

            {showSuggestions && (
              <ul className="mt-3 flex flex-wrap gap-2 pl-10" aria-label="Suggestions">
                {suggestions.map((suggestion) => (
                  <li key={suggestion.id}>
                    <button
                      type="button"
                      onClick={() => choose(suggestion.id, suggestion.label)}
                      disabled={isSending}
                      className="cursor-pointer rounded-pill border border-primary/30 bg-primary-soft px-3.5 py-2 text-meta font-bold text-primary transition-colors hover:border-primary hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {suggestion.label}
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <ol className="mt-4 space-y-4" role="log" aria-live="polite" aria-label="Conversation avec Féo">
              {messages.map((message) => (
                <FeoMessageBubble key={message.id} message={message} onNavigate={() => setIsOpen(false)} onRetry={retry} />
              ))}
            </ol>

            {isSending && (
              <p className="mt-4 flex items-center gap-2 text-meta text-muted" role="status">
                <FeoAvatar className="h-8 w-8 shrink-0" />
                <span className="flex gap-1" aria-hidden="true">
                  {TYPING_DOTS.map((delay) => (
                    <span
                      key={delay}
                      className="h-1.5 w-1.5 rounded-pill bg-muted motion-safe:animate-bounce"
                      style={{ animationDelay: delay }}
                    />
                  ))}
                </span>
                <span className="sr-only">Féo écrit sa réponse…</span>
              </p>
            )}
            <div ref={endRef} />
          </div>

          <FeoComposer inputRef={inputRef} isSending={isSending} onSend={send} />
        </section>
      )}

      <button
        ref={launcherRef}
        type="button"
        onClick={() => (isOpen ? close() : setIsOpen(true))}
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Fermer l’assistant Féo' : 'Ouvrir l’assistant Féo'}
        className={cn(
          'group fixed bottom-5 right-5 z-40 flex cursor-pointer items-center gap-2 rounded-pill bg-white p-1.5 shadow-panel ring-1 ring-line transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
          isOpen && 'max-sm:hidden',
        )}
      >
        <span className="flex h-12 w-12 items-center justify-center rounded-pill bg-primary-soft">
          <FeoAvatar className="h-11 w-11 transition-transform group-hover:rotate-6" />
        </span>
        <span className="hidden pr-3 text-sm font-bold text-ink sm:inline">
          {isOpen ? 'Fermer' : 'Une question ? Féo'}
        </span>
      </button>
    </div>
  );
}
