import React from 'react';
import { cn } from '@/lib/utils';

export type BadgeVariant =
  | 'blue'
  | 'dark'
  | 'green'
  | 'neutral'
  | 'amber'
  | 'danger'
  | 'glass';

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  blue: 'bg-[#1463FF]/10 text-[#1463FF] border-[#1463FF]/20',
  dark: 'bg-[#0E0E11] text-white border-[#0E0E11]',
  green: 'bg-[#10B981]/10 text-[#059669] border-[#10B981]/25',
  neutral: 'bg-[#F4F5F8] text-[#5A5F6A] border-black/10',
  amber: 'bg-amber-50 text-amber-900 border-amber-200',
  danger: 'bg-red-50 text-red-700 border-red-200',
  glass: 'bg-white/80 backdrop-blur-md text-[#0E0E11] border-black/10',
};

export function Badge({
  variant = 'neutral',
  className,
  children,
}: {
  variant?: BadgeVariant;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight',
        BADGE_CLASSES[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
