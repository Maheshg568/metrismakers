'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import * as Dialog from '@radix-ui/react-dialog';
import {
  ArrowRight,
  Edit3,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { Footer } from '@/components/storefront/Footer';
import { Header } from '@/components/storefront/Header';
import { MattressConfigurator } from '@/components/storefront/MattressConfigurator';
import { Eyebrow } from '@/components/ui/Eyebrow';
import { PillLink } from '@/components/ui/PillButton';
import { ProductImage } from '@/components/ui/ProductImage';
import { useCartStore } from '@/features/cart/cart-store';
import { calculateCartTotals } from '@/features/cart/cart-utils';
import { calculateMattressPrice } from '@/features/pricing/pricing-engine';
import { useStoreSettings } from '@/features/settings/settings-context';
import { formatMinorCurrency } from '@/lib/currency';
import { productRepository } from '@/services';
import type { CartItem, MattressConfiguration, Product } from '@/types/domain';

export default function CartPage() {
  const {
    items,
    promoCode,
    discountMinor,
    hasHydrated,
    updateQuantity,
    updateItemConfiguration,
    removeItem,
    clearCart,
    applyPromoPlaceholder,
  } = useCartStore();
  const { settings } = useStoreSettings();

  const [productsMap, setProductsMap] = useState<Record<string, Product>>({});
  const [editingItem, setEditingItem] = useState<CartItem | null>(null);
  const [draftConfig, setDraftConfig] = useState<MattressConfiguration | null>(null);
  const [promoInput, setPromoInput] = useState(promoCode);
  const [promoMessage, setPromoMessage] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    async function loadProducts() {
      const list = await productRepository.list({ includeInactive: true });
      if (!mounted) return;
      const map: Record<string, Product> = {};
      list.forEach((p) => {
        map[p.id] = p;
      });
      setProductsMap(map);
    }
    void loadProducts();
    return () => {
      mounted = false;
    };
  }, []);

  const totals = calculateCartTotals(items, settings, discountMinor);

  const openEditModal = (item: CartItem) => {
    setEditingItem(item);
    setDraftConfig(structuredClone(item.configuration));
  };

  const handleSaveEdit = () => {
    if (!editingItem || !draftConfig) return;
    const product = productsMap[editingItem.productId];
    if (!product) return;

    const priceResult = calculateMattressPrice(product, draftConfig);
    if (!priceResult.valid) return;

    updateItemConfiguration(
      editingItem.id,
      draftConfig,
      priceResult.snapshot,
      priceResult.unitPriceMinor
    );
    setEditingItem(null);
    setDraftConfig(null);
  };

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const res = applyPromoPlaceholder(promoInput);
    setPromoMessage(res.message);
  };

  const editingProduct = editingItem ? productsMap[editingItem.productId] : undefined;
  const editingPriceResult =
    editingProduct && draftConfig
      ? calculateMattressPrice(editingProduct, draftConfig)
      : null;

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-black/8 pb-6">
          <div className="space-y-2">
            <Eyebrow>Review Configurations</Eyebrow>
            <h1 className="text-3xl font-bold tracking-tight text-[#0E0E11] sm:text-4xl">
              Shopping Cart
            </h1>
          </div>

          {hasHydrated && items.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="text-xs font-semibold text-red-700 hover:underline"
            >
              Clear All Items
            </button>
          )}
        </div>

        {!hasHydrated ? (
          <div className="mt-8 h-52 animate-pulse rounded-3xl bg-[#F4F5F8]" />
        ) : items.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-black/8 bg-[#F4F5F8] p-12 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-black/8 bg-white text-[#1463FF]">
              <ShoppingBag className="h-7 w-7 stroke-[1.5]" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-2xl font-bold text-[#0E0E11]">
              Your cart is empty
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-[#5A5F6A]">
              Explore our factory-direct mattresses and configure your ideal size, core material,
              and comfort layering.
            </p>
            <div className="mt-6">
              <PillLink href="/shop" variant="dark" withArrowBadge>
                Explore Mattresses
              </PillLink>
            </div>
          </div>
        ) : (
          <div className="mt-8 grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-8 space-y-4">
              {items.map((item) => {
                const prod = productsMap[item.productId];
                return (
                  <article
                    key={item.id}
                    className="rounded-3xl border border-black/8 bg-white p-5 sm:p-6"
                  >
                    <div className="flex flex-col gap-5 sm:flex-row">
                      <div className="w-full shrink-0 sm:w-36">
                        <ProductImage
                          images={prod?.images}
                          productName={item.productName}
                          category={prod?.category}
                          aspectRatio="4/3"
                        />
                      </div>

                      <div className="flex flex-1 flex-col justify-between gap-4">
                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                          <div className="space-y-2">
                            <Link
                              href={`/product/${item.productSlug}`}
                              className="text-lg font-bold text-[#0E0E11] hover:text-[#1463FF]"
                            >
                              {item.productName}
                            </Link>

                            <div className="flex flex-wrap gap-1.5 text-xs">
                              <span className="rounded-full border border-black/8 bg-[#F4F5F8] px-2.5 py-0.5 font-medium text-[#0E0E11]">
                                {item.snapshot.sizeLabel} ({item.snapshot.dimensionsLabel})
                              </span>
                              <span className="rounded-full border border-black/8 bg-[#F4F5F8] px-2.5 py-0.5 font-medium text-[#0E0E11]">
                                {item.snapshot.materialLabel}
                              </span>
                              <span className="rounded-full border border-black/8 bg-[#F4F5F8] px-2.5 py-0.5 font-medium text-[#0E0E11]">
                                {item.snapshot.stuffingLabel}
                              </span>
                              {item.snapshot.firmnessLabel && (
                                <span className="rounded-full border border-[#1463FF]/25 bg-[#1463FF]/10 px-2.5 py-0.5 font-semibold text-[#1463FF]">
                                  {item.snapshot.firmnessLabel}
                                </span>
                              )}
                              {item.snapshot.thicknessLabel && (
                                <span className="rounded-full border border-black/8 bg-[#F4F5F8] px-2.5 py-0.5 font-medium text-[#0E0E11]">
                                  {item.snapshot.thicknessLabel}
                                </span>
                              )}
                            </div>

                            <p className="font-mono text-[11px] text-[#5A5F6A]">
                              SKU: {item.snapshot.sku}
                            </p>
                          </div>

                          <div className="text-left sm:text-right">
                            <p className="text-lg font-bold text-[#0E0E11] tabular-nums">
                              {formatMinorCurrency(
                                item.unitPriceMinor * item.quantity,
                                settings.currency,
                                settings.locale
                              )}
                            </p>
                            <p className="text-xs text-[#5A5F6A]">
                              {formatMinorCurrency(
                                item.unitPriceMinor,
                                settings.currency,
                                settings.locale
                              )}{' '}
                              each
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black/6 pt-3.5">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <div className="inline-flex items-center rounded-full border border-black/12 bg-[#F4F5F8]">
                              <button
                                type="button"
                                onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                aria-label="Decrease quantity"
                                className="p-2 text-[#0E0E11] hover:text-[#1463FF]"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="min-w-[32px] text-center text-xs font-bold tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                aria-label="Increase quantity"
                                className="p-2 text-[#0E0E11] hover:text-[#1463FF]"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            {prod && (
                              <button
                                type="button"
                                onClick={() => openEditModal(item)}
                                className="inline-flex items-center gap-1.5 rounded-full border border-black/12 bg-white px-3.5 py-2 text-xs font-semibold text-[#0E0E11] transition-colors hover:border-[#1463FF] hover:text-[#1463FF]"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                                <span>Edit Layers</span>
                              </button>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 hover:underline"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Summary */}
            <aside className="lg:col-span-4">
              <div className="sticky top-24 rounded-3xl border border-black/8 bg-[#F4F5F8] p-6 space-y-5">
                <h2 className="text-xl font-bold text-[#0E0E11]">Order Summary</h2>

                <form onSubmit={handleApplyPromo} className="space-y-2">
                  <label htmlFor="promo-code" className="block text-xs font-semibold text-[#5A5F6A]">
                    Promo Code (Demo: try FACTORY500)
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="promo-code"
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      placeholder="FACTORY500"
                      className="flex-1 rounded-xl border border-black/12 bg-white px-3 py-2 text-xs uppercase"
                    />
                    <button
                      type="submit"
                      className="rounded-full border border-black/12 bg-white px-4 py-2 text-xs font-semibold text-[#0E0E11] hover:border-black/30"
                    >
                      Apply
                    </button>
                  </div>
                  {promoMessage && (
                    <p className="text-[11px] font-medium text-[#1463FF]">{promoMessage}</p>
                  )}
                </form>

                <div className="space-y-2.5 border-t border-black/8 pt-4 text-sm">
                  <div className="flex justify-between text-[#5A5F6A]">
                    <span>Subtotal ({totals.itemCount} items)</span>
                    <span className="tabular-nums">
                      {formatMinorCurrency(
                        totals.subtotalMinor,
                        settings.currency,
                        settings.locale
                      )}
                    </span>
                  </div>
                  {totals.discountMinor > 0 && (
                    <div className="flex justify-between font-medium text-[#10B981]">
                      <span>Demo Discount</span>
                      <span className="tabular-nums">
                        −
                        {formatMinorCurrency(
                          totals.discountMinor,
                          settings.currency,
                          settings.locale
                        )}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#5A5F6A]">
                    <span>Shipping</span>
                    <span className="tabular-nums">
                      {totals.shippingMinor === 0
                        ? 'Free'
                        : formatMinorCurrency(
                            totals.shippingMinor,
                            settings.currency,
                            settings.locale
                          )}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#5A5F6A]">
                    <span>Estimated Tax ({settings.taxRatePercent}%)</span>
                    <span className="tabular-nums">
                      {formatMinorCurrency(
                        totals.taxMinor,
                        settings.currency,
                        settings.locale
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-black/10 pt-3 text-base font-bold text-[#0E0E11]">
                    <span>Grand Total</span>
                    <span className="text-xl text-[#1463FF] tabular-nums">
                      {formatMinorCurrency(
                        totals.grandTotalMinor,
                        settings.currency,
                        settings.locale
                      )}
                    </span>
                  </div>
                </div>

                <Link
                  href="/checkout"
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#0E0E11] px-5 py-3.5 text-sm font-bold text-white transition-colors hover:bg-[#1463FF]"
                >
                  <span>Proceed to Guest Checkout</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </aside>
          </div>
        )}
      </main>

      {/* Edit Configuration Modal */}
      <Dialog.Root
        open={Boolean(editingItem && editingProduct && draftConfig)}
        onOpenChange={(open) => {
          if (!open) {
            setEditingItem(null);
            setDraftConfig(null);
          }
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px]" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-[92vw] max-w-xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-3xl border border-black/10 bg-white p-6 shadow-2xl focus:outline-none">
            <div className="mb-4 flex items-center justify-between border-b border-black/8 pb-3">
              <Dialog.Title className="text-base font-bold text-[#0E0E11]">
                Edit Configuration — {editingItem?.productName}
              </Dialog.Title>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Close configuration editor"
                  className="rounded-full p-1 text-[#5A5F6A] hover:bg-[#F4F5F8]"
                >
                  <X className="h-5 w-5" />
                </button>
              </Dialog.Close>
            </div>

            {editingProduct && draftConfig && (
              <>
                <MattressConfigurator
                  product={editingProduct}
                  value={draftConfig}
                  onChange={setDraftConfig}
                  compact
                />
                <div className="mt-5 flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingItem(null);
                      setDraftConfig(null);
                    }}
                    className="rounded-full border border-black/15 px-4 py-2 text-xs font-semibold text-[#0E0E11] hover:bg-[#F4F5F8]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!editingPriceResult?.valid}
                    onClick={handleSaveEdit}
                    className="rounded-full bg-[#1463FF] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0E52DB] disabled:opacity-50"
                  >
                    Save Configuration
                  </button>
                </div>
              </>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <Footer />
    </div>
  );
}
