import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  getPaymentMethodLabel,
  getPaymentStatusLabel,
} from '@/features/orders/tracking-utils';
import type { Order, StoreSettings } from '@/types/domain';

export interface InvoiceItemRow {
  serial: number;
  productName: string;
  sku: string;
  sizeLabel: string;
  dimensionsText: string;
  materialLabel: string;
  stuffingLabel: string;
  firmnessLabel: string;
  thicknessLabel: string;
  quantity: number;
  unitPriceMinor: number;
  lineTotalMinor: number;
  unitPriceFormatted: string;
  lineTotalFormatted: string;
}

export interface InvoiceData {
  filename: string;
  invoiceNumber: string;
  orderNumber: string;
  orderDateFormatted: string;
  invoiceDateFormatted: string;
  business: {
    storeName: string;
    address: string;
    supportEmail: string;
    supportPhone: string;
  };
  customer: {
    fullName: string;
    email: string;
    phone: string;
    deliveryAddress: string;
  };
  payment: {
    methodLabel: string;
    statusLabel: string;
    customerUtr?: string;
    transactionRef: string;
  };
  items: InvoiceItemRow[];
  totals: {
    currency: string;
    subtotalMinor: number;
    discountMinor: number;
    shippingMinor: number;
    taxMinor: number;
    grandTotalMinor: number;
    subtotalFormatted: string;
    discountFormatted: string;
    shippingFormatted: string;
    taxFormatted: string;
    grandTotalFormatted: string;
  };
}

