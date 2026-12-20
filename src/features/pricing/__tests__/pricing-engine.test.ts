import { describe, expect, it } from 'vitest';
import { SEED_PRODUCTS } from '@/data/seed';
import { calculateMattressPrice } from '../pricing-engine';

describe('calculateMattressPrice', () => {
  const coirProduct = SEED_PRODUCTS[0]; // Kaveri Orthopaedic Coir Mattress

  it('calculates base price for Single Coir Cotton-Felt 6" accurately in integer paise', () => {
    const res = calculateMattressPrice(coirProduct, {
      size: 'single',
      material: 'coir',
      stuffing: 'cotton-felt',
      firmness: 'firm',
      thicknessInches: 6,
    });
    expect(res.valid).toBe(true);
    expect(res.unitPriceMinor).toBe(899900);
    expect(res.snapshot.sku).toContain('MMS-KOC');
  });

  it('adds size, stuffing, and thickness adjustments deterministically', () => {
    const res = calculateMattressPrice(coirProduct, {
      size: 'queen', // +650000
      material: 'coir', // +0
      stuffing: 'latex-comfort', // +280000
      firmness: 'firm', // +0
      thicknessInches: 8, // +220000
    });
    expect(res.valid).toBe(true);
    expect(res.unitPriceMinor).toBe(899900 + 650000 + 280000 + 220000);
  });

  it('rejects unavailable combinations defined on the product', () => {
    const res = calculateMattressPrice(coirProduct, {
      size: 'queen',
      material: 'coir',
      stuffing: 'cotton-felt',
      firmness: 'firm',
      thicknessInches: 10, // Blocked for pure coir
    });
    expect(res.valid).toBe(false);
    expect(res.reason).toContain('Pure coir');
  });

  it('calculates custom dimension pricing based on area surcharge', () => {
    const res = calculateMattressPrice(coirProduct, {
      size: 'custom',
      customDimensions: { widthInches: 60, lengthInches: 75 }, // 4500 sq in - 2592 = 1908 * 320 + 200000
      material: 'coir',
      stuffing: 'cotton-felt',
      firmness: 'firm',
      thicknessInches: 6,
    });
    expect(res.valid).toBe(true);
    expect(res.unitPriceMinor).toBe(899900 + 200000 + 1908 * 320);
  });
});
