'use client';

import React, { Suspense, use, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Check,
  Clock,
  ShieldCheck,
  ShoppingBag,
  Star,
} from 'lucide-react';
import { Mattress3DPreview } from '@/components/mattress-3d/Mattress3DPreview';
import { Footer } from '@/components/storefront/Footer';
import { Header } from '@/components/storefront/Header';
import { MattressConfigurator } from '@/components/storefront/MattressConfigurator';
import { ProductReviews } from '@/components/storefront/ProductReviews';
import { Accordion } from '@/components/ui/Accordion';
import { Badge } from '@/components/ui/Badge';
import { ProductImage } from '@/components/ui/ProductImage';
import { useCartStore } from '@/features/cart/cart-store';
import { MATERIAL_OPTIONS } from '@/features/pricing/options';
import { calculateMattressPrice } from '@/features/pricing/pricing-engine';
import { useStoreSettings } from '@/features/settings/settings-context';
import { formatMinorCurrency } from '@/lib/currency';
import { generateId } from '@/lib/utils';
import { productRepository, reviewRepository } from '@/services';
import type { MattressConfiguration, Product, Review } from '@/types/domain';

function ProductDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const { settings } = useStoreSettings();
  const { addItem, openDrawer } = useCartStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [approvedReviews, setApprovedReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [config, setConfig] = useState<MattressConfiguration | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      try {
        const found = await productRepository.getBySlug(slug);
        if (!mounted) return;
        setProduct(found);
        if (found) {
          setConfig(found.defaultConfiguration);
          const revs = await reviewRepository.listApprovedByProduct(found.id);
          if (mounted) setApprovedReviews(revs);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    void load();
    return () => {
      mounted = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-white">
        <Header />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6 h-[520px] animate-pulse rounded-3xl bg-[#F4F5F8]" />
            <div className="lg:col-span-6 h-[520px] animate-pulse rounded-3xl bg-[#F4F5F8]" />
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!product || !config) {
    return (
      <div className="flex min-h-screen flex-col bg-white">
        <Header />
        <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-4 py-20 text-center">
          <h1 className="text-2xl font-bold text-[#0E0E11]">Mattress not found</h1>
          <p className="mt-2 text-sm text-[#5A5F6A]">
            This mattress may have been deactivated or removed from the demo catalogue.
          </p>
          <Link
            href="/shop"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#0E0E11] px-6 py-3 text-sm font-semibold text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Shop
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const priceResult = calculateMattressPrice(product, config);
  const reviewCount = approvedReviews.length;
  const avgRating =
    reviewCount > 0
      ? approvedReviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount
      : null;

  const handleAddToCart = () => {
    if (!priceResult.valid || product.stock <= 0) return;

    addItem({
      id: generateId('ci'),
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      configuration: config,
      snapshot: priceResult.snapshot,
      unitPriceMinor: priceResult.unitPriceMinor,
      quantity,
    });
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
    openDrawer();
  };

  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    sku: priceResult.snapshot.sku,
    offers: {
      '@type': 'Offer',
      priceCurrency: settings.currency,
      price: (priceResult.unitPriceMinor / 100).toFixed(2),
      availability:
        product.stock > 0
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
    },
    ...(avgRating !== null
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: avgRating.toFixed(1),
            reviewCount,
          },
        }
      : {}),
  };

  const accordionItems = [
    {
      id: 'specs',
      title: 'Specifications & Construction',
      subtitle: 'Materials and build details for this model',
      defaultOpen: true,
      content: (
        <dl className="grid gap-3 sm:grid-cols-2">
          {product.specifications.map((spec) => (
            <div key={spec.label} className="rounded-2xl bg-[#F4F5F8] p-3.5">
              <dt className="text-xs font-semibold text-[#5A5F6A]">{spec.label}</dt>
              <dd className="mt-0.5 text-sm font-medium text-[#0E0E11]">{spec.value}</dd>
            </div>
          ))}
        </dl>
      ),
    },
    {
      id: 'materials',
      title: 'Supported Core Materials',
      subtitle: 'Options available in the configurator above',
      content: (
        <ul className="space-y-2.5">
          {product.supportedMaterials.map((mat) => {
            const m = MATERIAL_OPTIONS[mat];
            return (
              <li key={mat} className="flex items-start gap-2.5">
                <span
                  className="mt-1 h-3 w-3 shrink-0 rounded-full border border-black/15"
                  style={{ backgroundColor: m.colorHex }}
                />
                <div>
                  <span className="font-semibold text-[#0E0E11]">{m.label}: </span>
                  <span className="text-[#5A5F6A]">{m.description}</span>
                </div>
              </li>
            );
          })}
        </ul>
      ),
    },
    {
      id: 'care',
      title: 'Care Instructions',
      subtitle: 'Keep your mattress supportive for years',
      content: (
        <ul className="list-disc space-y-2 pl-5 text-[#424650]">
          {product.careInstructions.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>
      ),
    },
    {
      id: 'delivery',
      title: 'Workshop Lead Time & Delivery',
      subtitle: `Built to order in ~${product.leadTimeDays} days`,
      content: (
        <p className="leading-relaxed text-[#424650]">
          Once your order is confirmed, our workshop begins assembling your selected dimensions
          and comfort layers. Estimated build time is {product.leadTimeDays} days, followed by
          quality check and tracked delivery. Includes a {product.warrantyYears}-year manufacturer
          warranty.
        </p>
      ),
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-xs text-[#5A5F6A]">
          <Link href="/" className="hover:text-[#0E0E11]">
            Home
          </Link>
          <span>/</span>
          <Link href="/shop" className="hover:text-[#0E0E11]">
            Mattresses
          </Link>
          <span>/</span>
          <span className="font-semibold text-[#0E0E11]">{product.name}</span>
        </nav>

        <div className="grid items-start gap-10 lg:grid-cols-12">
          {/* Left Column: Image Gallery + 3D Preview + Accordions */}
          <div className="lg:col-span-6 space-y-6">
            <ProductImage
              images={product.images}
              productName={product.name}
              category={product.category}
              aspectRatio="4/3"
              priorityIndex={activeImageIdx}
            />

            {product.images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {product.images.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`h-16 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition-colors ${
                      idx === activeImageIdx ? 'border-[#1463FF]' : 'border-transparent'
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img.url}
                      alt={img.alt || product.name}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            <Mattress3DPreview
              configuration={config}
              summaryText={priceResult.snapshot.summaryText}
            />

            <Accordion items={accordionItems} />
          </div>

          {/* Right Column: Sticky Info + Configurator + CTA */}
          <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="neutral">{product.category}</Badge>
                <Badge variant={product.stock > 0 ? 'green' : 'danger'}>
                  {product.stock > 0
                    ? `Available (${product.stock} ready to craft)`
                    : 'Out of Stock'}
                </Badge>
                {avgRating !== null && (
                  <a
                    href="#reviews"
                    className="inline-flex items-center gap-1 rounded-full border border-black/10 bg-[#F4F5F8] px-2.5 py-0.5 text-[11px] font-semibold text-[#0E0E11] hover:border-[#1463FF]"
                  >
                    <Star className="h-3 w-3 fill-[#1463FF] text-[#1463FF]" />
                    <span>{avgRating.toFixed(1)}</span>
                    <span className="text-[#5A5F6A]">({reviewCount})</span>
                  </a>
                )}
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-[#0E0E11] leading-[1.06] sm:text-4xl">
                {product.name}
              </h1>

              <div className="flex items-baseline gap-3">
                <span className="text-2xl font-bold text-[#1463FF] tabular-nums">
                  {formatMinorCurrency(
                    priceResult.unitPriceMinor,
                    settings.currency,
                    settings.locale
                  )}
                </span>
                <span className="text-xs text-[#5A5F6A]">
                  Starting from{' '}
                  {formatMinorCurrency(
                    product.basePriceMinor,
                    settings.currency,
                    settings.locale
                  )}
                </span>
              </div>

              <p className="text-sm leading-relaxed text-[#424650] sm:text-base">
                {product.description}
              </p>

              <div className="flex flex-wrap gap-5 pt-1 text-xs font-medium text-[#5A5F6A]">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-[#1463FF]" />
                  <span>Workshop build: ~{product.leadTimeDays} days</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[#10B981]" />
                  <span>{product.warrantyYears}-year manufacturer warranty</span>
                </span>
              </div>
            </div>

            <div className="rounded-3xl border border-black/8 bg-white p-5 sm:p-6 shadow-xs">
              <MattressConfigurator
                product={product}
                value={config}
                onChange={setConfig}
                quantity={quantity}
                onQuantityChange={setQuantity}
              />

              <button
                type="button"
                disabled={!priceResult.valid || product.stock <= 0}
                onClick={handleAddToCart}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#0E0E11] px-6 py-4 text-sm font-bold text-white transition-all duration-150 hover:bg-[#1463FF] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {addedFeedback ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Added to Cart</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="h-4 w-4" />
                    <span>
                      Add to Cart —{' '}
                      {formatMinorCurrency(
                        priceResult.unitPriceMinor * quantity,
                        settings.currency,
                        settings.locale
                      )}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        <ProductReviews product={product} approvedReviews={approvedReviews} />
      </main>

      <Footer />
    </div>
  );
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen flex-col bg-white">
          <Header />
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-12">
              <div className="lg:col-span-6 h-[520px] animate-pulse rounded-3xl bg-[#F4F5F8]" />
              <div className="lg:col-span-6 h-[520px] animate-pulse rounded-3xl bg-[#F4F5F8]" />
            </div>
          </main>
          <Footer />
        </div>
      }
    >
      <ProductDetailContent params={params} />
    </Suspense>
  );
}
