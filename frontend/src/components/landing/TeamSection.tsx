import BrandDot from './ui/BrandDot';
import LandingContainer from './ui/LandingContainer';
import Reveal from './ui/Reveal';
import SectionTitle from './ui/SectionTitle';
import TeamMemberCard from './TeamMemberCard';
import { LANDING_ANCHORS, LANDING_TEAM } from './landingContent';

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
            text="Quatre étudiants en BUT MMI ont conçu, designé et développé cette plateforme pour la Ville de Feytiat."
          />
        </Reveal>

        <ul className="mt-16 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {LANDING_TEAM.map((member, index) => (
            <li key={member.name}>
              <Reveal delay={index * 0.08}>
                <TeamMemberCard member={member} />
              </Reveal>
            </li>
          ))}
        </ul>
      </LandingContainer>
    </section>
  );
}
