import { beforeEach, describe, expect, it } from 'vitest';
import { SEED_ORDERS } from '@/data/seed';
import { mockOrderRepository, mockPaymentService } from '@/services/mock/repositories';
import { resetAllDemoData } from '@/services';
import type { OrderItem } from '@/types/domain';

function installMemoryLocalStorage() {
  const store = new Map<string, string>();
  const storageMock = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    get length() {
      return store.size;
    },
  };

  Object.defineProperty(globalThis, 'window', {
    value: {
      localStorage: storageMock,
      dispatchEvent: () => true,
      CustomEvent: class CustomEvent {
        type: string;
        constructor(type: string) {
          this.type = type;
        }
      },
    },
    configurable: true,
    writable: true,
  });
}

const sampleOrderItem: OrderItem = {
  id: 'oi_test_1',
  productId: 'prod_1',
  productSlug: 'atelier-grand-hybrid',
  productName: 'Atelier Grand Hybrid',
  quantity: 1,
  unitPriceMinor: 2619900,
  lineTotalMinor: 2619900,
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
};

describe('order repository & lifecycle tracking', () => {
  beforeEach(() => {
    installMemoryLocalStorage();
    resetAllDemoData();
  });

  it('loads seed orders reliably on initialization', async () => {
    const orders = await mockOrderRepository.list();
    expect(orders.length).toBeGreaterThanOrEqual(SEED_ORDERS.length);
    expect(orders.some((o) => o.orderNumber === 'MMS-2026-1001')).toBe(true);
    expect(orders.some((o) => o.orderNumber === 'MMS-2026-1002')).toBe(true);
  });

  it('saves new checkout orders and preserves tracking lookup by case-insensitive order number, email, and +91 phone', async () => {
    const created = await mockOrderRepository.create({
      customer: {
        fullName: 'Aarav Mehta',
        email: 'aarav.mehta@example.com',
        phone: '9876543210',
        address: {
          line1: '42 Residency Road',
          city: 'Bengaluru',
          state: 'Karnataka',
          postalCode: '560025',
          country: 'India',
        },
        consentAccepted: true,
      },
      items: [sampleOrderItem],
      subtotalMinor: 2619900,
      shippingMinor: 0,
      taxMinor: 471582,
      discountMinor: 0,
      grandTotalMinor: 3091482,
      currency: 'INR',
      payment: {
        id: 'pay_test_1',
        method: 'upi_qr',
        status: 'pending',
        amountMinor: 3091482,
        currency: 'INR',
        provider: 'UPI QR (Manual Verification)',
        transactionRef: 'UPI-REF-1',
        isSimulated: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      initialStatus: 'order_placed',
      estimatedDeliveryDate: new Date(Date.now() + 7 * 86400000).toISOString(),
    });

    const byEmail = await mockOrderRepository.findForTracking(
      created.orderNumber.toLowerCase(),
      '  AARAV.MEHTA@EXAMPLE.COM '
    );
    expect(byEmail?.id).toBe(created.id);

    const byPhone = await mockOrderRepository.findForTracking(
      created.orderNumber,
      '+91 98765-43210'
    );
    expect(byPhone?.id).toBe(created.id);

    const rejected = await mockOrderRepository.findForTracking(
      created.orderNumber,
      'wrong@example.com'
    );
    expect(rejected).toBeNull();
  });

  it('enforces UPI payment verification before confirming manufacturing, appends tracking events, and preserves history', async () => {
    const order = await mockOrderRepository.create({
      customer: {
        fullName: 'Neha Rao',
        email: 'neha@example.com',
        phone: '9123456789',
        address: {
          line1: '18 MG Road',
          city: 'Pune',
          state: 'Maharashtra',
          postalCode: '411001',
          country: 'India',
        },
        consentAccepted: true,
      },
      items: [sampleOrderItem],
      subtotalMinor: 2619900,
      shippingMinor: 0,
      taxMinor: 471582,
      discountMinor: 0,
      grandTotalMinor: 3091482,
      currency: 'INR',
      payment: {
        id: 'pay_test_2',
        method: 'upi_qr',
        status: 'pending',
        amountMinor: 3091482,
        currency: 'INR',
        provider: 'UPI QR (Manual Verification)',
        transactionRef: 'UPI-REF-2',
        isSimulated: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      initialStatus: 'order_placed',
      estimatedDeliveryDate: new Date(Date.now() + 7 * 86400000).toISOString(),
    });

    // Cannot confirm manufacturing before UPI payment is verified
    await expect(
      mockOrderRepository.updateStatus({
        orderId: order.id,
        status: 'order_confirmed',
      })
    ).rejects.toThrow();

    // Submit UTR -> verification_pending (not paid)
    const withUtr = await mockOrderRepository.submitCustomerUtr({
      orderId: order.id,
      utr: '432198765432',
    });
    expect(withUtr?.payment.status).toBe('verification_pending');
    expect(withUtr?.payment.customerUtr).toBe('432198765432');

    // Admin verifies UPI payment -> paid
    const verified = await mockOrderRepository.verifyUpiPayment({
      orderId: order.id,
      approved: true,
      note: 'Matched on bank statement',
    });
    expect(verified?.payment.status).toBe('paid');

    // Cannot jump straight from order_placed to ready_to_ship
    await expect(
      mockOrderRepository.updateStatus({
        orderId: order.id,
        status: 'ready_to_ship',
      })
    ).rejects.toThrow();

    // Valid transition to order_confirmed preserves old events (placed + UTR + verified + confirmed)
    const confirmed = await mockOrderRepository.updateStatus({
      orderId: order.id,
      status: 'order_confirmed',
      note: 'Materials allocated',
    });
    expect(confirmed?.status).toBe('order_confirmed');
    expect(confirmed?.trackingEvents.length).toBe(4);
    expect(confirmed?.trackingEvents[0].status).toBe('order_placed');
    expect(confirmed?.trackingEvents[3].status).toBe('order_confirmed');

    // Delayed exception requires note and supports resuming previous stage
    await expect(
      mockOrderRepository.updateStatus({
        orderId: order.id,
        status: 'delayed_exception',
        note: '',
      })
    ).rejects.toThrow();

    const delayed = await mockOrderRepository.updateStatus({
      orderId: order.id,
      status: 'delayed_exception',
      note: 'Latex layer batch delayed by 1 day',
    });
    expect(delayed?.status).toBe('delayed_exception');
    expect(delayed?.previousActiveStatus).toBe('order_confirmed');

    const resumed = await mockOrderRepository.updateStatus({
      orderId: order.id,
      status: 'order_confirmed',
      note: 'Batch arrived, resuming',
    });
    expect(resumed?.status).toBe('order_confirmed');
  });

  it('treats cancelled as terminal and keeps paid status until refund is confirmed', async () => {
    const order = await mockOrderRepository.create({
      customer: {
        fullName: 'Vikram Singh',
        email: 'vikram@example.com',
        phone: '9811112233',
        address: {
          line1: '10 Park Street',
          city: 'Kolkata',
          state: 'West Bengal',
          postalCode: '700016',
          country: 'India',
        },
        consentAccepted: true,
      },
      items: [sampleOrderItem],
      subtotalMinor: 2619900,
      shippingMinor: 0,
      taxMinor: 471582,
      discountMinor: 0,
      grandTotalMinor: 3091482,
      currency: 'INR',
      payment: {
        id: 'pay_test_cancel',
        method: 'upi_qr',
        status: 'paid',
        amountMinor: 3091482,
        currency: 'INR',
        provider: 'UPI QR (Manual Verification)',
        transactionRef: 'UPI-REF-CANCEL',
        customerUtr: '998877665544',
        isSimulated: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      initialStatus: 'order_confirmed',
      estimatedDeliveryDate: new Date(Date.now() + 7 * 86400000).toISOString(),
    });

    const cancelled = await mockOrderRepository.updateStatus({
      orderId: order.id,
      status: 'cancelled',
      note: 'Customer requested cancellation',
    });
    expect(cancelled?.status).toBe('cancelled');
    expect(cancelled?.payment.status).toBe('paid');

    await expect(
      mockOrderRepository.updateStatus({
        orderId: order.id,
        status: 'in_production',
      })
    ).rejects.toThrow();

    const refunded = await mockOrderRepository.confirmRefund({
      orderId: order.id,
      note: 'Refunded to bank',
    });
    expect(refunded?.payment.status).toBe('refunded');
  });

  it('enforces 50% COD advance before transport and marks paid only after remaining 50% is collected', async () => {
    const payment = await mockPaymentService.processDemoPayment({
      method: 'cod',
      amountMinor: 300001, // odd paise to verify exact split sum
      currency: 'INR',
    });

    expect(payment.advanceAmountMinor).toBe(150001);
    expect(payment.remainingAmountMinor).toBe(150000);
    expect(payment.advancePaid).toBe(false);
    expect(payment.status).toBe('cod_pending');

    const order = await mockOrderRepository.create({
      customer: {
        fullName: 'Suresh Iyer',
        email: 'suresh@example.com',
        phone: '9822223344',
        address: {
          line1: '12 Anna Salai',
          city: 'Chennai',
          state: 'Tamil Nadu',
          postalCode: '600002',
          country: 'India',
        },
        consentAccepted: true,
      },
      items: [sampleOrderItem],
      subtotalMinor: 300001,
      shippingMinor: 0,
      taxMinor: 0,
      discountMinor: 0,
      grandTotalMinor: 300001,
      currency: 'INR',
      payment,
      initialStatus: 'order_placed',
      estimatedDeliveryDate: new Date(Date.now() + 7 * 86400000).toISOString(),
    });

    // Cannot confirm for transport before 50% advance is verified
    await expect(
      mockOrderRepository.updateStatus({
        orderId: order.id,
        status: 'order_confirmed',
      })
    ).rejects.toThrow();

    // Customer submits 50% advance UTR -> verification_pending
    const withUtr = await mockOrderRepository.submitCustomerUtr({
      orderId: order.id,
      utr: 'CODADV123456',
    });
    expect(withUtr?.payment.status).toBe('verification_pending');

    // Admin verifies 50% advance -> advancePaid true, status stays cod_pending until remaining 50% is collected
    const advanceVerified = await mockOrderRepository.verifyCodAdvance({
      orderId: order.id,
      approved: true,
      note: '50% advance received',
    });
    expect(advanceVerified?.payment.advancePaid).toBe(true);
    expect(advanceVerified?.payment.status).toBe('cod_pending');

    // Now order can be confirmed and sent by transport
    const confirmed = await mockOrderRepository.updateStatus({
      orderId: order.id,
      status: 'order_confirmed',
      note: 'Cleared for manufacturing and transport',
    });
    expect(confirmed?.status).toBe('order_confirmed');

    // Remaining 50% collected after delivery -> marks paid
    const finalPaid = await mockOrderRepository.confirmCodCollected({
      orderId: order.id,
      note: 'Remaining 50% collected on delivery',
    });
    expect(finalPaid?.payment.status).toBe('paid');
  });
});
