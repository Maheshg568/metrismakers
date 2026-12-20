'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Star } from 'lucide-react';
import { FeaturedCarousel } from '@/components/home/FeaturedCarousel';
import { HeroSection } from '@/components/home/HeroSection';
import { HowItWorksSection } from '@/components/home/HowItWorksSection';
import { MaterialMarquee } from '@/components/home/MaterialMarquee';
import {
  FeaturedProductSplit,
  WorkshopBanner,
} from '@/components/home/WorkshopAndSplitSection';
import { Reveal } from '@/components/motion/Reveal';
import { Footer } from '@/components/storefront/Footer';
import { Header } from '@/components/storefront/Header';
import { Accordion } from '@/components/ui/Accordion';
import { Badge } from '@/components/ui/Badge';
import { Eyebrow } from '@/components/ui/Eyebrow';
import { PillLink } from '@/components/ui/PillButton';
import { useStoreSettings } from '@/features/settings/settings-context';
import { productRepository, reviewRepository } from '@/services';
import type { Product, Review } from '@/types/domain';

const FAQ_ITEMS = [
  {
    id: 'faq-custom',
    title: 'Can I order a custom mattress size?',
    subtitle: 'Tailored dimensions on supported models',
    defaultOpen: true,
    content:
      'Yes. Models marked with Custom Size support allow you to enter exact width (28"–84") and length (60"–86") measurements in the configurator, with pricing calculated automatically.',
  },
  {
    id: 'faq-checkout',
    title: 'Do I need to create an account to place an order?',
    subtitle: 'Guest checkout & order tracking',
    content:
      'No account or password is required. You can complete checkout as a guest and track your manufacturing and delivery progress using your order number and checkout email or phone number.',
  },
  {
    id: 'faq-layers',
    title: 'How do I choose between coir, latex, memory foam, and springs?',
    subtitle: 'Core & comfort layer guidance',
    content:
      'Rubberized coir offers crisp, firm support; natural latex provides breathable, responsive bounce; memory foam contours closely to relieve pressure; and pocket springs isolate motion between partners.',
  },
  {
    id: 'faq-tracking',
    title: 'How does workshop production tracking work?',
    subtitle: '7-stage live status timeline',
    content:
      'Every order progresses through Order Placed, Order Confirmed, In Production, Quality Check, Ready to Ship, Out for Delivery, and Delivered—with timestamped notes visible on the Track Order page.',
  },
];

