'use client';

import React from 'react';
import Link from 'next/link';
import * as Dialog from '@radix-ui/react-dialog';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCartStore } from '@/features/cart/cart-store';
import { calculateCartTotals } from '@/features/cart/cart-utils';
import { useStoreSettings } from '@/features/settings/settings-context';
import { formatMinorCurrency } from '@/lib/currency';

export function CartDrawer() {
  const {
    items,
    discountMinor,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
  } = useCartStore();
  const { settings } = useStoreSettings();

  const totals = calculateCartTotals(items, settings, discountMinor);

  return (
    <Dialog.Root open={isDrawerOpen} onOpenChange={(open) => !open && closeDrawer()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px]" />
        <Dialog.Content className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-black/10 bg-white shadow-2xl focus:outline-none">
          <div className="flex items-center justify-between border-b border-black/8 px-6 py-4">
            <Dialog.Title className="flex items-center gap-2.5 text-base font-bold text-[#0E0E11]">
              <ShoppingBag className="h-4 w-4 text-[#1463FF]" aria-hidden="true" />
              <span>Your Cart ({totals.itemCount})</span>
            </Dialog.Title>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close cart drawer"
                className="rounded-full p-1.5 text-[#5A5F6A] transition-colors hover:bg-[#F4F5F8] hover:text-[#0E0E11]"
              >
                <X className="h-5 w-5" />
              </button>
            </Dialog.Close>
          </div>

          <div className="flex-1 overflow-y-auto bg-[#F4F5F8]/60 p-5">
            {items.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-black/8 bg-white text-[#1463FF]">
                  <ShoppingBag className="h-6 w-6 stroke-[1.5]" aria-hidden="true" />
                </div>
                <p className="text-base font-bold text-[#0E0E11]">Your cart is empty</p>
                <p className="mt-1 max-w-xs text-sm text-[#5A5F6A]">
                  Configure a factory-direct mattress to see live pricing and add it here.
                </p>
                <Link
                  href="/shop"
                  onClick={closeDrawer}
                  className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#0E0E11] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1E1E24]"
                >
                  <span>Explore Mattresses</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            ) : (
              <ul className="space-y-3">
                {items.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-2xl border border-black/8 bg-white p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <Link
                          href={`/product/${item.productSlug}`}
                          onClick={closeDrawer}
                          className="text-sm font-bold text-[#0E0E11] hover:text-[#1463FF]"
                        >
                          {item.productName}
                        </Link>
                        <p className="mt-1 text-xs leading-relaxed text-[#5A5F6A]">
                          {item.snapshot.summaryText}
                        </p>
                        <p className="mt-1 font-mono text-[11px] text-[#5A5F6A]/80">
                          SKU: {item.snapshot.sku}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        aria-label={`Remove ${item.productName}`}
                        className="rounded-full p-1.5 text-[#5A5F6A] transition-colors hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-3.5 flex items-center justify-between border-t border-black/6 pt-3">
                      <div className="inline-flex items-center rounded-full border border-black/10 bg-[#F4F5F8]">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          aria-label="Decrease quantity"
                          className="p-1.5 text-[#0E0E11] hover:text-[#1463FF]"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-[28px] text-center text-xs font-bold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          aria-label="Increase quantity"
                          className="p-1.5 text-[#0E0E11] hover:text-[#1463FF]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <span className="text-sm font-bold text-[#0E0E11] tabular-nums">
                        {formatMinorCurrency(
                          item.unitPriceMinor * item.quantity,
                          settings.currency,
                          settings.locale
                        )}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {items.length > 0 && (
            <div className="border-t border-black/8 bg-white p-5 space-y-4">
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-[#5A5F6A]">
                  <span>Subtotal</span>
                  <span className="tabular-nums">
                    {formatMinorCurrency(
                      totals.subtotalMinor,
                      settings.currency,
                      settings.locale
                    )}
                  </span>
                </div>
                <div className="flex justify-between text-[#5A5F6A]">
                  <span>Estimated Shipping</span>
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
                <div className="flex justify-between border-t border-black/8 pt-2 text-base font-bold text-[#0E0E11]">
                  <span>Estimated Total (incl. tax)</span>
                  <span className="tabular-nums">
                    {formatMinorCurrency(
                      totals.grandTotalMinor,
                      settings.currency,
                      settings.locale
                    )}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  href="/cart"
                  onClick={closeDrawer}
                  className="inline-flex items-center justify-center rounded-full border border-black/15 bg-white px-4 py-2.5 text-sm font-semibold text-[#0E0E11] transition-colors hover:bg-[#F4F5F8]"
                >
                  View Cart
                </Link>
                <Link
                  href="/checkout"
                  onClick={closeDrawer}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#1463FF] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0E52DB]"
                >
                  <span>Checkout</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
