import BrandDot from './ui/BrandDot';
import LandingContainer from './ui/LandingContainer';
import Reveal from './ui/Reveal';
import SectionTitle from './ui/SectionTitle';
import ContributorGroup from './ContributorGroup';
import TeamMemberCard from './TeamMemberCard';
import { LANDING_ANCHORS, LANDING_STUDENT_GROUPS, LANDING_TEAM } from './landingContent';

/** L'équipe étudiante qui a conçu et développé la plateforme, puis les étudiants qui y ont contribué. */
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

        <ul className="mt-16 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {LANDING_TEAM.map((member, index) => (
            <li key={member.name}>
              <Reveal delay={index * 0.08}>
                <TeamMemberCard member={member} />
              </Reveal>
            </li>
          ))}
        </ul>

        <Reveal>
          <section aria-labelledby="contributors-title" className="mt-24 rounded-panel bg-paper p-6 sm:p-10 lg:p-12">
            <div className="mx-auto max-w-xl text-center">
              <h3 id="contributors-title" className="text-3xl font-black tracking-heading text-balance text-ink">
                Ils ont contribué au projet
              </h3>
              <p className="mt-3 text-body-lg leading-copy text-muted">
                D’autres étudiant·es ont aussi apporté leur contribution à la plateforme.
              </p>
            </div>

            <div className="mt-10 grid gap-6 lg:grid-cols-2">
              {LANDING_STUDENT_GROUPS.map((group, index) => (
                <ContributorGroup key={group.title} group={group} headingId={`contributors-group-${index}`} />
              ))}
            </div>
          </section>
        </Reveal>
      </LandingContainer>
    </section>
  );
}
