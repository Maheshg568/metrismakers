import React from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';

type PillVariant = 'dark' | 'blue' | 'outline' | 'white';

interface PillLinkProps {
  href: string;
  children: React.ReactNode;
  variant?: PillVariant;
  withArrowBadge?: boolean;
  className?: string;
  onClick?: () => void;
}

const VARIANT_MAP: Record<PillVariant, string> = {
  dark: 'bg-[#0E0E11] text-white hover:bg-[#1E1E24]',
  blue: 'bg-[#1463FF] text-white hover:bg-[#0E52DB]',
  outline:
    'border border-black/15 bg-white/80 text-[#0E0E11] backdrop-blur-sm hover:border-black/30 hover:bg-white',
  white: 'bg-white text-[#0E0E11] hover:bg-[#F4F5F8]',
};

export function PillLink({
  href,
  children,
  variant = 'dark',
  withArrowBadge = false,
  className,
  onClick,
}: PillLinkProps) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={cn(
        'group inline-flex items-center justify-center gap-3 rounded-full text-sm font-semibold transition-all duration-200 active:scale-[0.98]',
        withArrowBadge ? 'py-1.5 pl-5 pr-1.5' : 'px-6 py-3.5',
        VARIANT_MAP[variant],
        className
      )}
    >
      <span>{children}</span>
      {withArrowBadge && (
        <span
          className={cn(
            'flex h-8 w-8 items-center justify-center rounded-full transition-transform duration-200 group-hover:scale-105 group-hover:translate-x-0.5 group-hover:-translate-y-0.5',
            variant === 'dark' || variant === 'blue'
              ? 'bg-white text-[#0E0E11]'
              : 'bg-[#0E0E11] text-white'
          )}
          aria-hidden="true"
        >
          <ArrowUpRight className="h-4 w-4" />
        </span>
      )}
    </Link>
  );
}
