import React from 'react';
import { cn } from '@/lib/utils';

export function Eyebrow({
  children,
  className,
  light = false,
}: {
  children: React.ReactNode;
  className?: string;
  light?: boolean;
}) {
  return (
    <div
      className={cn(
        'inline-flex items-center gap-2.5 text-[13px] font-medium tracking-tight',
        light ? 'text-white/80' : 'text-[#5A5F6A]',
        className
      )}
    >
      <span
        className="h-2 w-2 shrink-0 rounded-[2px] bg-[#1463FF]"
        aria-hidden="true"
      />
      <span>{children}</span>
    </div>
  );
}