export function formatInvoiceCurrency(
  amountMinor: number,
  currency: string,
  locale = 'en-IN'
): string {
  const major = amountMinor / 100;
  try {
    const formattedNumber = new Intl.NumberFormat(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(major);
    return `${currency} ${formattedNumber}`;
  } catch {
    return `${currency} ${major.toFixed(2)}`;
  }
}

function formatInvoiceDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function getInvoiceFilename(orderNumber: string): string {
  const safeOrderNumber = orderNumber.replace(/[^a-zA-Z0-9-_]/g, '');
  return `MMS-Invoice-${safeOrderNumber || 'ORDER'}.pdf`;
}

export function getInvoicePaymentStatusDisplay(order: Order): string {
  if (order.payment.status === 'verification_pending') {
    return 'Payment Pending Verification';
  }
  return getPaymentStatusLabel(order.payment.status);
}

/**
 * Builds normalized invoice data directly from the saved Order snapshot and StoreSettings.
 * Never recalculates totals from current catalogue prices.
 */
export function buildInvoiceData(
  order: Order,
  settings: StoreSettings,
  generatedAt: Date = new Date()
): InvoiceData {
  const currency = order.currency || settings.currency || 'INR';
  const locale = settings.locale || 'en-IN';
  const invoiceNumber = order.invoiceNumber || `INV-${order.orderNumber}`;

  const addr = order.customer.address;
  const addressParts = [
    addr.line1,
    addr.line2,
    addr.landmark ? `Near ${addr.landmark}` : undefined,
    `${addr.city}, ${addr.state} ${addr.postalCode}`,
    addr.country,
  ].filter(Boolean);

  const items: InvoiceItemRow[] = order.items.map((item, idx) => {
    const cfg = item.configuration;
    const snap = item.snapshot;
    const dimensionsText = cfg.customDimensions
      ? `${cfg.customDimensions.lengthInches} x ${cfg.customDimensions.widthInches} in`
      : snap.dimensionsLabel;

    return {
      serial: idx + 1,
      productName: item.productName,
      sku: snap.sku || 'CUSTOM',
      sizeLabel: snap.sizeLabel,
      dimensionsText,
      materialLabel: snap.materialLabel,
      stuffingLabel: snap.stuffingLabel,
      firmnessLabel: snap.firmnessLabel || cfg.firmness || 'Standard',
      thicknessLabel:
        snap.thicknessLabel ||
        (cfg.thicknessInches ? `${cfg.thicknessInches}"` : 'Standard'),
      quantity: item.quantity,
      unitPriceMinor: item.unitPriceMinor,
      lineTotalMinor: item.lineTotalMinor,
      unitPriceFormatted: formatInvoiceCurrency(item.unitPriceMinor, currency, locale),
      lineTotalFormatted: formatInvoiceCurrency(item.lineTotalMinor, currency, locale),
    };
  });

  return {
    filename: getInvoiceFilename(order.orderNumber),
    invoiceNumber,
    orderNumber: order.orderNumber,
    orderDateFormatted: formatInvoiceDate(order.createdAt),
    invoiceDateFormatted: formatInvoiceDate(generatedAt.toISOString()),
    business: {
      storeName: settings.storeName,
      address: settings.factoryAddress,
      supportEmail: settings.supportEmail,
      supportPhone: settings.supportPhone,
    },
    customer: {
      fullName: order.customer.fullName,
      email: order.customer.email,
      phone: order.customer.phone,
      deliveryAddress: addressParts.join(', '),
    },
    payment: {
      methodLabel: getPaymentMethodLabel(order.payment.method),
      statusLabel: getInvoicePaymentStatusDisplay(order),
      customerUtr: order.payment.customerUtr,
      transactionRef: order.payment.transactionRef,
    },
    items,
    totals: {
      currency,
      subtotalMinor: order.subtotalMinor,
      discountMinor: order.discountMinor,
      shippingMinor: order.shippingMinor,
      taxMinor: order.taxMinor,
      grandTotalMinor: order.grandTotalMinor,
      subtotalFormatted: formatInvoiceCurrency(order.subtotalMinor, currency, locale),
      discountFormatted: formatInvoiceCurrency(order.discountMinor, currency, locale),
      shippingFormatted:
        order.shippingMinor === 0
          ? 'FREE'
          : formatInvoiceCurrency(order.shippingMinor, currency, locale),
      taxFormatted: formatInvoiceCurrency(order.taxMinor, currency, locale),
      grandTotalFormatted: formatInvoiceCurrency(order.grandTotalMinor, currency, locale),
    },
  };
}

export function createOrderInvoicePdf(
  order: Order,
  settings: StoreSettings,
  generatedAt: Date = new Date()
): { doc: jsPDF; data: InvoiceData } {
  const data = buildInvoiceData(order, settings, generatedAt);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const pageWidth = doc.internal.pageSize.getWidth();
  const leftMargin = 14;
  const rightMargin = 14;
  const contentWidth = pageWidth - leftMargin - rightMargin;

  // Header band
  doc.setFillColor(14, 14, 17);
  doc.rect(0, 0, pageWidth, 28, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(data.business.storeName, leftMargin, 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(data.business.address, leftMargin, 18, { maxWidth: 115 });
  doc.text(
    `${data.business.supportEmail} | ${data.business.supportPhone}`,
    leftMargin,
    24
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('BILL / ORDER INVOICE', pageWidth - rightMargin, 12, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Invoice: ${data.invoiceNumber}`, pageWidth - rightMargin, 18, {
    align: 'right',
  });
  doc.text(`Order: ${data.orderNumber}`, pageWidth - rightMargin, 24, {
    align: 'right',
  });

  // Customer & Invoice metadata columns
  let cursorY = 37;
  doc.setTextColor(14, 14, 17);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('BILL TO / DELIVERY DETAILS', leftMargin, cursorY);
  doc.text('INVOICE & PAYMENT DETAILS', leftMargin + contentWidth * 0.52, cursorY);

  cursorY += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);

  const customerLines = [
    data.customer.fullName,
    data.customer.email,
    data.customer.phone,
    ...doc.splitTextToSize(data.customer.deliveryAddress, contentWidth * 0.48),
  ];

  const metaLines = [
    `Order Date: ${data.orderDateFormatted}`,
    `Invoice Date: ${data.invoiceDateFormatted}`,
    `Payment Method: ${data.payment.methodLabel}`,
    `Payment Status: ${data.payment.statusLabel}`,
    `Payment Ref: ${data.payment.transactionRef}`,
    ...(data.payment.customerUtr ? [`UPI UTR: ${data.payment.customerUtr}`] : []),
  ];

  doc.text(customerLines, leftMargin, cursorY);
  doc.text(metaLines, leftMargin + contentWidth * 0.52, cursorY);

  const blockHeight = Math.max(customerLines.length, metaLines.length) * 4.5 + 8;
  cursorY += blockHeight;

  // Items table
  autoTable(doc, {
    startY: cursorY,
    margin: { left: leftMargin, right: rightMargin },
    theme: 'grid',
    headStyles: {
      fillColor: [20, 99, 255],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
    },
    bodyStyles: {
      fontSize: 8,
      textColor: [14, 14, 17],
      cellPadding: 2.5,
    },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 38 },
      2: { cellWidth: 58 },
      3: { cellWidth: 12, halign: 'center' },
      4: { cellWidth: 33, halign: 'right' },
      5: { cellWidth: 33, halign: 'right' },
    },
    head: [['#', 'Mattress & SKU', 'Configuration', 'Qty', 'Unit Price', 'Line Total']],
    body: data.items.map((item) => [
      String(item.serial),
      `${item.productName}\nSKU: ${item.sku}`,
      [
        `Size: ${item.sizeLabel} (${item.dimensionsText})`,
        `Material: ${item.materialLabel}`,
        `Stuffing: ${item.stuffingLabel}`,
        `Firmness: ${item.firmnessLabel} | Thickness: ${item.thicknessLabel}`,
      ].join('\n'),
      String(item.quantity),
      item.unitPriceFormatted,
      item.lineTotalFormatted,
    ]),
  });

  const finalY =
    (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ??
    cursorY + 30;

  let summaryY = finalY + 8;
  if (summaryY > 250) {
    doc.addPage();
    summaryY = 20;
  }

  const labelX = pageWidth - rightMargin - 68;
  const valueX = pageWidth - rightMargin;

  const summaryRows: Array<[string, string, boolean?]> = [
    ['Subtotal', data.totals.subtotalFormatted],
    ...(data.totals.discountMinor > 0
      ? [['Discount', `- ${data.totals.discountFormatted}`] as [string, string]]
      : []),
    ['Shipping', data.totals.shippingFormatted],
    ['Tax', data.totals.taxFormatted],
    ['Grand Total', data.totals.grandTotalFormatted, true],
  ];

  doc.setFontSize(9);
  for (const [label, value, isBold] of summaryRows) {
    if (isBold) {
      doc.setDrawColor(200, 204, 212);
      doc.line(labelX, summaryY - 3.5, valueX, summaryY - 3.5);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
    } else {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
    }
    doc.text(label, labelX, summaryY);
    doc.text(value, valueX, summaryY, { align: 'right' });
    summaryY += isBold ? 7 : 5.5;
  }

  // Footer note
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(107, 114, 128);
  doc.text(
    'Generated from saved order record. Thank you for choosing factory-direct comfort.',
    leftMargin,
    285
  );

  return { doc, data };
}

export function downloadOrderInvoicePdf(
  order: Order,
  settings: StoreSettings
): InvoiceData {
  const { doc, data } = createOrderInvoicePdf(order, settings);
  doc.save(data.filename);
  return data;
}
