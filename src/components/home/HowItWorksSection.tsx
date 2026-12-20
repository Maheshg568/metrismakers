'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { Reveal } from '@/components/motion/Reveal';
import { Eyebrow } from '@/components/ui/Eyebrow';
import { PillLink } from '@/components/ui/PillButton';

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="rounded-3xl bg-[#F4F5F8] px-6 py-14 sm:px-10 sm:py-20">
        <Reveal>
          <div className="max-w-2xl space-y-3">
            <Eyebrow>How It Works</Eyebrow>
            <h2 className="text-3xl font-bold tracking-tight text-[#0E0E11] leading-[1.05] sm:text-4xl lg:text-5xl">
              Better sleep, made simple.
            </h2>
          </div>
        </Reveal>

        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {/* Card 1: Choose your mattress (flip-card matte -> illuminated dark charcoal on hover) */}
          <Reveal delay={0.05}>
            <Link
              href="/shop"
              className="group flex h-full flex-col justify-between rounded-3xl border border-black/8 bg-white p-6 transition-all duration-300 hover:border-[#0E0E11] hover:bg-[#0E0E11] hover:text-white"
            >
              <div className="flex h-44 items-center justify-center rounded-2xl bg-[#F4F5F8] p-4 transition-colors duration-300 group-hover:bg-[#18181D]">
                <div className="grid grid-cols-2 gap-2.5 text-center">
                  <div className="rounded-xl border border-black/10 bg-white px-4 py-3 text-[#0E0E11] shadow-2xs transition-transform duration-300 group-hover:-translate-y-1 group-hover:border-white/15 group-hover:bg-[#222229] group-hover:text-white">
                    <span className="block font-mono text-lg font-bold">01</span>
                    <span className="text-[10px] font-semibold uppercase opacity-70">Coir</span>
                  </div>
                  <div className="rounded-xl border border-black/10 bg-white px-4 py-3 text-[#0E0E11] shadow-2xs transition-transform duration-300 group-hover:translate-y-1 group-hover:border-[#1463FF] group-hover:bg-[#1463FF] group-hover:text-white">
                    <span className="block font-mono text-lg font-bold">02</span>
                    <span className="text-[10px] font-semibold uppercase opacity-90">Latex</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex items-end justify-between gap-3">
                <div>
                  <p className="font-mono text-xs font-semibold text-[#1463FF]">STEP 01</p>
                  <h3 className="mt-1 text-xl font-bold tracking-tight">
                    Choose your mattress
                  </h3>
                  <p className="mt-2 text-sm text-[#5A5F6A] transition-colors group-hover:text-white/70">
                    Compare core constructions built for firm spinal support or plush pressure relief.
                  </p>
                </div>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-black/10 transition-colors group-hover:border-white/20 group-hover:bg-white group-hover:text-[#0E0E11]">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </div>
            </Link>
          </Reveal>

          {/* Card 2: Configure your comfort (floating isometric white & blue layers) */}
          <Reveal delay={0.12}>
            <Link
              href="/product/kaveri-orthopaedic-coir-mattress"
              className="group flex h-full flex-col justify-between rounded-3xl border border-black/8 bg-white p-6 transition-all duration-300 hover:border-[#1463FF]/40"
            >
              <div className="relative flex h-44 items-center justify-center rounded-2xl bg-[#F4F5F8] p-4">
                <div className="relative h-28 w-44">
                  <div className="absolute inset-x-4 bottom-2 h-7 rounded-xl bg-[#0E0E11] transition-transform duration-300 group-hover:translate-y-1.5" />
                  <div className="absolute inset-x-2 bottom-7 h-7 rounded-xl bg-[#1463FF] shadow-md transition-transform duration-300 group-hover:-translate-y-1" />
                  <div className="absolute inset-x-0 bottom-12 h-7 rounded-xl border border-black/10 bg-white shadow-sm transition-transform duration-300 group-hover:-translate-y-3" />
                </div>
              </div>

              <div className="mt-6 flex items-end justify-between gap-3">
                <div>
                  <p className="font-mono text-xs font-semibold text-[#1463FF]">STEP 02</p>
                  <h3 className="mt-1 text-xl font-bold tracking-tight text-[#0E0E11]">
                    Configure your comfort
                  </h3>
                  <p className="mt-2 text-sm text-[#5A5F6A]">
                    Select size, core material, comfort stuffing, firmness, and thickness in 3D.
                  </p>
                </div>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-black/10 text-[#0E0E11] transition-colors group-hover:border-[#1463FF] group-hover:bg-[#1463FF] group-hover:text-white">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </div>
            </Link>
          </Reveal>

          {/* Card 3: We make and deliver (minimal white hardware dial / progress mockup) */}
          <Reveal delay={0.19}>
            <Link
              href="/track-order"
              className="group flex h-full flex-col justify-between rounded-3xl border border-black/8 bg-white p-6 transition-all duration-300 hover:border-black/25"
            >
              <div className="flex h-44 items-center justify-center rounded-2xl bg-[#F4F5F8] p-4">
                <div className="flex h-28 w-28 flex-col items-center justify-center rounded-full border-4 border-[#1463FF] bg-white shadow-md transition-transform duration-300 group-hover:scale-105">
                  <CheckCircle2 className="h-6 w-6 text-[#10B981]" />
                  <span className="mt-1 text-[10px] font-bold tracking-wider text-[#0E0E11] uppercase">
                    QC Ready
                  </span>
                </div>
              </div>

              <div className="mt-6 flex items-end justify-between gap-3">
                <div>
                  <p className="font-mono text-xs font-semibold text-[#1463FF]">STEP 03</p>
                  <h3 className="mt-1 text-xl font-bold tracking-tight text-[#0E0E11]">
                    We make and deliver
                  </h3>
                  <p className="mt-2 text-sm text-[#5A5F6A]">
                    Track every stage from Order Confirmed and In Production to Delivery.
                  </p>
                </div>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-black/10 text-[#0E0E11] transition-colors group-hover:bg-[#0E0E11] group-hover:text-white">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </div>
            </Link>
          </Reveal>
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-3">
          <PillLink href="/shop" variant="dark" withArrowBadge>
            Shop Mattresses
          </PillLink>
          <PillLink href="/track-order" variant="white">
            Track Your Order
          </PillLink>
        </div>
      </div>
    </section>
  );
}
