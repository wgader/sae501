import { IconClock, IconEmail, IconTelephone } from '@/components/ui/icons';
import type { ChatbotContact } from '@/lib/api/types';

/** Coordonnées du service vie associative, proposées quand Féo ne sait pas répondre. */
export default function FeoContactCard({ contact }: { contact: ChatbotContact }) {
  const phoneHref = contact.phone ? `tel:${contact.phone.replace(/[^\d+]/g, '')}` : null;

  return (
    <address className="mt-3 space-y-2 rounded-soft border border-line bg-white p-3 text-sm not-italic text-ink">
      <p className="flex items-center gap-2">
        <IconEmail className="h-4 w-4 shrink-0 text-primary" />
        <a href={`mailto:${contact.email}`} className="break-all font-semibold text-primary underline underline-offset-2">
          {contact.email}
        </a>
      </p>
      {contact.phone && phoneHref && (
        <p className="flex items-center gap-2">
          <IconTelephone className="h-4 w-4 shrink-0 text-primary" />
          <a href={phoneHref} className="font-semibold text-primary underline underline-offset-2">
            {contact.phone}
          </a>
        </p>
      )}
      {contact.hours && (
        <p className="flex items-start gap-2 text-muted">
          <IconClock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <span>{contact.hours}</span>
        </p>
      )}
    </address>
  );
}
