import { describe, expect, it } from 'vitest';
import { SEED_SETTINGS } from '@/data/seed';
import type { CartItem } from '@/types/domain';
import {
  areConfigurationsEqual,
  calculateCartTotals,
  mergeOrAddCartItem,
} from '../cart-utils';

const baseItem: CartItem = {
  id: 'ci_1',
  productId: 'prod_1',
  productSlug: 'kaveri',
  productName: 'Kaveri Mattress',
  configuration: {
    size: 'queen',
    material: 'coir',
    stuffing: 'cotton-felt',
    firmness: 'firm',
    thicknessInches: 6,
  },
  snapshot: {
    sizeLabel: 'Queen',
    dimensionsLabel: '60" × 78"',
    materialLabel: 'Rubberized Coir',
    stuffingLabel: 'Cotton / Felt Layering',
    firmnessLabel: 'Firm',
    thicknessLabel: '6 Inches',
    sku: 'SKU-1',
    summaryText: 'Queen • Coir',
  },
  unitPriceMinor: 1500000,
  quantity: 1,
};

describe('cart-utils', () => {
  it('merges items when productId and full configuration match', () => {
    const duplicate = { ...baseItem, id: 'ci_2', quantity: 2 };
    const result = mergeOrAddCartItem([baseItem], duplicate);
    expect(result).toHaveLength(1);
    expect(result[0].quantity).toBe(3);
  });

  it('keeps items separate when any configuration field differs', () => {
    const differentThickness: CartItem = {
      ...baseItem,
      id: 'ci_2',
      configuration: { ...baseItem.configuration, thicknessInches: 8 },
    };
    const result = mergeOrAddCartItem([baseItem], differentThickness);
    expect(result).toHaveLength(2);
  });

  it('compares custom dimensions accurately', () => {
    expect(
      areConfigurationsEqual(
        {
          size: 'custom',
          customDimensions: { widthInches: 60, lengthInches: 75 },
          material: 'coir',
          stuffing: 'cotton-felt',
        },
        {
          size: 'custom',
          customDimensions: { widthInches: 62, lengthInches: 75 },
          material: 'coir',
          stuffing: 'cotton-felt',
        }
      )
    ).toBe(false);
  });

  it('calculates subtotal, free shipping threshold, tax, and grand total in minor units', () => {
    const totalsBelowThreshold = calculateCartTotals(
      [{ ...baseItem, unitPriceMinor: 1000000, quantity: 1 }],
      SEED_SETTINGS
    );
    expect(totalsBelowThreshold.subtotalMinor).toBe(1000000);
    expect(totalsBelowThreshold.shippingMinor).toBe(SEED_SETTINGS.shippingFlatMinor);
    expect(totalsBelowThreshold.taxMinor).toBe(180000);
    expect(totalsBelowThreshold.grandTotalMinor).toBe(
      1000000 + SEED_SETTINGS.shippingFlatMinor + 180000
    );

    const totalsAboveThreshold = calculateCartTotals(
      [{ ...baseItem, unitPriceMinor: 1600000, quantity: 1 }],
      SEED_SETTINGS
    );
    expect(totalsAboveThreshold.shippingMinor).toBe(0);
    expect(totalsAboveThreshold.grandTotalMinor).toBe(1600000 + 288000);
  });
});
