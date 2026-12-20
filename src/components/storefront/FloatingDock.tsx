'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  BedDouble,
  ChevronUp,
  Layers,
  MessageCircle,
  Ruler,
  ShieldCheck,
  Sparkles,
  Wind,
} from 'lucide-react';
import { siteMedia } from '@/config/site-media';

const DOCK_LINKS = [
  { href: '/shop', label: 'Shop' },
  { href: '/#how-it-works', label: 'How It Works' },
  { href: '/#reviews', label: 'Reviews' },
  { href: '/contact', label: 'Contact' },
];

const EXPLORE_ITEMS = [
  {
    href: '/shop?material=memory-foam',
    label: 'Memory Foam',
    desc: 'Pressure-relieving contouring',
    icon: Sparkles,
  },
  {
    href: '/shop?material=latex',
    label: 'Natural Latex',
    desc: 'Breathable responsive bounce',
    icon: Wind,
  },
  {
    href: '/shop?material=coir',
    label: 'Orthopaedic Coir',
    desc: 'Firm spinal alignment',
    icon: ShieldCheck,
  },
  {
    href: '/shop?material=pocket-spring',
    label: 'Pocket Spring',
    desc: 'Zero-transfer wrapped coils',
    icon: BedDouble,
  },
  {
    href: '/shop?material=hybrid',
    label: 'Hybrid Core',
    desc: 'Multi-layer coil & foam',
    icon: Layers,
  },
  {
    href: '/shop?size=custom',
    label: 'Custom Sizes',
    desc: 'Cut to your exact frame',
    icon: Ruler,
  },
];

