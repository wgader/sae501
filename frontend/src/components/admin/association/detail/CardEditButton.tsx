import { IconEdit } from '@/components/ui/icons';

/** Petit bouton « Modifier » placé dans l'en-tête d'une carte de la fiche association. */
export default function CardEditButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex cursor-pointer items-center gap-1.5 rounded-control px-2.5 py-1.5 text-meta font-bold text-primary transition-colors hover:bg-primary-soft"
    >
      <IconEdit className="size-3.5" />
      Modifier
    </button>
  );
}
