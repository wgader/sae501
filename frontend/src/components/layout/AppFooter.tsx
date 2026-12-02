'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { IconArrowRight } from '@/components/ui/icons';
import BrandDot from '../landing/ui/BrandDot';
import LandingContainer from '../landing/ui/LandingContainer';
import { LANDING_ANCHORS } from '../landing/landingContent';

const CITY_WEBSITE_URL = 'https://www.ville-feytiat.fr';

/** Liens du pied de page, rangés par colonne. */
const COLUMNS: ReadonlyArray<{ title: string; links: ReadonlyArray<{ href: string; label: string }> }> = [
  {
    title: 'La plateforme',
    links: [
      { href: `/#${LANDING_ANCHORS.modules}`, label: 'Modules' },
      { href: `/#${LANDING_ANCHORS.steps}`, label: 'Fonctionnement' },
      { href: `/#${LANDING_ANCHORS.team}`, label: 'L’équipe' },
      { href: `/#${LANDING_ANCHORS.faq}`, label: 'Questions' },
    ],
  },
  {
    title: 'Accès',
    links: [
      { href: '/inscription', label: 'Créer un compte' },
      { href: '/connexion', label: 'Connexion association' },
      { href: '/admin', label: 'Espace agents' },
      { href: '/contact', label: 'Contact' },
    ],
  },
  {
    title: 'Informations',
    links: [
      { href: '/cgu', label: 'Conditions d’utilisation' },
      { href: '/mentions-legales', label: 'Mentions légales' },
    ],
  },
];

const linkClass = 'text-body-sm font-semibold text-muted transition-colors hover:text-primary';

/** Pied de page : présentation, liens rangés par thème et lien vers le site de la ville. */
export default function AppFooter() {
  const pathname = usePathname();

  if (pathname.startsWith('/admin')) return null;

  return (
    <footer className="border-t border-line bg-paper">
      <LandingContainer className="grid gap-12 py-14 sm:py-16 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-5">
          <Image src="/assets/logo-feytiat.svg" alt="Ville de Feytiat" width={160} height={33} className="h-8 w-auto" />
          <p className="mt-5 text-xl font-black tracking-subheading text-ink">
            L’espace des associations<BrandDot />
          </p>
          <p className="mt-2 max-w-sm text-body leading-copy text-muted">
            Subventions, salles, matériel et événements : toutes vos démarches auprès de la mairie, au même endroit.
          </p>
          <a
            href={CITY_WEBSITE_URL}
            target="_blank"
            rel="noreferrer"
            className="group mt-6 inline-flex items-center gap-2 rounded-pill border border-line bg-white px-4 py-2 text-body-sm font-bold text-ink transition-colors hover:border-primary hover:text-primary"
          >
            ville-feytiat.fr
            <IconArrowRight className="size-4 -rotate-45 transition-transform group-hover:rotate-0" />
          </a>
        </div>

        <nav aria-label="Pied de page" className="grid grid-cols-2 gap-10 sm:grid-cols-3 lg:col-span-7">
          {COLUMNS.map((column) => (
            <div key={column.title}>
              <h2 className="text-label font-bold uppercase tracking-section text-ink">{column.title}</h2>
              <ul className="mt-4 space-y-3">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className={linkClass}>{link.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </LandingContainer>

      <div className="border-t border-line">
        <LandingContainer className="flex flex-col gap-2 py-6 text-meta text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Ville de Feytiat · Espace associations</p>
          <p>Conçu et développé par des étudiants du BUT MMI.</p>
        </LandingContainer>
      </div>
    </footer>
  );
}