function FloatingDockInner() {
  const pathname = usePathname();
  const prefersReduced = useReducedMotion();
  const [visible, setVisible] = useState(true);
  const [exploreOpen, setExploreOpen] = useState(false);
  const [explorePinned, setExplorePinned] = useState(false);

  const lastScrollY = useRef(0);
  const pauseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const isHiddenRoute =
    pathname.startsWith('/admin') || pathname.startsWith('/checkout');

  useEffect(() => {
    if (isHiddenRoute || prefersReduced) return;

    const handleScroll = () => {
      const currentY = window.scrollY;
      if (currentY < 100) {
        setVisible(true);
      } else if (currentY > lastScrollY.current + 6) {
        setVisible(false);
        setExploreOpen(false);
        setExplorePinned(false);
      } else if (currentY < lastScrollY.current - 6) {
        setVisible(true);
      }
      lastScrollY.current = currentY;

      if (pauseTimerRef.current) clearTimeout(pauseTimerRef.current);
      pauseTimerRef.current = setTimeout(() => {
        setVisible(true);
      }, 950);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (pauseTimerRef.current) clearTimeout(pauseTimerRef.current);
    };
  }, [isHiddenRoute, prefersReduced]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setExploreOpen(false);
        setExplorePinned(false);
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setExploreOpen(false);
        setExplorePinned(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, []);

  if (isHiddenRoute) return null;

  return (
    <>
      {/* Bottom Floating Dock (Mobile + Desktop) */}
      <motion.div
        initial={false}
        animate={{
          opacity: visible ? 1 : 0,
          y: visible ? 0 : 28,
        }}
        transition={
          prefersReduced
            ? { duration: 0 }
            : { duration: 0.22, ease: [0.22, 1, 0.36, 1] }
        }
        style={{ pointerEvents: visible ? 'auto' : 'none' }}
        className="fixed bottom-3 left-1/2 z-40 flex w-[calc(100vw-1.5rem)] max-w-max -translate-x-1/2 sm:bottom-6"
      >
        <div
          ref={popoverRef}
          className="relative flex w-full items-center gap-0.5 rounded-full border border-white/10 bg-[#141417]/95 p-1 text-white shadow-2xl backdrop-blur-md sm:gap-1 sm:p-1.5"
        >
          {/* Brand dot / mattress mark */}
          <Link
            href="/"
            aria-label="Mattress Maker Store home"
            className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 transition-colors hover:bg-white/20 sm:flex"
          >
            <span className="h-2.5 w-2.5 rounded-[3px] bg-[#1463FF]" />
          </Link>

          {/* Explore Popover Trigger */}
          <div
            className="relative"
            onMouseEnter={() => {
              if (typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches) {
                setExploreOpen(true);
              }
            }}
            onMouseLeave={() => {
              if (
                !explorePinned &&
                typeof window !== 'undefined' &&
                window.matchMedia('(pointer: fine)').matches
              ) {
                setExploreOpen(false);
              }
            }}
          >
            <button
              type="button"
              aria-expanded={exploreOpen}
              aria-haspopup="menu"
              onClick={() => {
                setExplorePinned((prev) => {
                  const next = !prev;
                  setExploreOpen(next);
                  return next;
                });
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setExplorePinned((prev) => {
                    const next = !prev;
                    setExploreOpen(next);
                    return next;
                  });
                }
              }}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#1463FF] px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#0E52DB] sm:gap-1.5 sm:px-3.5 sm:text-xs"
            >
              <span>Explore</span>
              <ChevronUp
                className={`h-3.5 w-3.5 transition-transform duration-150 ${
                  exploreOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            <AnimatePresence>
              {exploreOpen && (
                <motion.div
                  role="menu"
                  initial={prefersReduced ? false : { opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={prefersReduced ? undefined : { opacity: 0, y: 8, scale: 0.98 }}
                  transition={{ duration: 0.16 }}
                  className="absolute bottom-full left-0 pb-3"
                >
                  <div className="w-[min(18rem,calc(100vw-2rem))] rounded-2xl border border-white/10 bg-[#141417] p-2 text-white shadow-2xl">
                    <p className="px-3 py-1.5 text-[10px] font-semibold tracking-wider text-white/50 uppercase">
                      Browse by Construction
                    </p>
                    <div className="grid gap-1">
                      {EXPLORE_ITEMS.map((item) => {
                        const Icon = item.icon;
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            role="menuitem"
                            onClick={() => {
                              setExploreOpen(false);
                              setExplorePinned(false);
                            }}
                            className="flex items-center gap-3 rounded-xl px-3 py-2 transition-colors hover:bg-white/10"
                          >
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#1463FF]/20 text-[#6EA0FF]">
                              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                            </span>
                            <div>
                              <p className="text-xs font-semibold text-white">{item.label}</p>
                              <p className="text-[11px] text-white/55">{item.desc}</p>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="no-scrollbar flex items-center gap-0.5 overflow-x-auto sm:gap-1">
            {DOCK_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="shrink-0 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[11px] font-medium text-white/80 transition-colors hover:bg-white/10 hover:text-white sm:px-3 sm:text-xs"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Sticky Consultation Widget (Desktop xl+ only so it never crowds dock or mobile) */}
      <div className="fixed bottom-6 right-6 z-40 hidden flex-col items-end gap-1.5 xl:flex">
        {siteMedia.consultationAvailable && (
          <div className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white/90 px-2.5 py-1 text-[10px] font-semibold text-[#0E0E11] shadow-sm backdrop-blur-md">
            <span className="h-2 w-2 rounded-full bg-[#10B981]" />
            <span>Available</span>
          </div>
        )}
        <Link
          href={siteMedia.consultationActionHref}
          className="group inline-flex items-center gap-2.5 rounded-full border border-white/10 bg-[#141417] py-1.5 pl-1.5 pr-4 text-xs font-semibold text-white shadow-2xl transition-all hover:bg-[#1E1E24]"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FACC15] text-[#0E0E11]">
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <span>{siteMedia.consultationLabel}</span>
        </Link>
      </div>
    </>
  );
}

export function FloatingDock() {
  return (
    <Suspense fallback={null}>
      <FloatingDockInner />
    </Suspense>
  );
}
