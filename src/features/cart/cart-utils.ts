import type {
  CartItem,
  CartTotals,
  MattressConfiguration,
  StoreSettings,
} from '@/types/domain';

/**
 * Compares two mattress configurations deeply to determine if cart items
 * should be merged or kept separate.
 */
export function areConfigurationsEqual(
  a: MattressConfiguration,
  b: MattressConfiguration
): boolean {
  if (a.size !== b.size) return false;
  if (a.material !== b.material) return false;
  if (a.stuffing !== b.stuffing) return false;
  if (a.firmness !== b.firmness) return false;
  if (a.thicknessInches !== b.thicknessInches) return false;

  if (a.size === 'custom' || b.size === 'custom') {
    const aw = a.customDimensions?.widthInches ?? 0;
    const al = a.customDimensions?.lengthInches ?? 0;
    const bw = b.customDimensions?.widthInches ?? 0;
    const bl = b.customDimensions?.lengthInches ?? 0;
    if (aw !== bw || al !== bl) return false;
  }

  return true;
}

/**
 * Merges a new CartItem into an existing list ONLY when both productId
 * and complete configuration match.
 */
export function mergeOrAddCartItem(items: CartItem[], incoming: CartItem): CartItem[] {
  const existingIndex = items.findIndex(
    (item) =>
      item.productId === incoming.productId &&
      areConfigurationsEqual(item.configuration, incoming.configuration)
  );

  if (existingIndex === -1) {
    return [...items, incoming];
  }

  return items.map((item, idx) =>
    idx === existingIndex
      ? {
          ...item,
          quantity: item.quantity + incoming.quantity,
          unitPriceMinor: incoming.unitPriceMinor,
          snapshot: incoming.snapshot,
        }
      : item
  );
}

/**
 * Calculates cart totals in integer minor units (e.g. paise).
 */
export function calculateCartTotals(
  items: CartItem[],
  settings: Pick<
    StoreSettings,
    'shippingFlatMinor' | 'freeShippingThresholdMinor' | 'taxRatePercent'
  >,
  discountMinor: number = 0
): CartTotals {
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotalMinor = items.reduce(
    (sum, item) => sum + Math.round(item.unitPriceMinor) * item.quantity,
    0
  );

  if (subtotalMinor <= 0) {
    return {
      subtotalMinor: 0,
      shippingMinor: 0,
      taxMinor: 0,
      discountMinor: 0,
      grandTotalMinor: 0,
      itemCount: 0,
    };
  }

  const safeDiscount = Math.min(subtotalMinor, Math.max(0, Math.round(discountMinor)));
  const discountedSubtotal = subtotalMinor - safeDiscount;

  const shippingMinor =
    discountedSubtotal >= settings.freeShippingThresholdMinor
      ? 0
      : Math.max(0, Math.round(settings.shippingFlatMinor));

  const taxMinor = Math.round((discountedSubtotal * settings.taxRatePercent) / 100);
  const grandTotalMinor = discountedSubtotal + shippingMinor + taxMinor;

  return {
    subtotalMinor,
    shippingMinor,
    taxMinor,
    discountMinor: safeDiscount,
    grandTotalMinor,
    itemCount,
  };
}
