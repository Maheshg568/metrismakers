import type { StoreSettings } from '@/types/domain';

const UPI_VPA_REGEX = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/;

/**
 * Validates a merchant or customer UPI ID (Virtual Payment Address).
 */
export function isValidUpiId(vpa: string): boolean {
  const trimmed = vpa.trim();
  if (!trimmed || /\s/.test(trimmed)) return false;
  return UPI_VPA_REGEX.test(trimmed);
}

/**
 * Checks whether UPI QR checkout is properly configured and allowed for the current store settings.
 * UPI is only supported for INR transactions.
 */
export function isUpiAvailable(
  settings: Pick<StoreSettings, 'currency' | 'upiEnabled' | 'upiId' | 'upiPayeeName'>
): { available: boolean; reason?: string } {
  if (settings.currency.toUpperCase() !== 'INR') {
    return {
      available: false,
      reason: 'UPI QR payment is only available when store currency is set to INR.',
    };
  }
  if (!settings.upiEnabled) {
    return {
      available: false,
      reason: 'UPI QR payment is currently disabled in Store Settings.',
    };
  }
  if (!isValidUpiId(settings.upiId)) {
    return {
      available: false,
      reason: 'Merchant UPI ID is missing or invalid. Configure a valid VPA in Admin Settings.',
    };
  }
  if (!settings.upiPayeeName.trim()) {
    return {
      available: false,
      reason: 'Merchant payee name is required in Admin Settings.',
    };
  }
  return { available: true };
}

/**
 * Converts integer minor units (paise) to a decimal rupee string (e.g. 1549900 -> "15499.00").
 * Never uses localized formatting or commas.
 */
export function formatRupeesForUpi(amountMinor: number): string {
  const safeMinor = Number.isFinite(amountMinor) ? Math.max(0, Math.round(amountMinor)) : 0;
  return (safeMinor / 100).toFixed(2);
}

/**
 * Builds a standard UPI payment deep-link URI with proper URL encoding.
 * upi://pay?pa=MERCHANT_VPA&pn=MERCHANT_NAME&am=EXACT_AMOUNT&cu=INR&tn=ORDER_DESCRIPTION&tr=UNIQUE_REFERENCE
 */
export function buildUpiPaymentUri(input: {
  upiId: string;
  payeeName: string;
  amountMinor: number;
  orderNumber: string;
  transactionRef: string;
  description?: string;
}): string {
  if (!isValidUpiId(input.upiId)) {
    throw new Error('Cannot generate UPI URI without a valid merchant UPI ID.');
  }

  const amount = formatRupeesForUpi(input.amountMinor);
  const note =
    input.description?.trim() || `Mattress Maker Store Order ${input.orderNumber}`;

  const params = new URLSearchParams({
    pa: input.upiId.trim(),
    pn: input.payeeName.trim(),
    am: amount,
    cu: 'INR',
    tn: note,
    tr: input.transactionRef.trim(),
  });

  return `upi://pay?${params.toString()}`;
}
