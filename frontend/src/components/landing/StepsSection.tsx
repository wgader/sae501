import BrandDot from './ui/BrandDot';
import LandingContainer from './ui/LandingContainer';
import Reveal from './ui/Reveal';
import SectionTitle from './ui/SectionTitle';
import StepCard from './StepCard';
import { LANDING_ANCHORS, LANDING_STEPS } from './landingContent';

/** Trois étapes en cartes colorées : de l'inscription aux premières demandes. */
export default function StepsSection() {
  return (
    <section id={LANDING_ANCHORS.steps} aria-labelledby="steps-title" className="scroll-mt-28 bg-paper py-24 sm:py-32">
      <LandingContainer>
        <Reveal>
          <SectionTitle
            id="steps-title"
            align="center"
            title={<>Prêt en trois étapes<BrandDot /></>}
            text="De l’inscription à la première demande, sans papier ni déplacement en mairie."
          />
        </Reveal>

        <ol className="mt-16 grid gap-6 md:grid-cols-3">
          {LANDING_STEPS.map((step, index) => (
            <li key={step.id}>
              <Reveal delay={index * 0.12} className="h-full">
                <StepCard step={step} index={index} />
              </Reveal>
            </li>
          ))}
        </ol>
      </LandingContainer>
    </section>
  );
}
