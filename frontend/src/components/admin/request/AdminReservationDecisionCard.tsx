import AdminDecisionCard from '@/components/admin/request/AdminDecisionCard';

interface AdminReservationDecisionCardProps {
  isPending: boolean;
  isAccepted?: boolean;
  isUpdating: boolean;
  message: string;
  onMessageChange: (message: string) => void;
  onAccept?: () => void;
  onRefuse?: () => void;
  onCancel?: () => void;
  treatedMessage?: string;
  messageHint?: string;
  messageMaxLength?: number;
}

export default function AdminReservationDecisionCard({
  isPending,
  isAccepted = false,
  isUpdating,
  message,
  onMessageChange,
  onAccept,
  onRefuse,
  onCancel,
  treatedMessage = 'Cette demande a déjà été traitée.',
  messageHint = 'Obligatoire en cas de refus.',
  messageMaxLength,
}: AdminReservationDecisionCardProps) {
  return (
    <AdminDecisionCard
      isPending={isPending}
      isUpdating={isUpdating}
      message={message}
      onMessageChange={onMessageChange}
      messageHint={messageHint}
      messageMaxLength={messageMaxLength}
      onRefuse={onRefuse}
      onAccept={onAccept}
      accepted={isAccepted}
      onCancel={onCancel}
      finalContent={<p className="whitespace-pre-wrap">{treatedMessage}</p>}
    />
  );
}
