'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, PackageSearch, ShoppingBag, X } from 'lucide-react';
import { useCartStore } from '@/features/cart/cart-store';
import { useStoreSettings } from '@/features/settings/settings-context';
import { cn } from '@/lib/utils';

const NAV_LINKS = [
  { href: '/shop', label: 'Shop' },
  { href: '/#how-it-works', label: 'How It Works' },
  { href: '/#reviews', label: 'Reviews' },
  { href: '/contact', label: 'Contact' },
];

function BrandMark() {
  return (
    <svg viewBox="0 0 32 32" className="h-8 w-8 shrink-0" fill="none" aria-hidden="true">
      <rect width="32" height="32" rx="10" fill="#0E0E11" />
      <path d="M6 14.5L16 10L26 14.5L16 19L6 14.5Z" fill="#FFFFFF" />
      <path
        d="M6 18.5L16 23L26 18.5"
        stroke="#1463FF"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function HeaderInner() {
  const pathname = usePathname();
  const { settings } = useStoreSettings();
  const { items, hasHydrated, openDrawer } = useCartStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const itemCount = hasHydrated
    ? items.reduce((sum, item) => sum + item.quantity, 0)
    : 0;

  return (
    <header
      className={cn(
        'sticky top-0 z-40 transition-all duration-200',
        scrolled
          ? 'border-b border-black/8 bg-white/85 backdrop-blur-md shadow-[0_4px_24px_-12px_rgba(14,14,17,0.12)]'
          : 'border-b border-transparent bg-[#F4F5F8]/80 backdrop-blur-sm'
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-black/10 bg-white text-[#0E0E11] transition-colors hover:bg-[#F4F5F8] md:hidden"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <Link href="/" className="group flex items-center gap-2.5">
            <BrandMark />
            <span className="text-sm font-bold tracking-tight text-[#0E0E11] sm:text-base">
              {settings.storeName}
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/track-order"
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors',
              pathname === '/track-order'
                ? 'border-[#1463FF] bg-[#1463FF]/10 text-[#1463FF]'
                : 'border-black/10 bg-white text-[#0E0E11] hover:border-black/25 hover:bg-[#F4F5F8]'
            )}
          >
            <PackageSearch className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Track Order</span>
          </Link>

          <Link
            href="/admin"
            className="hidden rounded-full px-3 py-2 text-xs font-medium text-[#5A5F6A] transition-colors hover:bg-black/5 hover:text-[#0E0E11] lg:inline-flex"
          >
            Admin
          </Link>

          <button
            type="button"
            onClick={openDrawer}
            aria-label={`Open shopping cart (${itemCount} items)`}
            className="inline-flex items-center gap-2 rounded-full bg-[#0E0E11] px-3.5 py-2 text-xs font-semibold text-white transition-all duration-150 hover:bg-[#1E1E24] active:scale-[0.98]"
          >
            <ShoppingBag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Cart</span>
            <span
              className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#1463FF] px-1.5 text-[11px] font-bold tabular-nums text-white"
              aria-live="polite"
            >
              {itemCount}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-black/8 bg-white px-4 py-4 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    'rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors',
                    active
                      ? 'bg-[#1463FF]/10 text-[#1463FF] font-semibold'
                      : 'text-[#0E0E11] hover:bg-[#F4F5F8]'
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
            <div className="my-1.5 border-t border-black/8" />
            <Link
              href="/track-order"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#0E0E11] hover:bg-[#F4F5F8]"
            >
              Track Order
            </Link>
            <Link
              href="/cart"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#0E0E11] hover:bg-[#F4F5F8]"
            >
              Shopping Cart ({itemCount})
            </Link>
            <Link
              href="/admin"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#5A5F6A] hover:bg-[#F4F5F8]"
            >
              Owner Admin Demo
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}

export function Header() {
  return (
    <Suspense
      fallback={<header className="sticky top-0 z-40 h-16 border-b border-black/8 bg-white/85" />}
    >
      <HeaderInner />
    </Suspense>
  );
}
