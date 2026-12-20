'use client';

import React from 'react';
import { Layers } from 'lucide-react';
import { Reveal } from '@/components/motion/Reveal';
import { Eyebrow } from '@/components/ui/Eyebrow';
import { PillLink } from '@/components/ui/PillButton';
import { FIRMNESS_OPTIONS, MATERIAL_OPTIONS } from '@/features/pricing/options';
import { useStoreSettings } from '@/features/settings/settings-context';
import { formatMinorCurrency } from '@/lib/currency';
import type { Product } from '@/types/domain';

export function WorkshopBanner() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <Reveal>
        <div className="iso-grid-bg relative overflow-hidden rounded-3xl border border-black/8 bg-[#F4F5F8] px-6 py-14 sm:px-12 sm:py-16">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-4">
              <Eyebrow>Inside Our Workshop</Eyebrow>
              <h2 className="text-3xl font-bold tracking-tight text-[#0E0E11] leading-[1.08] sm:text-4xl">
                Built to order with full material transparency.
              </h2>
              <p className="max-w-xl text-base leading-relaxed text-[#424650]">
                Every core, comfort layer, and outer cover is cut, laminated, and inspected in
                our workshop only after your order is placed—so your mattress never sits
                compressed in a warehouse.
              </p>
              <div className="pt-2">
                <PillLink href="/about" variant="outline">
                  Learn About Our Workshop
                </PillLink>
              </div>
            </div>

            {/* Isometric white stepped cube grid + glossy blue-and-white sculptural sphere */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="relative flex h-56 w-full max-w-xs items-center justify-center">
                {/* Stepped isometric blocks */}
                <div className="grid grid-cols-3 gap-2.5 -rotate-6">
                  {[1, 2, 3, 4, 5, 6].map((idx) => (
                    <div
                      key={idx}
                      className={`h-14 w-16 rounded-2xl border border-black/8 bg-white shadow-sm ${
                        idx % 2 === 0 ? 'translate-y-2' : ''
                      }`}
                    />
                  ))}
                </div>

                {/* Glossy blue-and-white sculptural sphere */}
                <div
                  aria-hidden="true"
                  className="absolute h-24 w-24 rounded-full border border-white/60 bg-[radial-gradient(circle_at_30%_30%,#FFFFFF,#6EA0FF_42%,#1463FF_85%)] shadow-[0_22px_35px_-10px_rgba(20,99,255,0.45)]"
                />
              </div>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

export function FeaturedProductSplit({ product }: { product: Product | null }) {
  const { settings } = useStoreSettings();

  if (!product) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-black/8 bg-[#F4F5F8] p-10 text-center">
          <p className="text-base font-bold text-[#0E0E11]">
            No featured mattress configured yet.
          </p>
          <div className="mt-4">
            <PillLink href="/shop" variant="blue" withArrowBadge>
              Browse All Mattresses
            </PillLink>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <Reveal>
        <div className="grid items-center gap-10 lg:grid-cols-12">
          {/* Left column */}
          <div className="lg:col-span-5 space-y-5">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-black/10 bg-[#F4F5F8] text-[#1463FF]">
              <Layers className="h-5 w-5" aria-hidden="true" />
            </div>

            <div className="space-y-2">
              <Eyebrow>Spotlight Build</Eyebrow>
              <h2 className="text-3xl font-bold tracking-tight text-[#0E0E11] leading-[1.08] sm:text-4xl">
                {product.name}
              </h2>
            </div>

            <p className="line-clamp-2 text-base leading-relaxed text-[#5A5F6A]">
              {product.subtitle}
            </p>

            <div>
              <p className="text-xs font-medium text-[#5A5F6A]">Starting price</p>
              <p className="text-2xl font-bold text-[#0E0E11] tabular-nums">
                {formatMinorCurrency(
                  product.basePriceMinor,
                  settings.currency,
                  settings.locale
                )}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <span className="rounded-full border border-black/10 bg-[#F4F5F8] px-3 py-1 text-xs font-semibold text-[#0E0E11]">
                {product.category}
              </span>
              {product.supportedMaterials.slice(0, 2).map((mat) => (
                <span
                  key={mat}
                  className="rounded-full border border-black/10 bg-white px-3 py-1 text-xs font-medium text-[#5A5F6A]"
                >
                  {MATERIAL_OPTIONS[mat]?.label}
                </span>
              ))}
              {product.supportedFirmnesses.slice(0, 2).map((f) => (
                <span
                  key={f}
                  className="rounded-full border border-black/10 bg-white px-3 py-1 text-xs font-medium text-[#5A5F6A]"
                >
                  {FIRMNESS_OPTIONS[f]?.label}
                </span>
              ))}
            </div>

            <div className="pt-2">
              <PillLink
                href={`/product/${product.slug}`}
                variant="blue"
                withArrowBadge
              >
                Configure This Mattress
              </PillLink>
            </div>
          </div>

          {/* Right column: Dark #0E0E11 rounded-3xl bento composition */}
          <div className="lg:col-span-7">
            <div className="rounded-3xl bg-[#0E0E11] p-6 text-white sm:p-8">
              <div className="grid gap-4 sm:grid-cols-2">
                {/* Procedural layer card */}
                <div className="rounded-2xl border border-white/10 bg-[#17171C] p-5 transition-transform duration-200 hover:-translate-y-0.5">
                  <p className="text-[11px] font-semibold tracking-wider text-[#6EA0FF] uppercase">
                    Layered Architecture
                  </p>
                  <div className="mt-5 space-y-2">
                    <div className="h-5 rounded-lg bg-white/95" />
                    <div className="h-5 rounded-lg bg-[#1463FF]" />
                    <div className="h-7 rounded-lg border border-white/15 bg-white/10" />
                  </div>
                  <p className="mt-4 text-xs text-white/65">
                    {product.supportedThicknesses.join('" / ')}&quot; profile options
                  </p>
                </div>

                {/* Real specifications from product data */}
                <div className="rounded-2xl border border-white/10 bg-[#17171C] p-5 transition-transform duration-200 hover:-translate-y-0.5">
                  <p className="text-[11px] font-semibold tracking-wider text-white/55 uppercase">
                    Verified Specs
                  </p>
                  <dl className="mt-3 space-y-2.5 text-xs">
                    {product.specifications.slice(0, 3).map((spec) => (
                      <div key={spec.label} className="border-b border-white/10 pb-2 last:border-0 last:pb-0">
                        <dt className="text-white/50">{spec.label}</dt>
                        <dd className="mt-0.5 font-semibold text-white">{spec.value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
