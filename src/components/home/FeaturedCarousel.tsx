'use client';

import React, { useRef } from 'react';
import Link from 'next/link';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { Reveal } from '@/components/motion/Reveal';
import { Eyebrow } from '@/components/ui/Eyebrow';
import { PillLink } from '@/components/ui/PillButton';
import { ProductImage } from '@/components/ui/ProductImage';
import { MATERIAL_OPTIONS } from '@/features/pricing/options';
import { useStoreSettings } from '@/features/settings/settings-context';
import { formatMinorCurrency } from '@/lib/currency';
import type { Product } from '@/types/domain';

export function FeaturedCarousel({
  products,
  loading,
}: {
  products: Product[];
  loading: boolean;
}) {
  const { settings } = useStoreSettings();
  const trackRef = useRef<HTMLDivElement | null>(null);

  const scrollByCard = (dir: -1 | 1) => {
    if (!trackRef.current) return;
    const step = Math.min(460, trackRef.current.clientWidth * 0.85);
    trackRef.current.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

  return (
    <section className="bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="space-y-3">
              <Eyebrow>Featured Collection</Eyebrow>
              <h2 className="text-3xl font-bold tracking-tight text-[#0E0E11] leading-[1.05] sm:text-4xl lg:text-5xl">
                Made by us. Chosen by you.
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/shop"
                className="text-sm font-semibold text-[#0E0E11] underline decoration-black/25 underline-offset-4 hover:text-[#1463FF] hover:decoration-[#1463FF]"
              >
                View All Mattresses
              </Link>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => scrollByCard(-1)}
                  aria-label="Previous featured mattress"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-black/15 bg-white text-[#0E0E11] transition-colors hover:border-[#0E0E11] hover:bg-[#F4F5F8]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollByCard(1)}
                  aria-label="Next featured mattress"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-black/15 bg-white text-[#0E0E11] transition-colors hover:border-[#0E0E11] hover:bg-[#F4F5F8]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </Reveal>

        {loading ? (
          <div className="mt-10 flex gap-6 overflow-hidden">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-[440px] w-[84vw] shrink-0 animate-pulse rounded-3xl bg-[#F4F5F8] md:min-w-[420px] md:w-[420px]"
              />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-black/8 bg-[#F4F5F8] p-12 text-center">
            <p className="text-base font-bold text-[#0E0E11]">
              No featured mattresses published yet.
            </p>
            <p className="mt-1 text-sm text-[#5A5F6A]">
              Visit Admin Demo to activate or feature a product.
            </p>
          </div>
        ) : (
          <div
            ref={trackRef}
            className="no-scrollbar mt-10 flex snap-x snap-mandatory gap-6 overflow-x-auto pb-4"
          >
            {products.map((product) => (
              <article
                key={product.id}
                className="group relative flex w-[84vw] shrink-0 snap-start flex-col overflow-hidden rounded-3xl border border-black/8 bg-[#F4F5F8] p-4 transition-all duration-200 hover:border-black/20 hover:shadow-[0_20px_40px_-24px_rgba(14,14,17,0.2)] md:w-[420px] md:min-w-[420px]"
              >
                <div className="relative">
                  <ProductImage
                    images={product.images}
                    productName={product.name}
                    category={product.category}
                    aspectRatio="4/3"
                    hoverZoom
                  />

                  {/* Top-left frosted tags & top-right ArrowUpRight */}
                  <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      <span className="rounded-full border border-black/10 bg-white/85 px-2.5 py-1 text-[11px] font-semibold text-[#0E0E11] backdrop-blur-md">
                        {product.category}
                      </span>
                      <span className="rounded-full border border-black/10 bg-white/85 px-2.5 py-1 text-[11px] font-semibold text-[#5A5F6A] backdrop-blur-md">
                        {product.supportedSizes.length} sizes
                      </span>
                    </div>

                    <Link
                      href={`/product/${product.slug}`}
                      aria-label={`Configure ${product.name}`}
                      className="pointer-events-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#0E0E11] shadow-sm transition-transform duration-200 group-hover:scale-105 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    >
                      <ArrowUpRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>

                {/* Essential info always accessible on touch & desktop */}
                <div className="mt-4 flex flex-1 flex-col justify-between px-1 pb-1">
                  <div>
                    <Link href={`/product/${product.slug}`}>
                      <h3 className="text-lg font-bold tracking-tight text-[#0E0E11] group-hover:text-[#1463FF]">
                        {product.name}
                      </h3>
                    </Link>
                    <p className="mt-1 line-clamp-2 text-sm text-[#5A5F6A]">
                      {product.subtitle}
                    </p>
                  </div>

                  <div className="mt-5 flex items-end justify-between border-t border-black/8 pt-4">
                    <div>
                      <p className="text-[11px] font-medium text-[#5A5F6A]">Starting from</p>
                      <p className="text-lg font-bold text-[#0E0E11] tabular-nums">
                        {formatMinorCurrency(
                          product.basePriceMinor,
                          settings.currency,
                          settings.locale
                        )}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="hidden rounded-full border border-black/10 bg-white px-2.5 py-1 text-[11px] font-medium text-[#5A5F6A] sm:inline-block">
                        {MATERIAL_OPTIONS[product.supportedMaterials[0]]?.label}
                      </span>
                      <Link
                        href={`/product/${product.slug}`}
                        className="rounded-full bg-[#0E0E11] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1463FF]"
                      >
                        Configure Yours
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        <div className="mt-10 flex justify-center sm:justify-start">
          <PillLink href="/shop" variant="blue" withArrowBadge>
            Find Your Mattress
          </PillLink>
        </div>
      </div>
    </section>
  );
}
