import Link from 'next/link';
import type { ReactNode } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';
import { IconArrowRight } from '@/components/ui/icons';

const adminListCardVariants = cva(
  'group flex items-center justify-between gap-4 rounded-card border border-line bg-white shadow-xs transition-all duration-200 hover:border-primary/40 hover:shadow-md',
  {
    variants: {
      compact: {
        true: 'p-4',
        false: 'p-5 sm:p-6',
      },
    },
    defaultVariants: { compact: false },
  },
);

interface AdminListCardProps extends VariantProps<typeof adminListCardVariants> {
  href: string;
  children: ReactNode;
  className?: string;
}

export default function AdminListCard({ href, children, compact, className }: AdminListCardProps) {
  return (
    <Link href={href} className={cn(adminListCardVariants({ compact }), className)}>
      {children}
      <span className="flex size-9 shrink-0 items-center justify-center rounded-pill text-ink transition-transform duration-200 group-hover:translate-x-1 group-hover:text-primary" aria-hidden="true">
        <IconArrowRight />
      </span>
    </Link>
  );
}
