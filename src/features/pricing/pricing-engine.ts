import type {
  ConfigurationSnapshot,
  MattressConfiguration,
  Product,
  ProductVariant,
} from '@/types/domain';
import {
  FIRMNESS_OPTIONS,
  MATERIAL_OPTIONS,
  SIZE_OPTIONS,
  STUFFING_OPTIONS,
  THICKNESS_OPTIONS,
} from './options';

export interface ConfigurationValidationResult {
  valid: boolean;
  reason?: string;
}

export interface PriceCalculationResult {
  valid: boolean;
  reason?: string;
  unitPriceMinor: number;
  matchedVariant?: ProductVariant;
  snapshot: ConfigurationSnapshot;
}

const SINGLE_BASELINE_SQ_INCHES = 36 * 72; // 2592 sq in

/**
 * Validates whether a configuration is supported by the product and not blocked
 * by any product-level unavailableCombination or disabled variant.
 */
export function validateConfiguration(
  product: Product,
  config: MattressConfiguration
): ConfigurationValidationResult {
  if (!product.supportedSizes.includes(config.size)) {
    return { valid: false, reason: 'Selected size is not available for this mattress.' };
  }

  if (config.size === 'custom') {
    if (!product.allowCustomSize) {
      return { valid: false, reason: 'Custom sizing is not enabled for this mattress.' };
    }
    const w = config.customDimensions?.widthInches ?? 0;
    const l = config.customDimensions?.lengthInches ?? 0;
    if (w < 28 || w > 84 || l < 60 || l > 86) {
      return {
        valid: false,
        reason: 'Custom dimensions must be between 28"–84" wide and 60"–86" long.',
      };
    }
  }

  if (!product.supportedMaterials.includes(config.material)) {
    return { valid: false, reason: 'Selected core material is not available for this mattress.' };
  }

  if (!product.supportedStuffings.includes(config.stuffing)) {
    return { valid: false, reason: 'Selected comfort layer is not available for this mattress.' };
  }

  if (product.supportedFirmnesses.length > 0 && config.firmness) {
    if (!product.supportedFirmnesses.includes(config.firmness)) {
      return { valid: false, reason: 'Selected firmness is not available for this mattress.' };
    }
  }

  if (product.supportedThicknesses.length > 0 && config.thicknessInches) {
    if (!product.supportedThicknesses.includes(config.thicknessInches)) {
      return { valid: false, reason: 'Selected thickness is not available for this mattress.' };
    }
  }

  for (const blocked of product.unavailableCombinations) {
    const matchesSize = !blocked.size || blocked.size === config.size;
    const matchesMaterial = !blocked.material || blocked.material === config.material;
    const matchesStuffing = !blocked.stuffing || blocked.stuffing === config.stuffing;
    const matchesFirmness = !blocked.firmness || blocked.firmness === config.firmness;
    const matchesThickness =
      !blocked.thicknessInches || blocked.thicknessInches === config.thicknessInches;

    if (
      matchesSize &&
      matchesMaterial &&
      matchesStuffing &&
      matchesFirmness &&
      matchesThickness
    ) {
      return { valid: false, reason: blocked.reason };
    }
  }

  const matchedVariant = findMatchingVariant(product, config);
  if (matchedVariant && (!matchedVariant.isAvailable || matchedVariant.stock <= 0)) {
    return {
      valid: false,
      reason: 'This specific variant combination is currently out of stock.',
    };
  }

  return { valid: true };
}

export function findMatchingVariant(
  product: Product,
  config: MattressConfiguration
): ProductVariant | undefined {
  return product.variants.find(
    (v) =>
      v.size === config.size &&
      v.material === config.material &&
      v.stuffing === config.stuffing &&
      (!v.firmness || v.firmness === config.firmness) &&
      (!v.thicknessInches || v.thicknessInches === config.thicknessInches)
  );
}

/**
 * Builds a human-readable snapshot and deterministic SKU for a mattress configuration.
 */
