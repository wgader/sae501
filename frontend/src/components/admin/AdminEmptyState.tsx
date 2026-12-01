import type { ReactNode } from 'react';

interface AdminEmptyStateProps {
  title: string;
  description: ReactNode;
  children?: ReactNode;
}

export default function AdminEmptyState({
  title,
  description,
  children,
}: AdminEmptyStateProps) {
  return (
    <section className="rounded-card border border-line bg-paper py-16 text-center">
      <p className="text-base font-bold text-ink">{title}</p>
      <p className="mt-2 text-sm text-muted">{description}</p>
      {children}
    </section>
  );
}