export default function HomePage() {
  const { settings } = useStoreSettings();
  const [products, setProducts] = useState<Product[]>([]);
  const [approvedReviews, setApprovedReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const [prods, revs] = await Promise.all([
          productRepository.list(),
          reviewRepository.listAll(),
        ]);
        if (!mounted) return;
        setProducts(prods);
        setApprovedReviews(revs.filter((r) => r.status === 'approved'));
      } finally {
        if (mounted) setLoading(false);
      }
    }
    void load();
    return () => {
      mounted = false;
    };
  }, []);

  const featuredProducts = useMemo(() => {
    const featured = products.filter((p) => p.isFeatured);
    return featured.length > 0 ? featured : products;
  }, [products]);

  const spotlightProduct = featuredProducts[0] ?? products[0] ?? null;

  const averageRating = useMemo(() => {
    if (approvedReviews.length === 0) return null;
    const sum = approvedReviews.reduce((acc, r) => acc + r.rating, 0);
    return sum / approvedReviews.length;
  }, [approvedReviews]);

  const localBusinessSchema = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: settings.storeName,
    description: settings.tagline,
    telephone: settings.supportPhone,
    email: settings.supportEmail,
    address: {
      '@type': 'PostalAddress',
      streetAddress: settings.factoryAddress,
    },
  };

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessSchema) }}
      />

      <main className="flex-1">
        <HeroSection
          approvedReviewCount={approvedReviews.length}
          averageRating={averageRating}
        />

        <MaterialMarquee />

        <FeaturedCarousel products={featuredProducts} loading={loading} />

        <HowItWorksSection />

        <WorkshopBanner />

        <FeaturedProductSplit product={spotlightProduct} />

        {/* Genuine Approved Reviews (only shown when approved reviews exist) */}
        {approvedReviews.length > 0 && (
          <section id="reviews" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
            <Reveal>
              <div className="flex flex-col justify-between gap-4 border-b border-black/8 pb-6 sm:flex-row sm:items-end">
                <div className="space-y-2">
                  <Eyebrow>Customer Feedback</Eyebrow>
                  <h2 className="text-3xl font-bold tracking-tight text-[#0E0E11] sm:text-4xl">
                    Verified & Approved Reviews
                  </h2>
                </div>
                {averageRating !== null && (
                  <p className="text-sm font-semibold text-[#0E0E11]">
                    {averageRating.toFixed(1)} / 5.0 average across {approvedReviews.length}{' '}
                    {approvedReviews.length === 1 ? 'review' : 'reviews'}
                  </p>
                )}
              </div>

              <div className="mt-10 grid gap-8 md:grid-cols-3">
                {approvedReviews.slice(0, 3).map((review) => (
                  <article
                    key={review.id}
                    className="flex flex-col justify-between border-l-2 border-black/10 pl-5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div
                          className="flex items-center gap-0.5"
                          aria-label={`${review.rating} out of 5 stars`}
                        >
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`h-4 w-4 ${
                                star <= review.rating
                                  ? 'fill-[#1463FF] text-[#1463FF]'
                                  : 'text-black/15'
                              }`}
                            />
                          ))}
                        </div>
                        {review.isVerifiedPurchase && (
                          <Badge variant="green">Verified Purchase</Badge>
                        )}
                      </div>
                      <h3 className="mt-3 text-base font-bold text-[#0E0E11]">
                        {review.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#5A5F6A]">
                        “{review.comment}”
                      </p>
                    </div>

                    <p className="mt-4 text-xs text-[#5A5F6A]">
                      <span className="font-semibold text-[#0E0E11]">
                        {review.authorName}
                      </span>{' '}
                      •{' '}
                      <Link href="/shop" className="hover:text-[#1463FF]">
                        {review.productName}
                      </Link>
                    </p>
                  </article>
                ))}
              </div>
            </Reveal>
          </section>
        )}

        {/* FAQ */}
        <section id="faq" className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
          <Reveal>
            <div className="mb-8 space-y-2 text-center">
              <Eyebrow>Questions & Guidance</Eyebrow>
              <h2 className="text-3xl font-bold tracking-tight text-[#0E0E11] sm:text-4xl">
                Frequently Asked Questions
              </h2>
            </div>
            <Accordion items={FAQ_ITEMS} />
          </Reveal>
        </section>

        {/* Final Dark Rounded-3xl CTA */}
        <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
          <Reveal>
            <div className="relative overflow-hidden rounded-3xl bg-[#0E0E11] px-6 py-14 text-white sm:px-12 sm:py-20">
              {/* Subtle electric-blue glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(20,99,255,0.35),transparent_70%)]"
              />

              <div className="relative z-10 flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
                <div className="max-w-2xl space-y-4">
                  <Eyebrow light>Made to Order</Eyebrow>
                  <h2 className="text-3xl font-bold tracking-tight text-white leading-[1.06] sm:text-4xl lg:text-5xl">
                    Your comfort should not be one-size-fits-all.
                  </h2>
                  <p className="text-sm leading-relaxed text-white/70 sm:text-base">
                    Configure your exact mattress dimensions and comfort layers online, or
                    speak directly with our workshop team.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <PillLink href="/shop" variant="blue" withArrowBadge>
                    Explore Mattresses
                  </PillLink>
                  <PillLink href="/contact" variant="white">
                    Contact Workshop
                  </PillLink>
                </div>
              </div>
            </div>
          </Reveal>
        </section>
      </main>

      <Footer />
    </div>
  );
}
