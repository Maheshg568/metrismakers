'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import {
  AlertTriangle,
  Check,
  Copy,
  Lock,
  QrCode,
  ShieldAlert,
  Truck,
} from 'lucide-react';
import { z } from 'zod';
import { Footer } from '@/components/storefront/Footer';
import { Header } from '@/components/storefront/Header';
import { Eyebrow } from '@/components/ui/Eyebrow';
import { useCartStore } from '@/features/cart/cart-store';
import { calculateCartTotals } from '@/features/cart/cart-utils';
import { formatRupeesForUpi, isUpiAvailable } from '@/features/payments/upi';
import { useStoreSettings } from '@/features/settings/settings-context';
import { formatMinorCurrency } from '@/lib/currency';
import { generateId } from '@/lib/utils';
import { emailService, orderRepository, paymentService } from '@/services';
import type { OrderItem, PaymentMethod } from '@/types/domain';

const checkoutSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required.'),
  email: z.string().trim().email('Please enter a valid email address.'),
  phone: z
    .string()
    .trim()
    .min(7, 'Please enter a valid phone number.')
    .max(18, 'Phone number is too long.'),
  line1: z.string().trim().min(4, 'Address line 1 is required.'),
  line2: z.string().trim().optional(),
  city: z.string().trim().min(2, 'City is required.'),
  state: z.string().trim().min(2, 'State / region is required.'),
  postalCode: z.string().trim().min(4, 'Postal code is required.'),
  country: z.string().trim().min(2, 'Country is required.'),
  landmark: z.string().trim().optional(),
  deliveryNotes: z.string().trim().optional(),
  consentAccepted: z.boolean().refine((v) => v === true, {
    message: 'Please accept the demo order and privacy terms to continue.',
  }),
});

type CheckoutFormValues = z.infer<typeof checkoutSchema>;

function computeEstimatedDeliveryIso(days: number = 7): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

const CHECKOUT_STEPS = [
  { label: 'Cart', status: 'done' },
  { label: 'Details', status: 'active' },
  { label: 'Payment', status: 'active' },
  { label: 'Confirmation', status: 'upcoming' },
];

