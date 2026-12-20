import { describe, expect, it } from 'vitest';
import { SEED_SETTINGS } from '@/data/seed';
import { calculateCartTotals } from '@/features/cart/cart-utils';
import { mockPaymentService } from '@/services/mock/repositories';
import type { CartItem, StoreSettings } from '@/types/domain';
import {
  buildUpiPaymentUri,
  formatRupeesForUpi,
  isUpiAvailable,
  isValidUpiId,
} from '../upi';

const sampleCartItems: CartItem[] = [
  {
    id: 'ci_1',
    productId: 'prod_1',
    productSlug: 'atelier-grand-hybrid',
    productName: 'Atelier Grand Hybrid',
    quantity: 2,
    unitPriceMinor: 100000, // ₹1,000.00 each -> subtotal ₹2,000.00
    configuration: {
      size: 'queen',
      material: 'hybrid',
      stuffing: 'latex-comfort',
      firmness: 'medium-firm',
      thicknessInches: 8,
    },
    snapshot: {
      sizeLabel: 'Queen (78" × 60")',
      dimensionsLabel: '78" × 60"',
      materialLabel: 'Hybrid',
      stuffingLabel: 'Latex Comfort Layer',
      firmnessLabel: 'Medium-Firm',
      thicknessLabel: '8"',
      sku: 'AGH-QN-8',
      summaryText: 'Queen • Hybrid • Latex Comfort Layer • Medium-Firm • 8"',
    },
  },
];

describe('UPI QR payment utilities', () => {
  it('encodes configured merchant VPA and payee name into the UPI URI', () => {
    const uri = buildUpiPaymentUri({
      upiId: 'workshop@okaxis',
      payeeName: 'Mattress Maker Store',
      amountMinor: 254900,
      orderNumber: 'MMS-2026-1005',
      transactionRef: 'PAY-1005',
    });

    expect(uri.startsWith('upi://pay?')).toBe(true);
    const params = new URLSearchParams(uri.split('?')[1]);
    expect(params.get('pa')).toBe('workshop@okaxis');
    expect(params.get('pn')).toBe('Mattress Maker Store');
    expect(params.get('cu')).toBe('INR');
    expect(params.get('tr')).toBe('PAY-1005');
  });

  it('uses exact final grand total including discount, shipping, and tax converted from paise to rupees', () => {
    const settings: StoreSettings = {
      ...SEED_SETTINGS,
      currency: 'INR',
      shippingFlatMinor: 50000, // ₹500.00
      freeShippingThresholdMinor: 500000, // ₹5,000.00
      taxRatePercent: 18,
      upiEnabled: true,
      upiId: 'workshop@okaxis',
      upiPayeeName: 'Mattress Maker Store',
    };

    const discountMinor = 20000; // ₹200.00
    const totals = calculateCartTotals(sampleCartItems, settings, discountMinor);

    // Subtotal: 200000, Discount: 20000 -> Taxable: 180000
    // Tax (18%): 32400, Shipping: 50000 -> Grand Total: 262400 paise (₹2624.00)
    expect(totals.subtotalMinor).toBe(200000);
    expect(totals.discountMinor).toBe(20000);
    expect(totals.shippingMinor).toBe(50000);
    expect(totals.taxMinor).toBe(32400);
    expect(totals.grandTotalMinor).toBe(262400);
    expect(formatRupeesForUpi(totals.grandTotalMinor)).toBe('2624.00');

    const uri = buildUpiPaymentUri({
      upiId: settings.upiId,
      payeeName: settings.upiPayeeName,
      amountMinor: totals.grandTotalMinor,
      orderNumber: 'MMS-2026-1006',
      transactionRef: 'PAY-1006',
    });

    const params = new URLSearchParams(uri.split('?')[1]);
    expect(params.get('am')).toBe('2624.00');
  });

  it('prevents UPI checkout when UPI configuration is missing or invalid', () => {
    expect(isValidUpiId('')).toBe(false);
    expect(isValidUpiId('invalid-vpa')).toBe(false);
    expect(isValidUpiId('merchant@okicici')).toBe(true);

    expect(
      isUpiAvailable({
        currency: 'INR',
        upiEnabled: false,
        upiId: 'merchant@okicici',
        upiPayeeName: 'Store',
      }).available
    ).toBe(false);

    expect(
      isUpiAvailable({
        currency: 'INR',
        upiEnabled: true,
        upiId: 'bad-vpa',
        upiPayeeName: 'Store',
      }).available
    ).toBe(false);

    expect(
      isUpiAvailable({
        currency: 'INR',
        upiEnabled: true,
        upiId: 'merchant@okicici',
        upiPayeeName: '',
      }).available
    ).toBe(false);
  });

  it('prevents UPI checkout for non-INR currencies', () => {
    const res = isUpiAvailable({
      currency: 'USD',
      upiEnabled: true,
      upiId: 'merchant@okicici',
      upiPayeeName: 'Mattress Maker Store',
    });
    expect(res.available).toBe(false);
    expect(res.reason).toContain('INR');
  });

  it('never automatically marks a UPI order as paid during checkout initialization', async () => {
    const payment = await mockPaymentService.processDemoPayment({
      method: 'upi_qr',
      amountMinor: 262400,
      currency: 'INR',
    });

    expect(payment.method).toBe('upi_qr');
    expect(payment.status).toBe('pending');
  });
});
