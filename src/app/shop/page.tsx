'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import * as Dialog from '@radix-ui/react-dialog';
import { Filter, Search, SlidersHorizontal, X } from 'lucide-react';
import { Footer } from '@/components/storefront/Footer';
import { Header } from '@/components/storefront/Header';
import { ProductCard } from '@/components/storefront/ProductCard';
import { Eyebrow } from '@/components/ui/Eyebrow';
import {
  ALL_FIRMNESS_IDS,
  ALL_MATERIAL_IDS,
  ALL_SIZE_IDS,
  FIRMNESS_OPTIONS,
  MATERIAL_OPTIONS,
  SIZE_OPTIONS,
} from '@/features/pricing/options';
import { useStoreSettings } from '@/features/settings/settings-context';
import { formatMinorCurrency } from '@/lib/currency';
import { productRepository, reviewRepository } from '@/services';
import type { FirmnessId, MaterialId, Product, Review, SizeId } from '@/types/domain';

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'rating';

function ShopContent() {
  const searchParams = useSearchParams();
  return <ShopContentInner key={searchParams.toString()} />;
}

function ShopContentInner() {
  const searchParams = useSearchParams();
  const { settings } = useStoreSettings();

  const initialMaterial = searchParams.get('material') as MaterialId | null;
  const initialSize = searchParams.get('size') as SizeId | null;

  const [products, setProducts] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedMaterial, setSelectedMaterial] = useState<MaterialId | 'all'>(
    initialMaterial && ALL_MATERIAL_IDS.includes(initialMaterial)
      ? initialMaterial
      : 'all'
  );
  const [selectedSize, setSelectedSize] = useState<SizeId | 'all'>(
    initialSize && ALL_SIZE_IDS.includes(initialSize) ? initialSize : 'all'
  );
  const [selectedFirmness, setSelectedFirmness] = useState<FirmnessId | 'all'>('all');
  const [maxPriceMinor, setMaxPriceMinor] = useState<number>(3000000);
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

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
        setReviews(revs.filter((r) => r.status === 'approved'));
      } finally {
        if (mounted) setLoading(false);
      }
    }
    void load();
    return () => {
      mounted = false;
    };
  }, []);

  const categories = useMemo(
    () => Array.from(new Set(products.map((p) => p.category))).sort(),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const getProductRating = (productId: string) => {
      const prodReviews = reviews.filter((r) => r.productId === productId);
      if (prodReviews.length === 0) return 0;
      return prodReviews.reduce((sum, r) => sum + r.rating, 0) / prodReviews.length;
    };

    const list = products.filter((p) => {
      if (q) {
        const hay = `${p.name} ${p.subtitle} ${p.description} ${p.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      if (selectedMaterial !== 'all' && !p.supportedMaterials.includes(selectedMaterial)) {
        return false;
      }
      if (selectedSize !== 'all' && !p.supportedSizes.includes(selectedSize)) {
        return false;
      }
      if (selectedFirmness !== 'all' && !p.supportedFirmnesses.includes(selectedFirmness)) {
        return false;
      }
      if (p.basePriceMinor > maxPriceMinor) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price-asc') return a.basePriceMinor - b.basePriceMinor;
      if (sortBy === 'price-desc') return b.basePriceMinor - a.basePriceMinor;
      if (sortBy === 'rating') return getProductRating(b.id) - getProductRating(a.id);
      if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
  }, [
    products,
    reviews,
    searchQuery,
    selectedCategory,
    selectedMaterial,
    selectedSize,
    selectedFirmness,
    maxPriceMinor,
    sortBy,
  ]);

  const activeFilterChips: { key: string; label: string; clear: () => void }[] = [];
  if (searchQuery.trim()) {
    activeFilterChips.push({
      key: 'search',
      label: `Search: "${searchQuery.trim()}"`,
      clear: () => setSearchQuery(''),
    });
  }
  if (selectedCategory !== 'all') {
    activeFilterChips.push({
      key: 'cat',
      label: `Category: ${selectedCategory}`,
      clear: () => setSelectedCategory('all'),
    });
  }
  if (selectedMaterial !== 'all') {
    activeFilterChips.push({
      key: 'mat',
      label: `Core: ${MATERIAL_OPTIONS[selectedMaterial].label}`,
      clear: () => setSelectedMaterial('all'),
    });
  }
  if (selectedSize !== 'all') {
    activeFilterChips.push({
      key: 'size',
      label: `Size: ${SIZE_OPTIONS[selectedSize].label}`,
      clear: () => setSelectedSize('all'),
    });
  }
  if (selectedFirmness !== 'all') {
    activeFilterChips.push({
      key: 'firm',
      label: `Firmness: ${FIRMNESS_OPTIONS[selectedFirmness].label}`,
      clear: () => setSelectedFirmness('all'),
    });
  }
  if (maxPriceMinor < 3000000) {
    activeFilterChips.push({
      key: 'price',
      label: `Max: ${formatMinorCurrency(maxPriceMinor, settings.currency, settings.locale)}`,
      clear: () => setMaxPriceMinor(3000000),
    });
  }

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedMaterial('all');
    setSelectedSize('all');
    setSelectedFirmness('all');
    setMaxPriceMinor(3000000);
    setSortBy('featured');
  };

  const filterPanel = (
    <div className="space-y-5">
      <div>
        <label htmlFor="filter-category" className="block text-[11px] font-bold tracking-wider text-[#5A5F6A] uppercase">
          Category
        </label>
        <select
          id="filter-category"
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="mt-1.5 w-full rounded-xl border border-black/12 bg-white px-3 py-2.5 text-sm text-[#0E0E11]"
        >
          <option value="all">All Categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="filter-material" className="block text-[11px] font-bold tracking-wider text-[#5A5F6A] uppercase">
          Core Material
        </label>
        <select
          id="filter-material"
          value={selectedMaterial}
          onChange={(e) => setSelectedMaterial(e.target.value as MaterialId | 'all')}
          className="mt-1.5 w-full rounded-xl border border-black/12 bg-white px-3 py-2.5 text-sm text-[#0E0E11]"
        >
          <option value="all">All Materials</option>
          {ALL_MATERIAL_IDS.map((id) => (
            <option key={id} value={id}>
              {MATERIAL_OPTIONS[id].label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="filter-size" className="block text-[11px] font-bold tracking-wider text-[#5A5F6A] uppercase">
          Supported Size
        </label>
        <select
          id="filter-size"
          value={selectedSize}
          onChange={(e) => setSelectedSize(e.target.value as SizeId | 'all')}
          className="mt-1.5 w-full rounded-xl border border-black/12 bg-white px-3 py-2.5 text-sm text-[#0E0E11]"
        >
          <option value="all">All Sizes</option>
          {ALL_SIZE_IDS.map((id) => (
            <option key={id} value={id}>
              {SIZE_OPTIONS[id].label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="filter-firmness" className="block text-[11px] font-bold tracking-wider text-[#5A5F6A] uppercase">
          Firmness
        </label>
        <select
          id="filter-firmness"
          value={selectedFirmness}
          onChange={(e) => setSelectedFirmness(e.target.value as FirmnessId | 'all')}
          className="mt-1.5 w-full rounded-xl border border-black/12 bg-white px-3 py-2.5 text-sm text-[#0E0E11]"
        >
          <option value="all">All Firmness Levels</option>
          {ALL_FIRMNESS_IDS.map((id) => (
            <option key={id} value={id}>
              {FIRMNESS_OPTIONS[id].label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <div className="flex items-center justify-between text-xs font-semibold text-[#0E0E11]">
          <label htmlFor="filter-max-price" className="text-[11px] font-bold tracking-wider text-[#5A5F6A] uppercase">
            Max Base Price
          </label>
          <span className="font-bold text-[#1463FF]">
            {formatMinorCurrency(maxPriceMinor, settings.currency, settings.locale)}
          </span>
        </div>
        <input
          id="filter-max-price"
          type="range"
          min={600000}
          max={3000000}
          step={100000}
          value={maxPriceMinor}
          onChange={(e) => setMaxPriceMinor(Number(e.target.value))}
          className="mms-range mt-3 w-full"
        />
      </div>

      <button
        type="button"
        onClick={resetFilters}
        className="w-full rounded-full border border-black/15 bg-white px-3 py-2.5 text-xs font-semibold text-[#0E0E11] transition-colors hover:bg-[#F4F5F8]"
      >
        Reset All Filters
      </button>
    </div>
  );

  return (
    <>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-black/8 pb-6 md:flex-row md:items-end">
          <div className="space-y-2">
            <Eyebrow>Workshop Catalogue</Eyebrow>
            <h1 className="text-3xl font-bold tracking-tight text-[#0E0E11] leading-[1.05] sm:text-4xl">
              Explore Mattresses
            </h1>
          </div>
        </div>

        {/* Search & Sort Toolbar */}
        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-black/8 bg-[#F4F5F8] p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A5F6A]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search models, coir, latex, pocket spring..."
              aria-label="Search mattresses"
              className="w-full rounded-xl border border-black/10 bg-white py-2.5 pl-10 pr-4 text-sm text-[#0E0E11] placeholder:text-[#5A5F6A]/70"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold text-[#5A5F6A]">
              {filteredProducts.length} {filteredProducts.length === 1 ? 'model' : 'models'}
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="inline-flex items-center gap-2 rounded-full border border-black/12 bg-white px-3.5 py-2 text-xs font-semibold text-[#0E0E11] lg:hidden"
              >
                <Filter className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Filters</span>
                {activeFilterChips.length > 0 && (
                  <span className="rounded-full bg-[#1463FF] px-1.5 py-0.5 text-[10px] text-white">
                    {activeFilterChips.length}
                  </span>
                )}
              </button>

              <div className="flex items-center gap-2">
                <label htmlFor="sort-select" className="text-xs font-semibold text-[#5A5F6A]">
                  Sort:
                </label>
                <select
                  id="sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="rounded-xl border border-black/12 bg-white px-3 py-2 text-xs font-semibold text-[#0E0E11]"
                >
                  <option value="featured">Featured</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="rating">Highest Rated</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Active filter chips */}
        {activeFilterChips.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {activeFilterChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.clear}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#1463FF]/25 bg-[#1463FF]/10 px-3 py-1 text-xs font-semibold text-[#1463FF] transition-colors hover:bg-[#1463FF]/15"
              >
                <span>{chip.label}</span>
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            ))}
            <button
              type="button"
              onClick={resetFilters}
              className="px-2 py-1 text-xs font-semibold text-[#5A5F6A] hover:text-[#0E0E11] hover:underline"
            >
              Clear all
            </button>
          </div>
        )}

        {/* Main Grid */}
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <aside className="hidden lg:col-span-3 lg:block">
            <div className="sticky top-24 rounded-3xl border border-black/8 bg-[#F4F5F8] p-5">
              <div className="mb-4 flex items-center gap-2 border-b border-black/8 pb-3">
                <SlidersHorizontal className="h-4 w-4 text-[#1463FF]" aria-hidden="true" />
                <h2 className="text-sm font-bold text-[#0E0E11]">Refine Catalogue</h2>
              </div>
              {filterPanel}
            </div>
          </aside>

          <div className="lg:col-span-9">
            {loading ? (
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-[420px] animate-pulse rounded-3xl border border-black/8 bg-[#F4F5F8]"
                  />
                ))}
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="rounded-3xl border border-black/8 bg-[#F4F5F8] p-12 text-center">
                <p className="text-lg font-bold text-[#0E0E11]">
                  No mattresses match these filters
                </p>
                <p className="mt-1.5 text-sm text-[#5A5F6A]">
                  Try clearing one of your material, size, or base price filters.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-6 rounded-full bg-[#0E0E11] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1463FF]"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {filteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    approvedReviews={reviews.filter((r) => r.productId === product.id)}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Mobile Filter Drawer */}
      <Dialog.Root open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] lg:hidden" />
          <Dialog.Content className="fixed inset-y-0 right-0 z-50 flex w-full max-w-xs flex-col border-l border-black/10 bg-[#F4F5F8] p-5 shadow-2xl focus:outline-none lg:hidden">
            <div className="mb-4 flex items-center justify-between border-b border-black/8 pb-3">
              <Dialog.Title className="text-base font-bold text-[#0E0E11]">
                Refine Catalogue
              </Dialog.Title>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Close filters"
                  className="rounded-full p-1 text-[#5A5F6A] hover:bg-black/5"
                >
                  <X className="h-5 w-5" />
                </button>
              </Dialog.Close>
            </div>
            <div className="flex-1 overflow-y-auto">{filterPanel}</div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

export default function ShopPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <Suspense
        fallback={
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12">
            <div className="h-96 animate-pulse rounded-3xl bg-[#F4F5F8]" />
          </main>
        }
      >
        <ShopContent />
      </Suspense>
      <Footer />
    </div>
  );
}
