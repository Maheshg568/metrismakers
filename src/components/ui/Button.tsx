import React from 'react';
import { cn } from '@/lib/utils';

export type ButtonVariant =
  | 'primary'
  | 'accent'
  | 'outline'
  | 'ghost'
  | 'danger';

export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#0E0E11] text-white hover:bg-[#1E1E24] active:scale-[0.98]',
  accent:
    'bg-[#1463FF] text-white hover:bg-[#0E52DB] active:scale-[0.98]',
  outline:
    'border border-black/15 bg-white text-[#0E0E11] hover:border-black/30 hover:bg-[#F4F5F8]',
  ghost:
    'text-[#5A5F6A] hover:bg-[#F4F5F8] hover:text-[#0E0E11]',
  danger:
    'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'px-3.5 py-2 text-xs rounded-full',
  md: 'px-5 py-2.5 text-sm rounded-full',
  lg: 'px-6 py-3.5 text-sm rounded-full',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 font-semibold transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-50',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className
      )}
      {...props}
    />
  );
}
