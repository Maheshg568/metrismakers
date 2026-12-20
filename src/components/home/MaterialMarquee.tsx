'use client';

import React from 'react';
import { Reveal } from '@/components/motion/Reveal';
import { Eyebrow } from '@/components/ui/Eyebrow';
import { PillLink } from '@/components/ui/PillButton';

const MARQUEE_ITEMS = [
  'Memory Foam',
  'Natural Latex',
  'Rubberized Coir',
  'Pocket Spring',
  'Hybrid Construction',
  'Custom Sizes',
  'Made to Order',
];

export function MaterialMarquee() {
  return (
    <section className="bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7 space-y-4">
              <Eyebrow>Who We Are?</Eyebrow>
              <h2 className="flex flex-wrap items-center gap-3 text-3xl font-bold tracking-tight text-[#0E0E11] leading-[1.08] sm:text-4xl lg:text-5xl">
                <span>Turning sleep preferences into precision-built mattresses</span>
                <span
                  aria-hidden="true"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#0E0E11]"
                >
                  <span className="h-2.5 w-2.5 rounded-[3px] bg-[#1463FF]" />
                </span>
              </h2>
            </div>

            <div className="lg:col-span-5 space-y-5">
              <p className="text-base leading-relaxed text-[#5A5F6A]">
                We manufacture every mattress directly in our own facility—giving you full
                control over dimensions, support cores, and comfort layers without retail
                markups.
              </p>
              <PillLink href="/about" variant="outline">
                Read Our Story
              </PillLink>
            </div>
          </div>
        </Reveal>
      </div>

      {/* Infinite Monochrome Material Marquee */}
      <div className="group relative mt-14 overflow-hidden border-y border-black/8 bg-[#F4F5F8]/60 py-5">
        {/* Edge fade masks */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-20 bg-gradient-to-r from-white to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-20 bg-gradient-to-l from-white to-transparent"
        />

        <div className="flex w-max animate-mms-marquee">
          <div className="flex items-center gap-10 px-5">
            {MARQUEE_ITEMS.map((label) => (
              <span
                key={label}
                className="flex items-center gap-3 whitespace-nowrap text-sm font-semibold tracking-tight text-[#0E0E11]/75 sm:text-base"
              >
                <span className="h-1.5 w-1.5 rounded-[2px] bg-[#1463FF]" aria-hidden="true" />
                <span>{label}</span>
              </span>
            ))}
          </div>

          <div aria-hidden="true" className="flex items-center gap-10 px-5">
            {MARQUEE_ITEMS.map((label) => (
              <span
                key={`dup-${label}`}
                className="flex items-center gap-3 whitespace-nowrap text-sm font-semibold tracking-tight text-[#0E0E11]/75 sm:text-base"
              >
                <span className="h-1.5 w-1.5 rounded-[2px] bg-[#1463FF]" />
                <span>{label}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
