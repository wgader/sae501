import type { ReactNode } from 'react';
import { fieldControlVariants, fieldHintVariants, fieldLabelVariants } from '@/components/admin/campaign/fieldStyles';
import Button from '@/components/ui/Button';
import { cn } from '@/lib/utils';

interface AdminDecisionCardProps {
  isPending: boolean;
  isUpdating: boolean;
  message: string;
  onMessageChange: (message: string) => void;
  messageLabel?: string;
  messageHint: string;
  messageRequiredOnRefuse?: boolean;
  messageMaxLength?: number;
  amount?: {
    value: string;
    onChange: (value: string) => void;
    hint: string;
  };
  onAccept?: () => void;
  onRefuse?: () => void;
  accepted?: boolean;
  onCancel?: () => void;
  cancelLabel?: string;
  finalContent?: ReactNode;
}

export default function AdminDecisionCard({
  isPending,
  isUpdating,
  message,
  onMessageChange,
  messageLabel = 'Message à l’association',
  messageHint,
  messageRequiredOnRefuse = true,
  messageMaxLength = 2000,
  amount,
  onAccept,
  onRefuse,
  accepted = false,
  onCancel,
  cancelLabel = 'Annuler la réservation',
  finalContent,
}: AdminDecisionCardProps) {
  const refusalDisabled = isUpdating || (messageRequiredOnRefuse && message.trim() === '');

  return (
    <aside aria-labelledby="request-decision-title" className="space-y-4 rounded-card border border-line bg-white p-5 shadow-card sm:p-6 lg:sticky lg:top-6 lg:col-span-4">
      <div>
        <h2 id="request-decision-title" className="text-lg font-black text-ink">Décision</h2>
        <p className="mt-1 text-body-sm text-muted">L’association est prévenue par e-mail.</p>
      </div>

      {isPending ? (
        <>
          {amount && (
            <div>
              <label htmlFor="admin-decision-amount" className={fieldLabelVariants()}>Montant accordé (€)</label>
              <input
                id="admin-decision-amount"
                inputMode="decimal"
                value={amount.value}
                disabled={isUpdating}
                onChange={(event) => amount.onChange(event.target.value)}
                className={fieldControlVariants()}
              />
              <p className={fieldHintVariants()}>{amount.hint}</p>
            </div>
          )}
          <div>
            <label htmlFor="admin-decision-message" className={fieldLabelVariants()}>{messageLabel}</label>
            <textarea
              id="admin-decision-message"
              value={message}
              rows={4}
              maxLength={messageMaxLength}
              aria-required={messageRequiredOnRefuse}
              disabled={isUpdating}
              onChange={(event) => onMessageChange(event.target.value)}
              className={fieldControlVariants()}
            />
            <p className={fieldHintVariants()}>{messageHint}</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {onRefuse && (
              <Button variant="danger" disabled={refusalDisabled} onClick={onRefuse}>
                Refuser
              </Button>
            )}
            {onAccept && <Button disabled={isUpdating} onClick={onAccept}>Accepter</Button>}
          </div>
        </>
      ) : (
        <div className={cn('space-y-3 rounded-soft bg-paper p-4 text-body-sm text-ink')}>
          {finalContent ?? <p className="font-semibold">Cette demande a déjà été traitée.</p>}
          {accepted && onCancel && (
            <Button variant="secondary" disabled={isUpdating} onClick={onCancel}>
              {cancelLabel}
            </Button>
          )}
        </div>
      )}
    </aside>
  );
}
