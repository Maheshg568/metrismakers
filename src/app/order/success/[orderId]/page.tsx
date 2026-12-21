'use client';

import React, { Suspense, use, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  ExternalLink,
  Factory,
  Info,
  PackageSearch,
  QrCode,
  ShieldAlert,
  Truck,
} from 'lucide-react';
import { Footer } from '@/components/storefront/Footer';
import { Header } from '@/components/storefront/Header';
import { Eyebrow } from '@/components/ui/Eyebrow';
import { downloadOrderInvoicePdf } from '@/features/invoices/invoice-generator';
import {
  getOrderStatusLabel,
  getPaymentMethodLabel,
  getPaymentStatusLabel,
} from '@/features/orders/tracking-utils';
import {
  buildUpiPaymentUri,
  formatRupeesForUpi,
  isUpiAvailable,
} from '@/features/payments/upi';
import { useStoreSettings } from '@/features/settings/settings-context';
import { formatMinorCurrency } from '@/lib/currency';
import { formatDate } from '@/lib/utils';
import { orderRepository } from '@/services';
import { ORDERS_UPDATED_EVENT, STORAGE_KEYS } from '@/services/storage';
import type { Order } from '@/types/domain';

const NEXT_STEPS = [
  {
    title: 'Workshop Verification',
    desc: 'We verify your dimensions and allocate materials.',
    icon: ClipboardCheck,
  },
  {
    title: 'Made to Order',
    desc: 'Your mattress core and comfort layers are assembled.',
    icon: Factory,
  },
  {
    title: 'Quality Check & Dispatch',
    desc: 'Inspected and sent out with live tracking updates.',
    icon: Truck,
  },
];

