'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowUpRight, Star } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { ProductImage } from '@/components/ui/ProductImage';
import { MATERIAL_OPTIONS } from '@/features/pricing/options';
import { calculateMattressPrice } from '@/features/pricing/pricing-engine';
import { useStoreSettings } from '@/features/settings/settings-context';
import { formatMinorCurrency } from '@/lib/currency';
import type { Product, Review } from '@/types/domain';

interface ProductCardProps {
  product: Product;
  approvedReviews?: Review[];
}

export function ProductCard({ product, approvedReviews = [] }: ProductCardProps) {
  const { settings } = useStoreSettings();

  const defaultPrice = calculateMattressPrice(product, product.defaultConfiguration);
  const reviewCount = approvedReviews.length;
  const avgRating =
    reviewCount > 0
      ? approvedReviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount
      : null;

  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-black/8 bg-white p-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-black/20 hover:shadow-[0_18px_36px_-22px_rgba(14,14,17,0.2)]">
      <Link href={`/product/${product.slug}`} className="relative block">
        <ProductImage
          images={product.images}
          productName={product.name}
          category={product.category}
          aspectRatio="4/3"
          hoverZoom
        />
        <span
          aria-hidden="true"
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#0E0E11] shadow-sm transition-transform duration-200 group-hover:scale-105 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
        >
          <ArrowUpRight className="h-4 w-4" />
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-3 pt-4">
        <div className="flex min-h-[24px] items-center justify-between gap-2">
          <Badge variant="neutral">{product.category}</Badge>
          {avgRating !== null && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0E0E11]">
              <Star className="h-3.5 w-3.5 fill-[#1463FF] text-[#1463FF]" aria-hidden="true" />
              <span>{avgRating.toFixed(1)}</span>
              <span className="text-[#5A5F6A]">({reviewCount})</span>
            </span>
          )}
        </div>

        <Link href={`/product/${product.slug}`} className="mt-3 block">
          <h3 className="text-lg font-bold tracking-tight text-[#0E0E11] transition-colors group-hover:text-[#1463FF]">
            {product.name}
          </h3>
        </Link>

        <p className="mt-1.5 line-clamp-2 min-h-[40px] text-sm leading-relaxed text-[#5A5F6A]">
          {product.subtitle}
        </p>

        <div className="mt-3.5 flex flex-wrap gap-1.5">
          {product.supportedMaterials.map((mat) => (
            <span
              key={mat}
              className="rounded-full border border-black/8 bg-[#F4F5F8] px-2.5 py-0.5 text-[11px] font-medium text-[#424650]"
            >
              {MATERIAL_OPTIONS[mat]?.label ?? mat}
            </span>
          ))}
        </div>

        <div className="mt-auto pt-5">
          <div className="flex items-end justify-between border-t border-black/8 pt-4">
            <div>
              <p className="text-[11px] font-medium text-[#5A5F6A]">Starting from</p>
              <p className="text-lg font-bold tracking-tight text-[#0E0E11] tabular-nums">
                {formatMinorCurrency(
                  product.basePriceMinor,
                  settings.currency,
                  settings.locale
                )}
              </p>
              <p className="text-[11px] text-[#5A5F6A]">
                {product.defaultConfiguration.size} default:{' '}
                {formatMinorCurrency(
                  defaultPrice.unitPriceMinor,
                  settings.currency,
                  settings.locale
                )}
              </p>
            </div>

            <Link
              href={`/product/${product.slug}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0E0E11] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1463FF]"
            >
              <span>Configure</span>
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
