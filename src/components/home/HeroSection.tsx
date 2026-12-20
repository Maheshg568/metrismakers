'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { Layers, Star } from 'lucide-react';
import { Eyebrow } from '@/components/ui/Eyebrow';
import { PillLink } from '@/components/ui/PillButton';
import { siteMedia } from '@/config/site-media';

interface HeroSectionProps {
  approvedReviewCount: number;
  averageRating: number | null;
}

function getOverlayClasses(strength: 'light' | 'medium' | 'strong') {
  if (strength === 'light') {
    return 'bg-white/10 md:bg-gradient-to-r md:from-white/55 md:via-white/15 md:to-transparent';
  }
  if (strength === 'strong') {
    return 'bg-white/40 md:bg-gradient-to-r md:from-white/80 md:via-white/40 md:to-transparent';
  }
  return 'bg-white/20 md:bg-gradient-to-r md:from-white/70 md:via-white/20 md:to-transparent';
}

export function HeroSection({
  approvedReviewCount,
  averageRating,
}: HeroSectionProps) {
  const prefersReduced = useReducedMotion();
  const [separated, setSeparated] = useState(false);
  const [finePointer, setFinePointer] = useState(false);
  const [cursorActive, setCursorActive] = useState(false);
  const headlineAreaRef = useRef<HTMLDivElement | null>(null);

  const cursorX = useMotionValue(-200);
  const cursorY = useMotionValue(-200);
  const springX = useSpring(cursorX, { stiffness: 260, damping: 28 });
  const springY = useSpring(cursorY, { stiffness: 260, damping: 28 });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(pointer: fine)');
    const update = () => setFinePointer(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const handleHeadlineMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!finePointer || prefersReduced || !headlineAreaRef.current) return;
    const rect = headlineAreaRef.current.getBoundingClientRect();
    cursorX.set(e.clientX - rect.left - 65);
    cursorY.set(e.clientY - rect.top - 65);
  };

  const springTransition = prefersReduced
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 220, damping: 22 };

  return (
    <section className="relative overflow-hidden border-b border-black/8 bg-[#F4F5F8]">
      {/* Layer 1: Optional Hero Background Image (rendered only when configured) */}
      {siteMedia.heroDesktopBackgroundSrc && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 overflow-hidden opacity-100"
        >
          <Image
            src={siteMedia.heroDesktopBackgroundSrc}
            alt=""
            fill
            priority
            sizes="100vw"
            className="hidden object-cover md:block"
            style={{ objectPosition: siteMedia.desktopObjectPosition }}
          />
          <Image
            src={
              siteMedia.heroMobileBackgroundSrc ??
              siteMedia.heroDesktopBackgroundSrc
            }
            alt=""
            fill
            priority
            sizes="100vw"
            className="block object-cover md:hidden"
            style={{ objectPosition: siteMedia.mobileObjectPosition }}
          />
        </div>
      )}

      {/* Layer 2: Readability Overlay */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-10 ${getOverlayClasses(
          siteMedia.overlayStrength
        )}`}
      />

      {/* Layer 3: Faint Isometric Grid + Subtle Radial Highlight (fallback only when no background image) */}
      {!siteMedia.heroDesktopBackgroundSrc && (
        <>
          <div
            aria-hidden="true"
            className="iso-grid-bg pointer-events-none absolute inset-0 z-20 opacity-80"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 z-20 h-[480px] w-[480px] rounded-full bg-[radial-gradient(circle,rgba(20,99,255,0.09),transparent_65%)]"
          />
        </>
      )}

      {/* Layer 4: Hero Content & Tactile Isometric Stack */}
      <div className="relative z-30 mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          {/* Left Column */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white/85 px-3.5 py-1.5 text-xs font-semibold text-[#0E0E11] backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-[#10B981]" />
              <span>Factory direct • Made to order</span>
            </div>

            <div className="block">
              <Eyebrow>Direct Mattress Manufacturer</Eyebrow>
            </div>

            {/* Headline region with optional fine-pointer difference cursor mask */}
            <div
              ref={headlineAreaRef}
              onMouseMove={handleHeadlineMouseMove}
              onMouseEnter={() => finePointer && !prefersReduced && setCursorActive(true)}
              onMouseLeave={() => setCursorActive(false)}
              className="relative isolate"
            >
              {finePointer && !prefersReduced && cursorActive && (
                <motion.div
                  aria-hidden="true"
                  style={{ x: springX, y: springY }}
                  className="pointer-events-none absolute left-0 top-0 z-20 h-[130px] w-[130px] rounded-full bg-white mix-blend-difference"
                />
              )}

              <h1 className="relative z-10 text-4xl font-bold tracking-tight text-[#0E0E11] leading-[1.05] sm:text-5xl lg:text-[3.75rem]">
                Comfort, crafted around you.
              </h1>
            </div>

            <p className="max-w-xl text-base leading-relaxed text-[#424650] sm:text-lg">
              Configure your mattress by size, core material, comfort stuffing, firmness, and
              thickness. Built directly in our workshop and tracked to your door—no account
              required.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <PillLink href="/shop" variant="dark" withArrowBadge>
                Explore Mattresses
              </PillLink>
              <PillLink href="/#how-it-works" variant="outline">
                See How It’s Made
              </PillLink>
            </div>

            {/* Genuine Approved Rating OR Factual Feature Pill */}
            <div className="pt-2">
              {approvedReviewCount > 0 && averageRating !== null ? (
                <div className="inline-flex items-center gap-2.5 rounded-full border border-black/10 bg-white/85 px-4 py-2 text-xs font-semibold text-[#0E0E11] backdrop-blur-md">
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`h-3.5 w-3.5 ${
                          s <= Math.round(averageRating)
                            ? 'fill-[#1463FF] text-[#1463FF]'
                            : 'text-black/15'
                        }`}
                      />
                    ))}
                  </div>
                  <span>
                    {averageRating.toFixed(1)} average from {approvedReviewCount} approved{' '}
                    {approvedReviewCount === 1 ? 'review' : 'reviews'}
                  </span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white/85 px-4 py-2 text-xs font-semibold text-[#0E0E11] backdrop-blur-md">
                  <span className="h-2 w-2 rounded-[2px] bg-[#1463FF]" />
                  <span>Custom sizes and comfort options available</span>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Interactive Isometric Mattress Stack */}
          <div className="lg:col-span-6">
            <div
              onMouseEnter={() => !prefersReduced && setSeparated(true)}
              onMouseLeave={() => !prefersReduced && setSeparated(false)}
              onClick={() => setSeparated((prev) => !prev)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSeparated((prev) => !prev);
                }
              }}
              aria-pressed={separated}
              aria-label="Interactive isometric mattress stack. Activate to separate or assemble layers."
              className="group relative mx-auto flex max-w-lg cursor-pointer flex-col items-center justify-center rounded-3xl border border-black/10 bg-white/15 p-6 sm:p-10 focus-visible:outline-2 focus-visible:outline-[#1463FF]"
            >
              <div className="flex w-full items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#0E0E11]">
                  <Layers className="h-3.5 w-3.5 text-[#1463FF]" />
                  <span>Interactive Layer Stack</span>
                </span>
                <span className="rounded-full border border-black/10 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#5A5F6A]">
                  {separated ? 'Tap to Assemble' : 'Hover / Tap to Inspect'}
                </span>
              </div>

              <div className="relative my-4 h-72 w-full max-w-[360px] sm:h-80">
                {/* Floor shadow */}
                <motion.div
                  animate={{
                    scale: separated ? 0.92 : 1,
                    opacity: separated ? 0.35 : 0.6,
                  }}
                  transition={springTransition}
                  className="absolute bottom-3 left-1/2 h-10 w-64 -translate-x-1/2 rounded-full bg-black/15 blur-xl"
                />

                {/* 1. Dark Base */}
                <motion.svg
                  viewBox="0 0 300 120"
                  animate={{ y: separated ? 36 : 0 }}
                  transition={springTransition}
                  className="absolute bottom-8 left-1/2 w-72 -translate-x-1/2"
                  fill="none"
                  aria-hidden="true"
                >
                  <path d="M24 52 L150 96 L276 52 L276 76 L150 116 L24 76 Z" fill="#0E0E11" />
                  <path d="M24 52 L150 8 L276 52 L150 96 Z" fill="#1B1B20" />
                </motion.svg>

                {/* 2. Electric-Blue Support Layer */}
                <motion.svg
                  viewBox="0 0 300 120"
                  animate={{ y: separated ? 8 : 0 }}
                  transition={springTransition}
                  className="absolute bottom-14 left-1/2 w-72 -translate-x-1/2"
                  fill="none"
                  aria-hidden="true"
                >
                  <path d="M24 52 L150 96 L276 52 L276 72 L150 112 L24 72 Z" fill="#1463FF" />
                  <path d="M24 52 L150 8 L276 52 L150 96 Z" fill="#3B7EFF" />
                </motion.svg>

                {/* 3. Soft White Comfort Cushion */}
                <motion.svg
                  viewBox="0 0 300 120"
                  animate={{ y: separated ? -22 : 0 }}
                  transition={springTransition}
                  className="absolute bottom-20 left-1/2 w-72 -translate-x-1/2 drop-shadow-sm"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M24 52 L150 96 L276 52 L276 70 L150 110 L24 70 Z"
                    fill="#E5E7EB"
                  />
                  <path
                    d="M24 52 L150 8 L276 52 L150 96 Z"
                    fill="#FFFFFF"
                    stroke="rgba(14,14,17,0.12)"
                    strokeWidth="1.2"
                  />
                </motion.svg>

                {/* 4. Blue Levitating Orbital Ring */}
                <motion.svg
                  viewBox="0 0 300 120"
                  animate={{
                    y: separated ? -52 : -10,
                    rotate: separated ? 8 : 0,
                  }}
                  transition={springTransition}
                  className="absolute bottom-24 left-1/2 w-72 -translate-x-1/2 pointer-events-none"
                  fill="none"
                  aria-hidden="true"
                >
                  <ellipse
                    cx="150"
                    cy="56"
                    rx="116"
                    ry="34"
                    stroke="#1463FF"
                    strokeWidth="2.5"
                    strokeDasharray="10 6"
                  />
                </motion.svg>

                {/* 5. Frosted-Glass Top Lid */}
                <motion.svg
                  viewBox="0 0 300 120"
                  animate={{ y: separated ? -76 : -14 }}
                  transition={springTransition}
                  className="absolute bottom-28 left-1/2 w-72 -translate-x-1/2 pointer-events-none"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M36 52 L150 14 L264 52 L150 90 Z"
                    fill="rgba(255,255,255,0.55)"
                    stroke="rgba(20,99,255,0.35)"
                    strokeWidth="1.5"
                  />
                </motion.svg>
              </div>

              <div className="flex w-full items-center justify-between border-t border-black/8 pt-3 text-[11px] text-[#5A5F6A]">
                <span>Dark Core • Blue Support • Comfort Top</span>
                <span className="italic">Visual representation only</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