export function buildConfigurationSnapshot(
  product: Product,
  config: MattressConfiguration,
  matchedVariant?: ProductVariant
): ConfigurationSnapshot {
  const sizeOpt = SIZE_OPTIONS[config.size];
  const materialOpt = MATERIAL_OPTIONS[config.material];
  const stuffingOpt = STUFFING_OPTIONS[config.stuffing];
  const firmnessOpt = config.firmness ? FIRMNESS_OPTIONS[config.firmness] : undefined;
  const thicknessOpt = config.thicknessInches
    ? THICKNESS_OPTIONS[config.thicknessInches]
    : undefined;

  let dimensionsLabel = sizeOpt.dimensionsInches
    ? `${sizeOpt.dimensionsInches.width}" × ${sizeOpt.dimensionsInches.length}"`
    : 'Standard';

  if (config.size === 'custom' && config.customDimensions) {
    dimensionsLabel = `${config.customDimensions.widthInches}" × ${config.customDimensions.lengthInches}" (Custom)`;
  }

  const parts = [
    `${sizeOpt.label} (${dimensionsLabel})`,
    materialOpt.label,
    stuffingOpt.label,
    firmnessOpt ? `${firmnessOpt.label} Firmness` : null,
    thicknessOpt ? thicknessOpt.label : null,
  ].filter(Boolean);

  const sku =
    matchedVariant?.sku ??
    [
      product.skuPrefix,
      config.size.slice(0, 3).toUpperCase(),
      config.material.slice(0, 3).toUpperCase(),
      config.stuffing.slice(0, 3).toUpperCase(),
      config.firmness ? config.firmness.slice(0, 2).toUpperCase() : 'STD',
      config.thicknessInches ? `${config.thicknessInches}IN` : '8IN',
    ].join('-');

  return {
    sizeLabel: sizeOpt.label,
    dimensionsLabel,
    materialLabel: materialOpt.label,
    stuffingLabel: stuffingOpt.label,
    firmnessLabel: firmnessOpt?.label,
    thicknessLabel: thicknessOpt?.label,
    sku,
    summaryText: parts.join(' • '),
  };
}

/**
 * Centralized deterministic price calculation in integer minor units (e.g. paise).
 * Shared by Product Detail, Cart, Checkout, and Order Summary.
 */
export function calculateMattressPrice(
  product: Product,
  config: MattressConfiguration
): PriceCalculationResult {
  const validation = validateConfiguration(product, config);
  const matchedVariant = findMatchingVariant(product, config);
  const snapshot = buildConfigurationSnapshot(product, config, matchedVariant);

  if (matchedVariant?.priceOverrideMinor !== undefined) {
    return {
      valid: validation.valid,
      reason: validation.reason,
      unitPriceMinor: Math.max(0, Math.round(matchedVariant.priceOverrideMinor)),
      matchedVariant,
      snapshot,
    };
  }

  const rule = product.pricingRule;
  let totalMinor = product.basePriceMinor;

  // Size adjustment
  if (config.size === 'custom' && config.customDimensions) {
    const customFee = rule.sizeAdjustmentsMinor.custom ?? SIZE_OPTIONS.custom.priceAdjustmentMinor;
    const area = config.customDimensions.widthInches * config.customDimensions.lengthInches;
    const extraArea = Math.max(0, area - SINGLE_BASELINE_SQ_INCHES);
    const ratePerSqInch = rule.customSqInchRateMinor ?? 350; // ₹3.50 per extra sq in
    totalMinor += customFee + Math.round(extraArea * ratePerSqInch);
  } else {
    const sizeAdj =
      rule.sizeAdjustmentsMinor[config.size] ?? SIZE_OPTIONS[config.size].priceAdjustmentMinor;
    totalMinor += sizeAdj;
  }

  // Material adjustment
  const materialAdj =
    rule.materialAdjustmentsMinor[config.material] ??
    MATERIAL_OPTIONS[config.material].priceAdjustmentMinor;
  totalMinor += materialAdj;

  // Stuffing adjustment
  const stuffingAdj =
    rule.stuffingAdjustmentsMinor[config.stuffing] ??
    STUFFING_OPTIONS[config.stuffing].priceAdjustmentMinor;
  totalMinor += stuffingAdj;

  // Firmness adjustment
  if (config.firmness) {
    const firmnessAdj =
      rule.firmnessAdjustmentsMinor[config.firmness] ??
      FIRMNESS_OPTIONS[config.firmness].priceAdjustmentMinor;
    totalMinor += firmnessAdj;
  }

  // Thickness adjustment
  if (config.thicknessInches) {
    const thicknessAdj =
      rule.thicknessAdjustmentsMinor[config.thicknessInches] ??
      THICKNESS_OPTIONS[config.thicknessInches].priceAdjustmentMinor;
    totalMinor += thicknessAdj;
  }

  return {
    valid: validation.valid,
    reason: validation.reason,
    unitPriceMinor: Math.max(0, Math.round(totalMinor)),
    matchedVariant,
    snapshot,
  };
}
