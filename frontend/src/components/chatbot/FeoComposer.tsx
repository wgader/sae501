'use client';

import { type FormEvent, type KeyboardEvent, type RefObject, useState } from 'react';
import { FEO_MESSAGE_MAX_LENGTH } from '@/components/chatbot/feoSuggestions';
import { IconArrowRight } from '@/components/ui/icons';

type FeoComposerProps = {
  inputRef: RefObject<HTMLTextAreaElement | null>;
  isSending: boolean;
  onSend: (text: string) => void;
};

/** Zone de saisie : Entrée envoie, Maj + Entrée passe à la ligne. */
export default function FeoComposer({ inputRef, isSending, onSend }: FeoComposerProps) {
  const [draft, setDraft] = useState('');
  const remaining = FEO_MESSAGE_MAX_LENGTH - draft.length;
  const canSend = draft.trim() !== '' && !isSending;

  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    if (!canSend) return;
    onSend(draft);
    setDraft('');
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) submit(event);
  };

  return (
    <form onSubmit={submit} className="border-t border-line bg-white p-3">
      <label htmlFor="feo-question" className="sr-only">
        Votre question pour Féo
      </label>
      <div className="flex items-end gap-2 rounded-card border border-line bg-paper px-3 py-2 focus-within:border-primary">
        <textarea
          id="feo-question"
          ref={inputRef}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={FEO_MESSAGE_MAX_LENGTH}
          rows={1}
          placeholder="Posez votre question…"
          aria-describedby="feo-question-hint"
          className="max-h-28 min-h-6 flex-1 resize-none bg-transparent py-1 text-sm leading-copy text-ink outline-none placeholder:text-muted field-sizing-content"
        />
        <button
          type="submit"
          disabled={!canSend}
          aria-label="Envoyer la question"
          className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-pill bg-primary text-white transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-40"
        >
          <IconArrowRight className="h-4 w-4" />
        </button>
      </div>
      <p id="feo-question-hint" className="mt-1.5 flex justify-between gap-2 px-1 text-caption text-muted">
        <span>Ne partagez pas de données personnelles (RIB, mot de passe…).</span>
        {remaining <= 100 && <span aria-live="polite">{remaining} caractères restants</span>}
      </p>
    </form>
  );
}
