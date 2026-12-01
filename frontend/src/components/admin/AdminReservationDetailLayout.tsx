import Link from 'next/link';
import type { ReactNode } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import AdminLoadingState from '@/components/admin/AdminLoadingState';
import Notice from '@/components/ui/Notice';
import { IconArrowLeft } from '@/components/ui/icons';

interface AdminReservationDetailLayoutProps {
  backHref: string;
  backLabel: string;
  loading: boolean;
  loadingLabel: string;
  error: string;
  feedback: string;
  title: string | null;
  eyebrow: string;
  status?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}

/** Structure commune des fiches de réservation de l'administration. */
export default function AdminReservationDetailLayout({
  backHref,
  backLabel,
  loading,
  loadingLabel,
  error,
  feedback,
  title,
  eyebrow,
  status,
  actions,
  children,
}: AdminReservationDetailLayoutProps) {
  return (
    <AdminLayout>
      <section className="mx-auto max-w-328 space-y-8">
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 text-meta font-bold uppercase tracking-label text-muted transition-colors hover:text-ink"
        >
          <IconArrowLeft />
          {backLabel}
        </Link>

        {loading && !title && <AdminLoadingState label={loadingLabel} />}
        {error && <Notice tone="danger">{error}</Notice>}
        {feedback && <Notice tone="success">{feedback}</Notice>}

        {title && (
          <article className="space-y-8">
            <header className="flex flex-col justify-between gap-4 border-b border-line pb-6 sm:flex-row sm:items-end">
              <div>
                <p className="text-label font-bold uppercase tracking-kicker text-primary">{eyebrow}</p>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <h1 className="text-2xl font-black uppercase tracking-wider text-ink sm:text-3xl">{title}</h1>
                  {status}
                </div>
              </div>
              {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
            </header>
            {children}
          </article>
        )}
      </section>
    </AdminLayout>
  );
}
