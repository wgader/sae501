import BrandDot from './ui/BrandDot';
import LandingContainer from './ui/LandingContainer';
import Reveal from './ui/Reveal';
import SectionTitle from './ui/SectionTitle';
import TeamMemberCard from './TeamMemberCard';
import { LANDING_ANCHORS, LANDING_STUDENT_GROUPS, LANDING_TEAM } from './landingContent';

/** L'équipe étudiante qui a conçu et développé la plateforme. */
export default function TeamSection() {
  return (
    <section id={LANDING_ANCHORS.team} aria-labelledby="team-title" className="scroll-mt-28 bg-white py-24 sm:py-32">
      <LandingContainer>
        <Reveal>
          <SectionTitle
            id="team-title"
            align="center"
            title={<>L’équipe<BrandDot /></>}
            text="Une équipe d’étudiants a conçu, designé et développé cette plateforme pour la Ville de Feytiat."
          />
        </Reveal>

        <h3 className="text-center text-xl font-black text-ink">Étudiant·e en BUT MMI</h3>
        <ul className="mt-16 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {LANDING_TEAM.map((member, index) => (
            <li key={member.name}>
              <Reveal delay={index * 0.08}>
                <TeamMemberCard member={member} />
              </Reveal>
            </li>
          ))}
        </ul>

        <div className="mt-20 space-y-12">
          {LANDING_STUDENT_GROUPS.map((group, index) => (
            <section
              key={group.title || `group-${index}`}
              aria-labelledby={group.title ? `student-group-${index}` : undefined}
            >
              {/* Un groupe sans titre prolonge la liste précédente : pas de titre vide pour les lecteurs d'écran. */}
              {group.title && (
                <h3 id={`student-group-${index}`} className="text-center text-xl font-black text-ink">
                  {group.title}
                </h3>
              )}
              {group.names.length > 0 && (
                <ul className="mt-6 grid gap-x-8 gap-y-3 text-center text-base font-semibold text-ink sm:grid-cols-2 lg:grid-cols-4">
                  {group.names.map((name) => <li key={name}>{name}</li>)}
                </ul>
              )}
            </section>
          ))}
        </div>
      </LandingContainer>
    </section>
  );
}
