import { describe, expect, it } from 'vitest';
import { SEED_ORDERS, SEED_SETTINGS } from '@/data/seed';
import type { Order } from '@/types/domain';
import {
  buildInvoiceData,
  createOrderInvoicePdf,
  getInvoiceFilename,
} from '../invoice-generator';

const baseUpiOrder: Order = {
  ...SEED_ORDERS[0],
  id: 'ord_upi_test',
  orderNumber: 'MMS-2026-2001',
  invoiceNumber: 'INV-MMS-2026-2001',
  status: 'order_placed',
  payment: {
    id: 'pay_upi_test',
    method: 'upi_qr',
    status: 'verification_pending',
    amountMinor: SEED_ORDERS[0].grandTotalMinor,
    currency: 'INR',
    provider: 'UPI QR (Manual Verification)',
    transactionRef: 'UPI-REF-2001',
    customerUtr: '432198765432',
    isSimulated: true,
    createdAt: '2026-12-20T10:00:00.000Z',
    updatedAt: '2026-12-20T10:00:00.000Z',
  },
};

describe('invoice-generator', () => {
  it('generates PDF and invoice data for COD orders', () => {
    const codOrder: Order = {
      ...SEED_ORDERS[0],
      id: 'ord_cod_test',
      orderNumber: 'MMS-2026-2002',
      invoiceNumber: 'INV-MMS-2026-2002',
      payment: {
        ...SEED_ORDERS[0].payment,
        id: 'pay_cod_test',
        method: 'cod',
        status: 'cod_pending',
        provider: 'Cash on Delivery',
        transactionRef: 'COD-REF-2002',
      },
    };
    const { doc, data } = createOrderInvoicePdf(codOrder, SEED_SETTINGS);

    expect(data.filename).toBe(getInvoiceFilename(codOrder.orderNumber));
    expect(data.invoiceNumber).toBe(`INV-${codOrder.orderNumber}`);
    expect(data.customer.fullName).toBe(codOrder.customer.fullName);
    expect(data.customer.email).toBe(codOrder.customer.email);
    expect(data.customer.phone).toBe(codOrder.customer.phone);
    expect(data.items[0].productName).toBe(codOrder.items[0].productName);
    expect(data.items[0].materialLabel).toBe(codOrder.items[0].snapshot.materialLabel);
    expect(data.totals.grandTotalMinor).toBe(codOrder.grandTotalMinor);
    expect(data.payment.statusLabel).toBe('COD Pending');
    expect(doc.getNumberOfPages()).toBeGreaterThanOrEqual(1);
  });

  it('generates PDF and displays Payment Pending Verification for unverified UPI orders', () => {
    const { doc, data } = createOrderInvoicePdf(baseUpiOrder, SEED_SETTINGS);

    expect(data.filename).toBe('MMS-Invoice-MMS-2026-2001.pdf');
    expect(data.invoiceNumber).toBe('INV-MMS-2026-2001');
    expect(data.payment.statusLabel).toBe('Payment Pending Verification');
    expect(data.payment.customerUtr).toBe('432198765432');
    expect(doc.getNumberOfPages()).toBeGreaterThanOrEqual(1);
  });

  it('reflects Paid status and exact saved bill totals after admin verification', () => {
    const paidUpiOrder: Order = {
      ...baseUpiOrder,
      subtotalMinor: 200000,
      discountMinor: 20000,
      shippingMinor: 50000,
      taxMinor: 32400,
      grandTotalMinor: 262400,
      payment: {
        ...baseUpiOrder.payment,
        status: 'paid',
        verifiedAt: '2026-12-20T11:00:00.000Z',
      },
    };

    const data = buildInvoiceData(paidUpiOrder, SEED_SETTINGS);
    expect(data.payment.statusLabel).toBe('Paid');
    expect(data.totals.subtotalMinor).toBe(200000);
    expect(data.totals.discountMinor).toBe(20000);
    expect(data.totals.shippingMinor).toBe(50000);
    expect(data.totals.taxMinor).toBe(32400);
    expect(data.totals.grandTotalMinor).toBe(262400);
  });
});
