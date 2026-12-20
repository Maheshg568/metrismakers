'use client';

import React from 'react';
import Link from 'next/link';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { useStoreSettings } from '@/features/settings/settings-context';

export function Footer() {
  const { settings } = useStoreSettings();

  return (
    <footer className="mt-auto border-t border-black/8 bg-[#F4F5F8] text-[#0E0E11]">
      <div className="mx-auto max-w-7xl px-4 py-16 pb-28 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0E0E11]">
                <span className="h-2.5 w-2.5 rounded-[3px] bg-[#1463FF]" />
              </span>
              <span className="text-base font-bold tracking-tight text-[#0E0E11]">
                {settings.storeName}
              </span>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-[#5A5F6A]">
              {settings.tagline}. Built fresh after you order with transparent layer materials and
              live manufacturing tracking.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-3 py-1 text-xs font-medium text-[#5A5F6A]">
              <span className="h-2 w-2 rounded-full bg-[#1463FF]" />
              <span>Frontend Demo • Local Browser Persistence</span>
            </div>
          </div>

          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold tracking-wider text-[#5A5F6A] uppercase">
              Shop
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/shop" className="text-[#0E0E11]/80 hover:text-[#1463FF]">
                  All Mattresses
                </Link>
              </li>
              <li>
                <Link href="/shop?material=memory-foam" className="text-[#0E0E11]/80 hover:text-[#1463FF]">
                  Memory Foam
                </Link>
              </li>
              <li>
                <Link href="/shop?material=latex" className="text-[#0E0E11]/80 hover:text-[#1463FF]">
                  Natural Latex
                </Link>
              </li>
              <li>
                <Link href="/shop?material=coir" className="text-[#0E0E11]/80 hover:text-[#1463FF]">
                  Orthopaedic Coir
                </Link>
              </li>
              <li>
                <Link href="/shop?size=custom" className="text-[#0E0E11]/80 hover:text-[#1463FF]">
                  Custom Sizes
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold tracking-wider text-[#5A5F6A] uppercase">
              Company & Support
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/about" className="text-[#0E0E11]/80 hover:text-[#1463FF]">
                  Our Story
                </Link>
              </li>
              <li>
                <Link href="/track-order" className="text-[#0E0E11]/80 hover:text-[#1463FF]">
                  Track Order
                </Link>
              </li>
              <li>
                <Link href="/contact" className="text-[#0E0E11]/80 hover:text-[#1463FF]">
                  Contact & Showroom
                </Link>
              </li>
              <li>
                <Link href="/admin" className="text-[#0E0E11]/80 hover:text-[#1463FF]">
                  Owner Admin Demo
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-4">
            <h3 className="text-xs font-semibold tracking-wider text-[#5A5F6A] uppercase">
              Workshop Contact
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-[#424650]">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#1463FF]" aria-hidden="true" />
                <span>{settings.factoryAddress}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#1463FF]" aria-hidden="true" />
                <span>{settings.supportPhone}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[#1463FF]" aria-hidden="true" />
                <span>{settings.supportEmail}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#1463FF]" aria-hidden="true" />
                <span>{settings.showroomHours}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-black/8 pt-6 text-xs text-[#5A5F6A] sm:flex-row sm:items-center">
          <p>© 2026 {settings.storeName}. Placeholder demo storefront.</p>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/shipping-policy" className="hover:text-[#0E0E11]">
              Shipping Policy
            </Link>
            <Link href="/returns-policy" className="hover:text-[#0E0E11]">
              Returns Policy
            </Link>
            <Link href="/privacy-policy" className="hover:text-[#0E0E11]">
              Privacy Policy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
