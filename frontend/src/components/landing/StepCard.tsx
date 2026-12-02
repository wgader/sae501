import { cva } from 'class-variance-authority';
import StepIllustration from './illustrations/StepIllustration';
import type { LandingStep } from './landingContent';

const cardVariants = cva('group relative flex h-full flex-col overflow-hidden rounded-panel p-6 transition-transform duration-300 hover:-translate-y-1 sm:p-8', {
  variants: {
    tone: {
      grants: 'bg-module-grants text-ink',
      rooms: 'bg-module-rooms text-ink',
      equipment: 'bg-module-equipment text-white',
      events: 'bg-module-events text-ink',
    },
  },
});

const badgeVariants = cva('flex size-11 shrink-0 items-center justify-center rounded-pill text-lg font-black', {
  variants: {
    tone: {
      grants: 'bg-white text-ink',
      rooms: 'bg-white text-ink',
      equipment: 'bg-white text-module-equipment',
      events: 'bg-white text-primary',
    },
  },
});

/** Une étape : numéro, aperçu de l'écran concerné, titre et phrase d'explication. */
export default function StepCard({ step, index }: { step: LandingStep; index: number }) {
  return (
    <article className={cardVariants({ tone: step.tone })}>
      <div className="flex items-center justify-between">
        <span className={badgeVariants({ tone: step.tone })}>{index + 1}</span>
        <span className="text-label font-bold uppercase tracking-label opacity-70">Étape {index + 1}</span>
      </div>
      <div className="flex flex-1 items-center justify-center py-8 transition-transform duration-300 group-hover:scale-105">
        <StepIllustration step={step.id} />
      </div>
      <h3 className="text-2xl font-black tracking-subheading">{step.title}</h3>
      <p className="mt-2 text-body leading-copy opacity-80">{step.text}</p>
    </article>
  );
}
