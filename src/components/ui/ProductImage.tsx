import React from 'react';
import { cn } from '@/lib/utils';
import type { ProductImage as ProductImageType } from '@/types/domain';

interface ProductImageProps {
  images?: ProductImageType[];
  productName: string;
  category?: string;
  aspectRatio?: '4/3' | '16/10' | 'square';
  className?: string;
  priorityIndex?: number;
  hoverZoom?: boolean;
}

function getCategoryAccent(category?: string): string {
  const c = (category ?? '').toLowerCase();
  if (c.includes('coir')) return '#1463FF';
  if (c.includes('latex')) return '#10B981';
  if (c.includes('spring')) return '#0E0E11';
  if (c.includes('hybrid')) return '#1463FF';
  return '#1463FF';
}

/**
 * Reusable ProductImage component.
 * Never renders broken <img> tags, empty src="", or external stock photography.
 * Displays a Swiss-minimalist isometric mattress silhouette placeholder when no image exists.
 */
export function ProductImage({
  images,
  productName,
  category,
  aspectRatio = '4/3',
  className,
  priorityIndex = 0,
  hoverZoom = false,
}: ProductImageProps) {
  const sorted = images
    ? [...images].filter((img) => Boolean(img.url?.trim())).sort((a, b) => a.order - b.order)
    : [];
  const activeImage = sorted[priorityIndex] ?? sorted[0];

  const ratioClass =
    aspectRatio === 'square'
      ? 'aspect-square'
      : aspectRatio === '16/10'
        ? 'aspect-[16/10]'
        : 'aspect-[4/3]';

  if (activeImage && activeImage.url) {
    return (
      <div
        className={cn(
          'relative w-full overflow-hidden rounded-2xl border border-black/8 bg-[#F4F5F8]',
          ratioClass,
          className
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={activeImage.url}
          alt={activeImage.alt || productName}
          className={cn(
            'h-full w-full object-cover transition-transform duration-300',
            hoverZoom && 'group-hover:scale-[1.03]'
          )}
        />
      </div>
    );
  }

  const accent = getCategoryAccent(category);

  return (
    <div
      role="img"
      aria-label={`${productName} — product image coming soon`}
      className={cn(
        'iso-grid-bg relative flex w-full flex-col items-center justify-center overflow-hidden rounded-2xl border border-black/8 bg-[#F4F5F8] p-6 text-center select-none',
        ratioClass,
        className
      )}
    >
      {/* Subtle radial highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(255,255,255,0.9),transparent_70%)]"
      />

      {/* Tactile isometric mattress silhouette */}
      <div
        className={cn(
          'relative z-10 flex w-40 flex-col items-center transition-transform duration-300',
          hoverZoom && 'group-hover:scale-105'
        )}
      >
        <svg
          viewBox="0 0 180 100"
          className="h-24 w-40 drop-shadow-[0_12px_18px_rgba(14,14,17,0.1)]"
          fill="none"
          aria-hidden="true"
        >
          {/* Dark base */}
          <path
            d="M18 58 L90 78 L162 58 L162 72 L90 92 L18 72 Z"
            fill="#0E0E11"
          />
          {/* Electric-blue/category accent layer */}
          <path
            d="M18 46 L90 66 L162 46 L162 58 L90 78 L18 58 Z"
            fill={accent}
          />
          {/* Soft white comfort cushion */}
          <path
            d="M18 34 L90 14 L162 34 L90 54 Z"
            fill="#FFFFFF"
            stroke="rgba(14,14,17,0.15)"
            strokeWidth="1.2"
          />
          <path
            d="M18 34 L90 54 L162 34 L162 46 L90 66 L18 46 Z"
            fill="#F4F5F8"
            stroke="rgba(14,14,17,0.12)"
            strokeWidth="1"
          />
        </svg>
      </div>

      <div className="relative z-10 mt-2 space-y-0.5">
        <p className="text-[11px] font-semibold tracking-widest text-[#5A5F6A] uppercase">
          Product image coming soon
        </p>
        <p className="mx-auto max-w-[210px] truncate text-xs font-medium text-[#0E0E11]/70">
          {productName}
        </p>
      </div>
    </div>
  );
}
