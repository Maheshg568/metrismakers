import React from 'react';
import { Footer } from '@/components/storefront/Footer';
import { Header } from '@/components/storefront/Header';
import { Eyebrow } from '@/components/ui/Eyebrow';

interface PolicyPageLayoutProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export function PolicyPageLayout({
  eyebrow,
  title,
  subtitle,
  children,
}: PolicyPageLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
        <div className="space-y-2 border-b border-black/8 pb-6">
          <Eyebrow>{eyebrow}</Eyebrow>
          <h1 className="text-3xl font-bold tracking-tight text-[#0E0E11] sm:text-4xl">
            {title}
          </h1>
          <p className="text-base text-[#5A5F6A]">{subtitle}</p>
        </div>

        <div className="mt-8 space-y-6 rounded-3xl border border-black/8 bg-[#F4F5F8] p-6 sm:p-8 text-sm leading-relaxed text-[#424650]">
          {children}
        </div>
      </main>
      <Footer />
    </div>
  );
}
