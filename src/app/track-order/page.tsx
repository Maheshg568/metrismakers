'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  HelpCircle,
  PackageSearch,
  Truck,
  XCircle,
} from 'lucide-react';
import { Footer } from '@/components/storefront/Footer';
import { Header } from '@/components/storefront/Header';
import { Badge } from '@/components/ui/Badge';
import { Eyebrow } from '@/components/ui/Eyebrow';
import {
  getOrderStatusLabel,
  getPaymentMethodLabel,
  getPaymentStatusLabel,
  maskAddressForTracking,
  ORDER_LIFECYCLE_STEPS,
} from '@/features/orders/tracking-utils';
import { useStoreSettings } from '@/features/settings/settings-context';
import { formatMinorCurrency } from '@/lib/currency';
import { formatDate, formatDateTime } from '@/lib/utils';
import { orderRepository } from '@/services';
import { ORDERS_UPDATED_EVENT, STORAGE_KEYS } from '@/services/storage';
import type { Order } from '@/types/domain';

function TrackOrderContent() {
  const searchParams = useSearchParams();
  const { settings } = useStoreSettings();

  const [orderNumber, setOrderNumber] = useState(searchParams.get('orderNumber') ?? '');
  const [contact, setContact] = useState('');
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);

  const refreshDisplayedOrder = useCallback(async () => {
    if (!order) return;
    try {
      const latest = await orderRepository.getById(order.id);
      if (latest) {
        setOrder(latest);
      }
    } catch {
      // Keep current snapshot if background refresh fails
    }
  }, [order]);

  useEffect(() => {
    if (!order) return;
    const handleSync = () => {
      void refreshDisplayedOrder();
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEYS.ORDERS || e.key === null) {
        void refreshDisplayedOrder();
      }
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void refreshDisplayedOrder();
      }
    };

    window.addEventListener(ORDERS_UPDATED_EVENT, handleSync);
    window.addEventListener('storage', handleStorage);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener(ORDERS_UPDATED_EVENT, handleSync);
      window.removeEventListener('storage', handleStorage);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [order, refreshDisplayedOrder]);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (searching) return;

    setError(null);
    setOrder(null);

    if (!orderNumber.trim() || !contact.trim()) {
      setError('Please enter both your order number and the email or phone used at checkout.');
      return;
    }

    setSearching(true);
    try {
      const matched = await orderRepository.findForTracking(orderNumber, contact);
      if (!matched) {
        setOrder(null);
        setError(
          'No matching order found. Please verify both the order number and the checkout email or phone number.'
        );
        return;
      }
      setOrder(matched);
    } catch {
      setOrder(null);
      setError('Unable to look up your order right now. Please try again.');
    } finally {
      setSearching(false);
    }
  };

  const activeStepIndex = order
    ? ORDER_LIFECYCLE_STEPS.findIndex((s) => s.status === order.status)
    : -1;

  const isCancelled = order?.status === 'cancelled' || order?.status === 'payment_failed';
  const isDelayed = order?.status === 'delayed_exception';

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
      <div className="space-y-2 border-b border-black/8 pb-6">
        <Eyebrow>Workshop & Delivery Tracker</Eyebrow>
        <h1 className="text-3xl font-bold tracking-tight text-[#0E0E11] sm:text-4xl">
          Track Your Mattress Order
        </h1>
        <p className="max-w-2xl text-sm text-[#5A5F6A]">
          Enter your order number along with the checkout email or phone number. Demo sample:{' '}
          <span className="font-mono font-semibold text-[#0E0E11]">MMS-2026-1002</span> +{' '}
          <span className="font-mono font-semibold text-[#0E0E11]">rohan.k@example.com</span>.
        </p>
      </div>

      <form
        onSubmit={handleTrack}
        className="mt-6 grid gap-4 rounded-3xl border border-black/8 bg-[#F4F5F8] p-5 sm:grid-cols-12 sm:items-end"
      >
        <div className="sm:col-span-5">
          <label htmlFor="track-order-num" className="block text-xs font-semibold text-[#0E0E11]">
            Order Number *
          </label>
          <input
            id="track-order-num"
            type="text"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="e.g. MMS-2026-1002"
            className="mt-1.5 w-full rounded-xl border border-black/12 bg-white px-3.5 py-2.5 text-sm uppercase"
          />
        </div>

        <div className="sm:col-span-5">
          <label htmlFor="track-contact" className="block text-xs font-semibold text-[#0E0E11]">
            Checkout Email or Phone *
          </label>
          <input
            id="track-contact"
            type="text"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder="email@example.com or 9988776655"
            className="mt-1.5 w-full rounded-xl border border-black/12 bg-white px-3.5 py-2.5 text-sm"
          />
        </div>

        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={searching}
            className="flex w-full items-center justify-center gap-1.5 rounded-full bg-[#0E0E11] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1463FF] disabled:opacity-60"
          >
            <PackageSearch className="h-4 w-4" />
            <span>{searching ? 'Checking...' : 'Track'}</span>
          </button>
        </div>
      </form>

      {error && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {order && (
        <div className="mt-8 space-y-6">
          <section className="rounded-3xl border border-black/8 bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-black/8 pb-5">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs font-bold text-[#5A5F6A]">
                    {order.orderNumber}
                  </span>
                  <Badge
                    variant={
                      isCancelled ? 'danger' : isDelayed ? 'amber' : 'blue'
                    }
                  >
                    {getOrderStatusLabel(order.status)}
                  </Badge>
                </div>
                <h2 className="text-2xl font-bold tracking-tight text-[#0E0E11] sm:text-3xl">
                  {getOrderStatusLabel(order.status)}
                </h2>
                {order.latestNote && (
                  <p className="text-sm text-[#424650]">
                    Latest update: <span className="font-medium">{order.latestNote}</span>
                  </p>
                )}
              </div>

              <div className="rounded-2xl border border-black/8 bg-[#F4F5F8] px-4 py-3 text-left sm:text-right">
                <p className="text-[11px] font-semibold text-[#5A5F6A] uppercase">
                  Estimated Delivery
                </p>
                <p className="mt-0.5 text-lg font-bold text-[#0E0E11]">
                  {formatDate(order.estimatedDeliveryDate, settings.locale)}
                </p>
              </div>
            </div>

            {isCancelled ? (
              <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
                <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" />
                <div>
                  <strong>{getOrderStatusLabel(order.status)}:</strong> Please review the event
                  history below or contact our workshop team for assistance.
                </div>
              </div>
            ) : isDelayed ? (
              <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                <div>
                  <strong>Delayed / Exception:</strong> Your mattress order has an exception
                  note. Check the latest update below or contact workshop support.
                </div>
              </div>
            ) : (
              <div className="mt-6 grid gap-2.5 sm:grid-cols-7">
                {ORDER_LIFECYCLE_STEPS.map((step, idx) => {
                  const completed = activeStepIndex > idx || order.status === 'delivered';
                  const current = activeStepIndex === idx && order.status !== 'delivered';
                  return (
                    <div
                      key={step.status}
                      className={`rounded-2xl border p-3 text-xs transition-colors ${
                        current
                          ? 'border-[#1463FF] bg-[#1463FF]/10 ring-1 ring-[#1463FF]'
                          : completed
                            ? 'border-[#10B981]/30 bg-[#10B981]/10'
                            : 'border-black/8 bg-[#F4F5F8]/70 opacity-65'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] font-bold text-[#5A5F6A]">
                          0{idx + 1}
                        </span>
                        {completed ? (
                          <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                        ) : current ? (
                          <Clock className="h-4 w-4 text-[#1463FF]" />
                        ) : (
                          <Clock className="h-4 w-4 text-black/25" />
                        )}
                      </div>
                      <p className="mt-2 font-bold text-[#0E0E11]">{step.label}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <div className="grid gap-6 lg:grid-cols-12">
            <section className="lg:col-span-7 rounded-3xl border border-black/8 bg-white p-6">
              <h3 className="text-lg font-bold text-[#0E0E11]">
                Manufacturing & Delivery Timeline
              </h3>
              <ol className="mt-5 space-y-5 border-l-2 border-[#1463FF]/25 pl-5">
                {[...order.trackingEvents].reverse().map((ev, idx) => (
                  <li key={ev.id} className="relative">
                    <span
                      className={`absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-white ${
                        idx === 0 ? 'bg-[#1463FF]' : 'bg-[#0E0E11]'
                      }`}
                    />
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-sm font-bold text-[#0E0E11]">{ev.title}</p>
                      <span className="text-xs text-[#5A5F6A]">
                        {formatDateTime(ev.timestamp, settings.locale)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#424650]">
                      {ev.description}
                    </p>
                    {ev.note && (
                      <p className="mt-1 text-xs font-medium text-[#1463FF]">
                        Note: {ev.note}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            </section>

            <aside className="lg:col-span-5 space-y-6">
              <div className="rounded-3xl border border-black/8 bg-[#F4F5F8] p-6 space-y-4">
                <h3 className="text-lg font-bold text-[#0E0E11]">
                  Order & Delivery Summary
                </h3>
                <dl className="space-y-3 text-xs">
                  <div>
                    <dt className="text-[#5A5F6A]">Payment Status</dt>
                    <dd className="mt-0.5 font-bold text-[#0E0E11]">
                      {getPaymentStatusLabel(order.payment.status)} •{' '}
                      {formatMinorCurrency(
                        order.grandTotalMinor,
                        order.currency,
                        settings.locale
                      )}
                    </dd>
                    <dd className="mt-0.5 text-[11px] text-[#5A5F6A]">
                      Method: {getPaymentMethodLabel(order.payment.method)}
                      {order.payment.customerUtr ? ` • UTR: ${order.payment.customerUtr}` : ''}
                    </dd>
                    {order.payment.method === 'cod' &&
                      order.payment.advanceAmountMinor !== undefined && (
                        <dd className="mt-1 text-[11px] text-[#424650]">
                          50% Advance:{' '}
                          <strong>
                            {formatMinorCurrency(
                              order.payment.advanceAmountMinor,
                              order.currency,
                              settings.locale
                            )}
                          </strong>{' '}
                          ({order.payment.advancePaid ? 'Verified' : 'Pending'}) • Remaining 50%
                          after delivery:{' '}
                          <strong>
                            {formatMinorCurrency(
                              order.payment.remainingAmountMinor ?? 0,
                              order.currency,
                              settings.locale
                            )}
                          </strong>
                        </dd>
                      )}
                  </div>
                  <div>
                    <dt className="text-[#5A5F6A]">Delivery Destination (Masked)</dt>
                    <dd className="mt-0.5 font-medium text-[#0E0E11]">
                      {maskAddressForTracking(order.customer.address)}
                    </dd>
                  </div>
                  {(order.courierName || order.trackingReference) && (
                    <div className="flex items-start gap-2.5 rounded-2xl border border-black/8 bg-white p-3">
                      <Truck className="mt-0.5 h-4 w-4 text-[#1463FF]" />
                      <div>
                        <p className="font-semibold text-[#0E0E11]">
                          {order.courierName ?? 'Courier'}
                        </p>
                        {order.trackingReference && (
                          <p className="font-mono text-[11px] text-[#5A5F6A]">
                            Ref: {order.trackingReference}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </dl>
              </div>

              <div className="rounded-3xl border border-black/8 bg-white p-6 space-y-3.5">
                <h3 className="text-lg font-bold text-[#0E0E11]">Configured Items</h3>
                <ul className="space-y-3">
                  {order.items.map((item) => (
                    <li
                      key={item.id}
                      className="rounded-2xl border border-black/6 bg-[#F4F5F8] p-3.5 text-xs"
                    >
                      <p className="font-bold text-[#0E0E11]">
                        {item.productName} × {item.quantity}
                      </p>
                      <p className="mt-1 text-[#5A5F6A]">{item.snapshot.summaryText}</p>
                      <p className="mt-1 font-mono text-[11px] text-[#5A5F6A]/80">
                        SKU: {item.snapshot.sku}
                      </p>
                    </li>
                  ))}
                </ul>

                <Link
                  href="/contact"
                  className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full border border-black/15 bg-white px-4 py-2.5 text-xs font-semibold text-[#0E0E11] transition-colors hover:bg-[#F4F5F8]"
                >
                  <HelpCircle className="h-4 w-4 text-[#1463FF]" />
                  <span>Need help? Contact Workshop Support</span>
                </Link>
              </div>
            </aside>
          </div>
        </div>
      )}
    </main>
  );
}

export default function TrackOrderPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-12">
            <div className="h-64 animate-pulse rounded-3xl bg-[#F4F5F8]" />
          </div>
        }
      >
        <TrackOrderContent />
      </Suspense>
      <Footer />
    </div>
  );
}
