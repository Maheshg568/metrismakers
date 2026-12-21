'use client';

import React from 'react';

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
    <section className="bg-white py-6 sm:py-8">
      {/* Infinite Monochrome Material Marquee */}
      <div className="group relative overflow-hidden border-y border-black/8 bg-[#F4F5F8]/60 py-5">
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