export default function CheckoutPage() {
  const router = useRouter();
  const { items, discountMinor, hasHydrated, clearCart } = useCartStore();
  const { settings } = useStoreSettings();

  const upiStatus = isUpiAvailable(settings);
  const [paymentMethod, setPaymentMethod] = useState<'upi_qr' | 'cod'>(() =>
    upiStatus.available ? 'upi_qr' : settings.codEnabled ? 'cod' : 'upi_qr'
  );
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      fullName: '',
      email: '',
      phone: '',
      line1: '',
      line2: '',
      city: '',
      state: '',
      postalCode: '',
      country: 'India',
      landmark: '',
      deliveryNotes: '',
      consentAccepted: false,
    },
  });

  const totals = calculateCartTotals(items, settings, discountMinor);

  const effectiveMethod: 'upi_qr' | 'cod' =
    paymentMethod === 'cod' && !settings.codEnabled && upiStatus.available
      ? 'upi_qr'
      : paymentMethod === 'upi_qr' && !upiStatus.available && settings.codEnabled
        ? 'cod'
        : paymentMethod;

  const handleCopyUpiId = async () => {
    if (!settings.upiId) return;
    try {
      await navigator.clipboard.writeText(settings.upiId);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  const onSubmit = async (values: CheckoutFormValues) => {
    if (isProcessing || items.length === 0) return;
    setIsProcessing(true);
    setCheckoutError(null);

    try {
      if (effectiveMethod === 'upi_qr' && !upiStatus.available) {
        setCheckoutError(
          upiStatus.reason || 'UPI QR payment is not configured or unavailable.'
        );
        return;
      }
      if (effectiveMethod === 'cod' && !settings.codEnabled) {
        setCheckoutError('Cash on Delivery is currently disabled in store settings.');
        return;
      }

      const payment = await paymentService.processDemoPayment({
        method: effectiveMethod as PaymentMethod,
        amountMinor: totals.grandTotalMinor,
        currency: settings.currency,
      });

      if (payment.status === 'failed') {
        setCheckoutError(
          `Payment initialization failed (Ref: ${payment.transactionRef}). Please try again or choose Cash on Delivery.`
        );
        return;
      }

      const orderItems: OrderItem[] = items.map((item) => ({
        id: generateId('oi'),
        productId: item.productId,
        productSlug: item.productSlug,
        productName: item.productName,
        configuration: item.configuration,
        snapshot: item.snapshot,
        unitPriceMinor: item.unitPriceMinor,
        quantity: item.quantity,
        lineTotalMinor: item.unitPriceMinor * item.quantity,
      }));

      const estimatedDelivery = computeEstimatedDeliveryIso(7);

      const order = await orderRepository.create({
        customer: {
          fullName: values.fullName,
          email: values.email,
          phone: values.phone,
          address: {
            line1: values.line1,
            line2: values.line2 || undefined,
            city: values.city,
            state: values.state,
            postalCode: values.postalCode,
            country: values.country,
            landmark: values.landmark || undefined,
          },
          deliveryNotes: values.deliveryNotes || undefined,
          consentAccepted: values.consentAccepted,
        },
        items: orderItems,
        subtotalMinor: totals.subtotalMinor,
        shippingMinor: totals.shippingMinor,
        taxMinor: totals.taxMinor,
        discountMinor: totals.discountMinor,
        grandTotalMinor: totals.grandTotalMinor,
        currency: settings.currency,
        payment,
        initialStatus: payment.status === 'paid' ? 'order_confirmed' : 'order_placed',
        estimatedDeliveryDate: estimatedDelivery,
      });

      await emailService.sendSimulatedOrderNotification({
        order,
        type: 'order_confirmation',
      });
      await emailService.sendSimulatedOrderNotification({
        order,
        type: 'payment_result',
      });

      clearCart();
      router.push(`/order/success/${order.id}`);
    } catch {
      setCheckoutError('An unexpected error occurred while creating your demo order.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-black/8 pb-6 md:flex-row md:items-end">
          <div className="space-y-2">
            <Eyebrow>No Account Required</Eyebrow>
            <h1 className="text-3xl font-bold tracking-tight text-[#0E0E11] sm:text-4xl">
              Guest Checkout
            </h1>
          </div>

          <ol className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            {CHECKOUT_STEPS.map((step, idx) => (
              <li key={step.label} className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 ${
                    step.status === 'done'
                      ? 'bg-[#10B981]/12 text-[#059669]'
                      : step.status === 'active'
                        ? 'bg-[#0E0E11] text-white'
                        : 'border border-black/10 bg-[#F4F5F8] text-[#5A5F6A]'
                  }`}
                >
                  {step.status === 'done' && <Check className="h-3 w-3" />}
                  <span>{step.label}</span>
                </span>
                {idx < CHECKOUT_STEPS.length - 1 && (
                  <span className="text-black/25" aria-hidden="true">
                    →
                  </span>
                )}
              </li>
            ))}
          </ol>
        </div>

        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-black/8 bg-[#F4F5F8] p-4 text-xs text-[#424650]">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#1463FF]" />
          <p>
            <strong>Demo Mode Notice:</strong> Orders are stored locally in your browser and
            payments/emails are simulated. Do not enter real personal or card information.
          </p>
        </div>

        {!hasHydrated ? (
          <div className="mt-8 h-64 animate-pulse rounded-3xl bg-[#F4F5F8]" />
        ) : items.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-black/8 bg-[#F4F5F8] p-12 text-center">
            <h2 className="text-xl font-bold text-[#0E0E11]">Your cart is empty</h2>
            <p className="mt-1.5 text-sm text-[#5A5F6A]">
              Add a configured mattress before proceeding to checkout.
            </p>
            <Link
              href="/shop"
              className="mt-6 inline-flex rounded-full bg-[#0E0E11] px-6 py-3 text-sm font-semibold text-white"
            >
              Explore Mattresses
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-8 grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-6">
              <section className="rounded-3xl border border-black/8 bg-white p-6 space-y-4">
                <div className="border-b border-black/6 pb-3">
                  <h2 className="text-lg font-bold text-[#0E0E11]">1. Contact Details</h2>
                  <p className="text-xs text-[#5A5F6A]">
                    Used for order tracking verification and simulated email updates.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label htmlFor="fullName" className="block text-xs font-semibold text-[#0E0E11]">
                      Full Name *
                    </label>
                    <input
                      id="fullName"
                      type="text"
                      {...register('fullName')}
                      className="mt-1.5 w-full rounded-xl border border-black/12 bg-[#F4F5F8]/60 px-3.5 py-2.5 text-sm focus:bg-white"
                      placeholder="e.g. Karthik Rao"
                    />
                    {errors.fullName && (
                      <p className="mt-1 text-xs font-medium text-red-700">{errors.fullName.message}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="email" className="block text-xs font-semibold text-[#0E0E11]">
                      Email Address *
                    </label>
                    <input
                      id="email"
                      type="email"
                      {...register('email')}
                      className="mt-1.5 w-full rounded-xl border border-black/12 bg-[#F4F5F8]/60 px-3.5 py-2.5 text-sm focus:bg-white"
                      placeholder="karthik@example.com"
                    />
                    {errors.email && (
                      <p className="mt-1 text-xs font-medium text-red-700">{errors.email.message}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="phone" className="block text-xs font-semibold text-[#0E0E11]">
                      Phone Number *
                    </label>
                    <input
                      id="phone"
                      type="tel"
                      {...register('phone')}
                      className="mt-1.5 w-full rounded-xl border border-black/12 bg-[#F4F5F8]/60 px-3.5 py-2.5 text-sm focus:bg-white"
                      placeholder="9876543210"
                    />
                    {errors.phone && (
                      <p className="mt-1 text-xs font-medium text-red-700">{errors.phone.message}</p>
                    )}
                  </div>
                </div>
              </section>

              <section className="rounded-3xl border border-black/8 bg-white p-6 space-y-4">
                <div className="border-b border-black/6 pb-3">
                  <h2 className="text-lg font-bold text-[#0E0E11]">2. Delivery Address</h2>
                  <p className="text-xs text-[#5A5F6A]">
                    Where our workshop courier will deliver your mattress.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label htmlFor="line1" className="block text-xs font-semibold text-[#0E0E11]">
                      Address Line 1 *
                    </label>
                    <input
                      id="line1"
                      type="text"
                      {...register('line1')}
                      className="mt-1.5 w-full rounded-xl border border-black/12 bg-[#F4F5F8]/60 px-3.5 py-2.5 text-sm focus:bg-white"
                      placeholder="House / Flat No., Street"
                    />
                    {errors.line1 && (
                      <p className="mt-1 text-xs font-medium text-red-700">{errors.line1.message}</p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="line2" className="block text-xs font-semibold text-[#0E0E11]">
                      Address Line 2 (Optional)
                    </label>
                    <input
                      id="line2"
                      type="text"
                      {...register('line2')}
                      className="mt-1.5 w-full rounded-xl border border-black/12 bg-[#F4F5F8]/60 px-3.5 py-2.5 text-sm focus:bg-white"
                      placeholder="Apartment, Block, Locality"
                    />
                  </div>

                  <div>
                    <label htmlFor="city" className="block text-xs font-semibold text-[#0E0E11]">
                      City *
                    </label>
                    <input
                      id="city"
                      type="text"
                      {...register('city')}
                      className="mt-1.5 w-full rounded-xl border border-black/12 bg-[#F4F5F8]/60 px-3.5 py-2.5 text-sm focus:bg-white"
                    />
                    {errors.city && (
                      <p className="mt-1 text-xs font-medium text-red-700">{errors.city.message}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="state" className="block text-xs font-semibold text-[#0E0E11]">
                      State / Region *
                    </label>
                    <input
                      id="state"
                      type="text"
                      {...register('state')}
                      className="mt-1.5 w-full rounded-xl border border-black/12 bg-[#F4F5F8]/60 px-3.5 py-2.5 text-sm focus:bg-white"
                    />
                    {errors.state && (
                      <p className="mt-1 text-xs font-medium text-red-700">{errors.state.message}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="postalCode" className="block text-xs font-semibold text-[#0E0E11]">
                      Postal Code *
                    </label>
                    <input
                      id="postalCode"
                      type="text"
                      {...register('postalCode')}
                      className="mt-1.5 w-full rounded-xl border border-black/12 bg-[#F4F5F8]/60 px-3.5 py-2.5 text-sm focus:bg-white"
                    />
                    {errors.postalCode && (
                      <p className="mt-1 text-xs font-medium text-red-700">{errors.postalCode.message}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="country" className="block text-xs font-semibold text-[#0E0E11]">
                      Country *
                    </label>
                    <input
                      id="country"
                      type="text"
                      {...register('country')}
                      className="mt-1.5 w-full rounded-xl border border-black/12 bg-[#F4F5F8]/60 px-3.5 py-2.5 text-sm focus:bg-white"
                    />
                    {errors.country && (
                      <p className="mt-1 text-xs font-medium text-red-700">{errors.country.message}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="landmark" className="block text-xs font-semibold text-[#0E0E11]">
                      Landmark (Optional)
                    </label>
                    <input
                      id="landmark"
                      type="text"
                      {...register('landmark')}
                      className="mt-1.5 w-full rounded-xl border border-black/12 bg-[#F4F5F8]/60 px-3.5 py-2.5 text-sm focus:bg-white"
                    />
                  </div>

                  <div>
                    <label htmlFor="deliveryNotes" className="block text-xs font-semibold text-[#0E0E11]">
                      Delivery Notes (Optional)
                    </label>
                    <input
                      id="deliveryNotes"
                      type="text"
                      {...register('deliveryNotes')}
                      className="mt-1.5 w-full rounded-xl border border-black/12 bg-[#F4F5F8]/60 px-3.5 py-2.5 text-sm focus:bg-white"
                      placeholder="Gate code, floor, preferred timing"
                    />
                  </div>
                </div>
              </section>

              <section className="rounded-3xl border border-black/8 bg-white p-6 space-y-4">
                <div className="border-b border-black/6 pb-3">
                  <h2 className="text-lg font-bold text-[#0E0E11]">
                    3. Payment Method
                  </h2>
                  <p className="text-xs text-[#5A5F6A]">
                    Choose Dynamic UPI QR Payment (INR) or Cash on Delivery. No raw card details
                    are collected.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    disabled={!upiStatus.available}
                    onClick={() => setPaymentMethod('upi_qr')}
                    className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition-all disabled:cursor-not-allowed disabled:opacity-60 ${
                      effectiveMethod === 'upi_qr' && upiStatus.available
                        ? 'border-[#1463FF] bg-[#1463FF]/8 ring-1 ring-[#1463FF]'
                        : 'border-black/10 bg-white hover:bg-[#F4F5F8]'
                    }`}
                  >
                    <QrCode className="mt-0.5 h-5 w-5 shrink-0 text-[#1463FF]" />
                    <div>
                      <p className="text-sm font-bold text-[#0E0E11]">
                        UPI QR Payment
                      </p>
                      <p className="mt-0.5 text-xs text-[#5A5F6A]">
                        {upiStatus.available
                          ? 'Scan with Google Pay, PhonePe, Paytm, or any UPI app.'
                          : upiStatus.reason}
                      </p>
                    </div>
                  </button>

                  {settings.codEnabled && (
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('cod')}
                      className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition-all ${
                        effectiveMethod === 'cod'
                          ? 'border-[#1463FF] bg-[#1463FF]/8 ring-1 ring-[#1463FF]'
                          : 'border-black/10 bg-white hover:bg-[#F4F5F8]'
                      }`}
                    >
                      <Truck className="mt-0.5 h-5 w-5 shrink-0 text-[#1463FF]" />
                      <div>
                        <p className="text-sm font-bold text-[#0E0E11]">
                          Cash on Delivery (50% Advance)
                        </p>
                        <p className="mt-0.5 text-xs text-[#5A5F6A]">
                          Pay 50% now to place order, 50% after delivery.
                        </p>
                      </div>
                    </button>
                  )}
                </div>

                {effectiveMethod === 'cod' && settings.codEnabled && (
                  <div className="rounded-2xl border border-[#1463FF]/25 bg-[#F4F5F8] p-4 space-y-2.5 text-xs text-[#424650]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-bold text-[#0E0E11]">
                        50% Advance Required Now:{' '}
                        <span className="text-sm text-[#1463FF] tabular-nums">
                          {formatMinorCurrency(
                            Math.round(totals.grandTotalMinor / 2),
                            settings.currency,
                            settings.locale
                          )}
                        </span>
                      </p>
                      <p className="font-semibold text-[#0E0E11]">
                        50% Due After Delivery:{' '}
                        <span className="tabular-nums">
                          {formatMinorCurrency(
                            totals.grandTotalMinor - Math.round(totals.grandTotalMinor / 2),
                            settings.currency,
                            settings.locale
                          )}
                        </span>
                      </p>
                    </div>
                    <ol className="list-decimal pl-4 space-y-1 text-[#5A5F6A]">
                      <li>
                        <strong>50% Advance Payment:</strong> Pay 50% of the total bill on the
                        next screen to confirm your order.
                      </li>
                      <li>
                        <strong>Sent by Transport:</strong> Once the 50% advance is verified, your
                        mattress is crafted and dispatched via transport.
                      </li>
                      <li>
                        <strong>Remaining 50% After Delivery:</strong> Pay the remaining 50%
                        balance after delivery. Your final PDF bill unlocks once full payment is
                        completed.
                      </li>
                    </ol>
                  </div>
                )}

                {!upiStatus.available && (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                    <strong>UPI QR Unavailable:</strong> {upiStatus.reason}
                  </div>
                )}

                {effectiveMethod === 'upi_qr' && upiStatus.available && (
                  <div className="rounded-2xl border border-[#1463FF]/25 bg-[#F4F5F8] p-4 space-y-3 text-xs text-[#424650]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-[#0E0E11]">
                          Payable Amount:{' '}
                          <span className="text-sm text-[#1463FF] tabular-nums">
                            {formatMinorCurrency(
                              totals.grandTotalMinor,
                              settings.currency,
                              settings.locale
                            )}
                          </span>{' '}
                          ({formatRupeesForUpi(totals.grandTotalMinor)} INR)
                        </p>
                        <p className="mt-0.5 text-[#5A5F6A]">
                          Merchant: <strong>{settings.upiPayeeName}</strong> ({settings.upiId})
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyUpiId}
                        className="inline-flex items-center gap-1.5 rounded-full border border-black/12 bg-white px-3 py-1.5 text-[11px] font-semibold text-[#0E0E11] hover:bg-black/5"
                      >
                        {copiedUpi ? (
                          <>
                            <Check className="h-3 w-3 text-[#10B981]" />
                            <span>Copied UPI ID</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            <span>Copy UPI ID</span>
                          </>
                        )}
                      </button>
                    </div>
                    <ol className="list-decimal pl-4 space-y-1 text-[#5A5F6A]">
                      <li>
                        Click <strong>Place Order &amp; Generate UPI QR</strong> to save your order
                        and lock the exact bill total.
                      </li>
                      <li>
                        Scan the dynamic QR code on the next screen using Google Pay, PhonePe,
                        Paytm, or any UPI app (or tap Open UPI App).
                      </li>
                      <li>
                        Submit your UPI transaction reference (UTR). Payment stays{' '}
                        <strong>Pending Verification</strong> until confirmed by our admin team.
                      </li>
                    </ol>
                  </div>
                )}

                <div className="pt-2">
                  <label className="flex items-start gap-2.5 text-xs text-[#424650]">
                    <input
                      type="checkbox"
                      {...register('consentAccepted')}
                      className="mt-0.5 h-4 w-4 accent-[#1463FF]"
                    />
                    <span>
                      I understand this is a frontend demo and agree to the{' '}
                      <Link href="/privacy-policy" className="font-semibold text-[#1463FF] underline">
                        Privacy Policy
                      </Link>{' '}
                      and{' '}
                      <Link href="/returns-policy" className="font-semibold text-[#1463FF] underline">
                        Order Terms
                      </Link>
                      .
                    </span>
                  </label>
                  {errors.consentAccepted && (
                    <p className="mt-1 text-xs font-medium text-red-700">
                      {errors.consentAccepted.message}
                    </p>
                  )}
                </div>

                {checkoutError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-800"
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{checkoutError}</span>
                  </div>
                )}
              </section>
            </div>

            <aside className="lg:col-span-5">
              <div className="sticky top-24 rounded-3xl border border-black/8 bg-[#F4F5F8] p-6 space-y-5">
                <h2 className="text-xl font-bold text-[#0E0E11]">Order Summary</h2>

                <ul className="divide-y divide-black/8">
                  {items.map((item) => (
                    <li key={item.id} className="py-3.5 first:pt-0 last:pb-0">
                      <div className="flex justify-between gap-2 text-sm font-bold text-[#0E0E11]">
                        <span>
                          {item.productName} × {item.quantity}
                        </span>
                        <span className="tabular-nums">
                          {formatMinorCurrency(
                            item.unitPriceMinor * item.quantity,
                            settings.currency,
                            settings.locale
                          )}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#5A5F6A]">{item.snapshot.summaryText}</p>
                    </li>
                  ))}
                </ul>

                <div className="space-y-2 border-t border-black/10 pt-4 text-sm">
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
                  {totals.discountMinor > 0 && (
                    <div className="flex justify-between font-medium text-[#10B981]">
                      <span>Discount</span>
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
                    <span>Tax ({settings.taxRatePercent}%)</span>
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

                <button
                  type="submit"
                  disabled={
                    isSubmitting ||
                    isProcessing ||
                    (effectiveMethod === 'upi_qr' && !upiStatus.available) ||
                    (effectiveMethod === 'cod' && !settings.codEnabled)
                  }
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#0E0E11] px-5 py-4 text-sm font-bold text-white transition-colors hover:bg-[#1463FF] disabled:opacity-60"
                >
                  <Lock className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {isSubmitting || isProcessing
                      ? 'Creating Order...'
                      : effectiveMethod === 'cod'
                        ? 'Place Order & Pay 50% Advance'
                        : 'Place Order & Generate UPI QR'}
                  </span>
                </button>
              </div>
            </aside>
          </form>
        )}
      </main>

      <Footer />
    </div>
  );
}
