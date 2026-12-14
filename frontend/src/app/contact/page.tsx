import ContactForm from '@/components/contact/ContactForm';
import PublicHeader from '@/components/landing/PublicHeader';
import BrandDot from '@/components/landing/ui/BrandDot';
import LandingContainer from '@/components/landing/ui/LandingContainer';
import LandingLink from '@/components/landing/ui/LandingLink';

const CONTACT_EMAIL = 'contact@ville-feytiat.fr';

export default function ContactPage() {
  return (
    <div className="min-h-screen w-full bg-paper text-ink antialiased selection:bg-accent selection:text-ink">
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-60 focus:rounded-control focus:bg-ink focus:px-4 focus:py-3 focus:text-white"
      >
        Aller au contenu
      </a>
      <PublicHeader />

      <main id="contenu" className="pt-36 pb-24 sm:pt-44 sm:pb-32">
        <LandingContainer className="grid gap-12 lg:grid-cols-5 lg:gap-16">
          <header className="lg:col-span-2">
            <p className="text-label font-bold uppercase tracking-eyebrow text-primary">Espace associations · Feytiat</p>
            <h1 className="mt-4 text-5xl font-black tracking-heading text-balance text-ink sm:text-6xl">
              Écrivez-nous<BrandDot />
            </h1>
            <p className="mt-6 max-w-md text-body-lg leading-copy text-muted">
              Une question sur vos démarches ou les services municipaux ? Laissez-nous un message, nous vous répondons
              dès que possible.
            </p>

            <ul className="mt-10 space-y-4">
              <li className="rounded-card bg-white p-6 shadow-card">
                <p className="text-label font-bold uppercase tracking-eyebrow text-muted">Par e-mail</p>
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="mt-2 inline-block text-body-lg font-black text-primary underline-offset-4 hover:underline"
                >
                  {CONTACT_EMAIL}
                </a>
              </li>
              <li className="rounded-card bg-white p-6 shadow-card">
                <p className="text-label font-bold uppercase tracking-eyebrow text-muted">Déjà inscrit ?</p>
                <p className="mt-2 text-body leading-copy text-muted">
                  Suivez vos demandes et échangez avec la mairie depuis votre espace.
                </p>
                <LandingLink href="/connexion" variant="secondary" size="sm" className="mt-4 rounded-pill">
                  Se connecter
                </LandingLink>
              </li>
            </ul>
          </header>

          <section
            aria-labelledby="contact-form-title"
            className="rounded-panel bg-white p-6 shadow-panel sm:p-10 lg:col-span-3"
          >
            <h2 id="contact-form-title" className="text-2xl font-black tracking-heading text-ink">
              Votre message
            </h2>
            <div className="mt-6">
              <ContactForm />
            </div>
          </section>
        </LandingContainer>
      </main>
    </div>
  );
}
