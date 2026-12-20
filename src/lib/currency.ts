/**
 * Formats an integer minor currency amount (e.g., paise for INR, cents for USD)
 * into a localized currency string without floating-point arithmetic errors.
 */
export function formatMinorCurrency(
  amountMinor: number,
  currency: string = 'INR',
  locale: string = 'en-IN'
): string {
  const safeMinor = Number.isFinite(amountMinor) ? Math.round(amountMinor) : 0;
  const major = safeMinor / 100;

  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: safeMinor % 100 === 0 ? 0 : 2,
      minimumFractionDigits: safeMinor % 100 === 0 ? 0 : 2,
    }).format(major);
  } catch {
    return `${currency} ${major.toFixed(2)}`;
  }
}

/**
 * Converts major units (e.g. Rupees) entered in an admin form to integer minor units (Paise).
 */
export function majorToMinor(majorAmount: number): number {
  if (!Number.isFinite(majorAmount)) return 0;
  return Math.round(majorAmount * 100);
}

/**
 * Converts integer minor units (Paise) to major units (Rupees) for form inputs.
 */
export function minorToMajor(minorAmount: number): number {
  if (!Number.isFinite(minorAmount)) return 0;
  return Math.round(minorAmount) / 100;
}