function OrderSuccessContent({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = use(params);
  const { settings } = useStoreSettings();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [utrInput, setUtrInput] = useState('');
  const [utrSubmitting, setUtrSubmitting] = useState(false);
  const [utrError, setUtrError] = useState<string | null>(null);
  const [utrSuccess, setUtrSuccess] = useState<string | null>(null);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const autoDownloadedRef = useRef<string | null>(null);

  const maybeAutoDownloadBill = useCallback(
    (targetOrder: Order | null) => {
      if (!targetOrder || targetOrder.payment.status !== 'paid') return;
      if (autoDownloadedRef.current === targetOrder.id) return;
      autoDownloadedRef.current = targetOrder.id;
      try {
        const flagKey = `mms_invoice_downloaded_${targetOrder.id}`;
        if (!window.sessionStorage.getItem(flagKey)) {
          downloadOrderInvoicePdf(targetOrder, settings);
          window.sessionStorage.setItem(flagKey, '1');
        }
      } catch {
        // Ignore sessionStorage or PDF auto-download errors in restricted environments
      }
    },
    [settings]
  );

  const loadOrder = useCallback(async () => {
    const found = await orderRepository.getById(orderId);
    setOrder(found);
    if (found?.payment.customerUtr) {
      setUtrInput((prev) => prev || found.payment.customerUtr || '');
    }
    maybeAutoDownloadBill(found);
    return found;
  }, [orderId, maybeAutoDownloadBill]);

  useEffect(() => {
    let mounted = true;
    async function init() {
      try {
        await loadOrder();
      } finally {
        if (mounted) setLoading(false);
      }
    }
    void init();
    return () => {
      mounted = false;
    };
  }, [loadOrder]);

  useEffect(() => {
    const handleSync = () => {
      void loadOrder();
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEYS.ORDERS || e.key === null) {
        void loadOrder();
      }
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void loadOrder();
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
  }, [loadOrder]);

  const upiStatus = isUpiAvailable(settings);
  const isCodOrder = order?.payment.method === 'cod';
  const codAdvanceMinor = isCodOrder
    ? (order.payment.advanceAmountMinor ?? Math.round(order.grandTotalMinor / 2))
    : 0;
  const codRemainingMinor = isCodOrder
    ? (order.payment.remainingAmountMinor ?? order.grandTotalMinor - codAdvanceMinor)
    : 0;
  const payableNowMinor = isCodOrder ? codAdvanceMinor : (order?.grandTotalMinor ?? 0);

  const showPaymentQrSection =
    Boolean(order) &&
    (order?.payment.method === 'upi_qr' ||
      (order?.payment.method === 'cod' && order.payment.advanceAmountMinor !== undefined));

  const upiUri =
    order && showPaymentQrSection && upiStatus.available
      ? buildUpiPaymentUri({
          upiId: settings.upiId,
          payeeName: settings.upiPayeeName,
          amountMinor: payableNowMinor,
          orderNumber: order.orderNumber,
          transactionRef: order.payment.transactionRef,
        })
      : null;

  const handleCopyUpi = async () => {
    if (!settings.upiId) return;
    try {
      await navigator.clipboard.writeText(settings.upiId);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleUtrSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order || utrSubmitting) return;
    setUtrError(null);
    setUtrSuccess(null);

    const trimmed = utrInput.trim();
    if (trimmed.length < 6) {
      setUtrError('Please enter a valid UPI transaction reference / UTR (at least 6 characters).');
      return;
    }

    setUtrSubmitting(true);
    try {
      const updated = await orderRepository.submitCustomerUtr({
        orderId: order.id,
        utr: trimmed,
      });
      setOrder(updated);
      setUtrSuccess(
        'UTR submitted. Your payment is now Pending Verification until confirmed by our admin team.'
      );
    } catch (err) {
      setUtrError(err instanceof Error ? err.message : 'Unable to save UTR.');
    } finally {
      setUtrSubmitting(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
      {loading ? (
        <div className="h-80 animate-pulse rounded-3xl bg-[#F4F5F8]" />
      ) : !order ? (
        <div className="rounded-3xl border border-black/8 bg-[#F4F5F8] p-10 text-center">
          <h1 className="text-2xl font-bold text-[#0E0E11]">Demo order not found</h1>
          <p className="mt-2 text-sm text-[#5A5F6A]">
            Demo orders are stored only in this browser’s local storage.
          </p>
          <Link
            href="/shop"
            className="mt-5 inline-flex rounded-full bg-[#0E0E11] px-6 py-2.5 text-sm font-semibold text-white"
          >
            Return to Shop
          </Link>
        </div>
      ) : (
        <div className="rounded-3xl border border-black/8 bg-white p-6 sm:p-8 shadow-xs">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#10B981]/15 text-[#10B981]">
                <CheckCircle2 className="h-6 w-6" />
              </span>
              <div>
                <Eyebrow>Demo Order Recorded</Eyebrow>
                <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0E0E11] sm:text-3xl">
                  Thank you, {order.customer.fullName}
                </h1>
              </div>
            </div>

            <div className="rounded-2xl border border-black/8 bg-[#F4F5F8] px-4 py-2.5">
              <p className="text-[11px] font-semibold text-[#5A5F6A] uppercase">Order Number</p>
              <p className="font-mono text-base font-bold text-[#1463FF]">
                {order.orderNumber}
              </p>
            </div>
          </div>

          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-black/8 bg-[#F4F5F8] p-3.5 text-xs text-[#424650]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1463FF]" />
            <p>
              <strong>Order Recorded ({getPaymentMethodLabel(order.payment.method)}):</strong>{' '}
              Confirmation notification to{' '}
              <span className="font-semibold">{order.customer.email}</span> was{' '}
              <strong>simulated</strong> locally.{' '}
              {order.payment.status === 'paid'
                ? 'Payment is completed and your PDF bill has been generated.'
                : 'Your PDF bill will be generated automatically once payment is completed.'}
            </p>
          </div>

          {showPaymentQrSection && (
            <section className="mt-6 rounded-3xl border border-[#1463FF]/25 bg-[#F4F5F8] p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <QrCode className="h-5 w-5 text-[#1463FF]" />
                  <div>
                    <h2 className="text-base font-bold text-[#0E0E11]">
                      {isCodOrder
                        ? 'Pay 50% Advance to Confirm & Dispatch Order'
                        : 'Complete Payment via UPI QR'}
                    </h2>
                    <p className="text-xs text-[#5A5F6A]">
                      {isCodOrder
                        ? 'Step 1: Pay 50% advance now • Step 2: Sent by transport • Step 3: Pay remaining 50% after delivery.'
                        : 'Scan with Google Pay, PhonePe, Paytm, or any UPI app.'}
                    </p>
                  </div>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    order.payment.status === 'paid'
                      ? 'bg-emerald-100 text-emerald-800'
                      : order.payment.status === 'failed'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-amber-100 text-amber-900'
                  }`}
                >
                  {isCodOrder && order.payment.advancePaid && order.payment.status !== 'paid'
                    ? '50% Advance Verified • 50% Due on Delivery'
                    : getPaymentStatusLabel(order.payment.status)}
                </span>
              </div>

              {order.payment.status === 'paid' ? (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
                  <strong>Payment Completed:</strong>{' '}
                  {isCodOrder
                    ? 'Both the 50% advance and the remaining 50% COD balance have been received. Your PDF bill is ready below.'
                    : `Your UPI payment (UTR: ${order.payment.customerUtr}) has been verified by our team. Your PDF bill is ready below.`}
                </div>
              ) : isCodOrder && order.payment.advancePaid ? (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900 space-y-1">
                  <p>
                    <strong>50% Advance Verified:</strong>{' '}
                    {formatMinorCurrency(codAdvanceMinor, order.currency, settings.locale)} received
                    (UTR: <span className="font-mono">{order.payment.customerUtr}</span>).
                  </p>
                  <p>
                    Your mattress is cleared for manufacturing and transport. Remaining 50% (
                    <strong>
                      {formatMinorCurrency(codRemainingMinor, order.currency, settings.locale)}
                    </strong>
                    ) is payable after delivery.
                  </p>
                </div>
              ) : (
                <div className="grid gap-6 md:grid-cols-12 items-start">
                  <div className="md:col-span-5 flex flex-col items-center rounded-2xl border border-black/8 bg-white p-5">
                    {upiUri ? (
                      <>
                        <QRCodeSVG value={upiUri} size={196} includeMargin />
                        <p className="mt-3 text-center text-xs font-bold text-[#0E0E11]">
                          {isCodOrder ? 'Pay 50% Advance ' : 'Pay Exactly '}
                          <span className="text-[#1463FF] tabular-nums">
                            {formatMinorCurrency(
                              payableNowMinor,
                              order.currency,
                              settings.locale
                            )}
                          </span>
                        </p>
                        <p className="text-[11px] text-[#5A5F6A]">
                          ({formatRupeesForUpi(payableNowMinor)} INR)
                        </p>
                        {isCodOrder && (
                          <p className="mt-1 text-center text-[11px] text-[#5A5F6A]">
                            Remaining 50% after delivery:{' '}
                            {formatMinorCurrency(codRemainingMinor, order.currency, settings.locale)}
                          </p>
                        )}
                      </>
                    ) : (
                      <div className="py-8 text-center text-xs text-amber-800">
                        <ShieldAlert className="mx-auto mb-2 h-6 w-6 text-amber-600" />
                        <p className="font-semibold">Merchant UPI details unavailable</p>
                        <p className="mt-1 text-[11px]">
                          {upiStatus.reason || 'Configure UPI ID in Admin Settings.'}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="md:col-span-7 space-y-4 text-xs">
                    <div className="rounded-2xl border border-black/8 bg-white p-4 space-y-2">
                      <div className="flex justify-between gap-2">
                        <span className="text-[#5A5F6A]">Merchant Name</span>
                        <span className="font-bold text-[#0E0E11]">{settings.upiPayeeName}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#5A5F6A]">Merchant UPI ID</span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-[#0E0E11]">
                            {settings.upiId || 'Not configured'}
                          </span>
                          {settings.upiId && (
                            <button
                              type="button"
                              onClick={handleCopyUpi}
                              className="inline-flex items-center gap-1 rounded-full border border-black/10 px-2.5 py-1 text-[11px] font-semibold hover:bg-[#F4F5F8]"
                            >
                              {copiedUpi ? (
                                <>
                                  <Check className="h-3 w-3 text-[#10B981]" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[#5A5F6A]">Order Number</span>
                        <span className="font-mono font-bold text-[#1463FF]">
                          {order.orderNumber}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-[#5A5F6A]">Payment Ref</span>
                        <span className="font-mono text-[#0E0E11]">
                          {order.payment.transactionRef}
                        </span>
                      </div>
                    </div>

                    {upiUri && (
                      <a
                        href={upiUri}
                        className="inline-flex items-center gap-2 rounded-full bg-[#1463FF] px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#0E52DB]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>Open UPI App</span>
                      </a>
                    )}

                    <form
                      onSubmit={handleUtrSubmit}
                      className="rounded-2xl border border-black/8 bg-white p-4 space-y-3"
                    >
                      <div>
                        <label
                          htmlFor="utrInput"
                          className="block text-xs font-bold text-[#0E0E11]"
                        >
                          Submit UPI Transaction Reference / UTR
                        </label>
                        <p className="mt-0.5 text-[11px] text-[#5A5F6A]">
                          After scanning and paying, enter your 12-digit UTR or UPI reference ID.
                          Payment stays <strong>Pending Verification</strong> until an admin
                          confirms receipt.
                        </p>
                      </div>
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <input
                          id="utrInput"
                          type="text"
                          value={utrInput}
                          onChange={(e) => setUtrInput(e.target.value)}
                          placeholder="e.g. 432198765432"
                          className="flex-1 rounded-xl border border-black/15 bg-[#F4F5F8] px-3 py-2 text-xs font-mono focus:bg-white"
                        />
                        <button
                          type="submit"
                          disabled={utrSubmitting}
                          className="rounded-full bg-[#0E0E11] px-4 py-2 text-xs font-bold text-white hover:bg-[#1463FF] disabled:opacity-60"
                        >
                          {utrSubmitting
                            ? 'Saving UTR...'
                            : order.payment.customerUtr
                              ? 'Update UTR'
                              : 'Submit UTR'}
                        </button>
                      </div>
                      {utrError && (
                        <p className="text-[11px] font-semibold text-red-700">{utrError}</p>
                      )}
                      {(utrSuccess || order.payment.status === 'verification_pending') && (
                        <p className="text-[11px] font-semibold text-amber-800">
                          {utrSuccess ||
                            `UTR (${order.payment.customerUtr}) submitted. Payment Pending Verification by admin.`}
                        </p>
                      )}
                      {order.payment.status === 'failed' && (
                        <p className="text-[11px] font-semibold text-red-700">
                          Previous payment check failed
                          {order.payment.verificationNote
                            ? `: ${order.payment.verificationNote}`
                            : '.'}{' '}
                          Please verify and submit a valid UTR.
                        </p>
                      )}
                    </form>
                  </div>
                </div>
              )}
            </section>
          )}

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {NEXT_STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.title}
                  className="rounded-2xl border border-black/6 bg-[#F4F5F8]/70 p-4"
                >
                  <Icon className="h-5 w-5 text-[#1463FF]" />
                  <p className="mt-2.5 text-xs font-bold text-[#0E0E11]">{step.title}</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-[#5A5F6A]">
                    {step.desc}
                  </p>
                </div>
              );
            })}
          </div>

          <dl className="mt-6 grid gap-4 border-t border-black/8 pt-6 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-xs text-[#5A5F6A]">Status</dt>
              <dd className="mt-0.5 font-bold text-[#1463FF]">
                {getOrderStatusLabel(order.status)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#5A5F6A]">Payment Status</dt>
              <dd className="mt-0.5 font-bold text-[#0E0E11]">
                {getPaymentStatusLabel(order.payment.status)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#5A5F6A]">Order Total</dt>
              <dd className="mt-0.5 font-bold text-[#0E0E11] tabular-nums">
                {formatMinorCurrency(
                  order.grandTotalMinor,
                  order.currency,
                  settings.locale
                )}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#5A5F6A]">Est. Delivery</dt>
              <dd className="mt-0.5 font-bold text-[#0E0E11]">
                {formatDate(order.estimatedDeliveryDate, settings.locale)}
              </dd>
            </div>
          </dl>

          <div className="mt-6 border-t border-black/8 pt-6">
            <h2 className="text-xs font-bold tracking-wider text-[#5A5F6A] uppercase">
              Ordered Mattresses
            </h2>
            <ul className="mt-3 space-y-2.5">
              {order.items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-start justify-between gap-4 rounded-2xl border border-black/6 bg-[#F4F5F8] p-3.5 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#0E0E11]">
                      {item.productName} × {item.quantity}
                    </p>
                    <p className="mt-0.5 text-[#5A5F6A]">{item.snapshot.summaryText}</p>
                  </div>
                  <span className="font-bold text-[#0E0E11] tabular-nums">
                    {formatMinorCurrency(
                      item.lineTotalMinor,
                      order.currency,
                      settings.locale
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            {order.payment.status === 'paid' ? (
              <button
                type="button"
                onClick={() => downloadOrderInvoicePdf(order, settings)}
                className="inline-flex items-center gap-2 rounded-full bg-[#0E0E11] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1463FF]"
              >
                <Download className="h-4 w-4" />
                <span>Download Bill PDF</span>
              </button>
            ) : (
              <button
                type="button"
                disabled
                title="Bill PDF is generated after payment completion"
                className="inline-flex cursor-not-allowed items-center gap-2 rounded-full border border-black/15 bg-[#F4F5F8] px-6 py-3 text-sm font-semibold text-[#5A5F6A]"
              >
                <Download className="h-4 w-4" />
                <span>Bill Unlocks After Payment Completion</span>
              </button>
            )}
            <Link
              href={`/track-order?orderNumber=${encodeURIComponent(order.orderNumber)}`}
              className="inline-flex items-center gap-2 rounded-full bg-[#1463FF] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0E52DB]"
            >
              <PackageSearch className="h-4 w-4" />
              <span>Track Manufacturing & Delivery</span>
            </Link>
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 rounded-full border border-black/15 bg-white px-6 py-3 text-sm font-semibold text-[#0E0E11] transition-colors hover:bg-[#F4F5F8]"
            >
              <span>Continue Shopping</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      )}
    </main>
  );
}

export default function OrderSuccessPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <Suspense
        fallback={
          <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
            <div className="h-80 animate-pulse rounded-3xl bg-[#F4F5F8]" />
          </main>
        }
      >
        <OrderSuccessContent params={params} />
      </Suspense>
      <Footer />
    </div>
  );
}
