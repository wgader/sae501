import { cva } from 'class-variance-authority';

/** Même hauteur que les autres contrôles de la barre d'outils du planning. */
export const planningControlVariants = cva(
  'inline-flex h-9 items-center justify-center rounded-control border border-line bg-white text-meta font-bold text-ink transition-colors hover:bg-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-soft cursor-pointer',
  {
    variants: {
      shape: {
        text: 'px-3 uppercase tracking-label',
        icon: 'w-9',
        field: 'max-w-60 px-3 font-semibold normal-case',
      },
    },
    defaultVariants: { shape: 'text' },
  },
);
