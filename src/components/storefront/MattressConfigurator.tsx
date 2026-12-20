'use client';

import React from 'react';
import { AlertCircle, Check } from 'lucide-react';
import {
  FIRMNESS_OPTIONS,
  MATERIAL_OPTIONS,
  SIZE_OPTIONS,
  STUFFING_OPTIONS,
  THICKNESS_OPTIONS,
} from '@/features/pricing/options';
import { calculateMattressPrice } from '@/features/pricing/pricing-engine';
import { useStoreSettings } from '@/features/settings/settings-context';
import { formatMinorCurrency } from '@/lib/currency';
import { cn } from '@/lib/utils';
import type {
  FirmnessId,
  MaterialId,
  MattressConfiguration,
  Product,
  SizeId,
  StuffingId,
  ThicknessInches,
} from '@/types/domain';

interface MattressConfiguratorProps {
  product: Product;
  value: MattressConfiguration;
  onChange: (next: MattressConfiguration) => void;
  quantity?: number;
  onQuantityChange?: (qty: number) => void;
  compact?: boolean;
}

export function MattressConfigurator({
  product,
  value,
  onChange,
  quantity = 1,
  onQuantityChange,
  compact = false,
}: MattressConfiguratorProps) {
  const { settings } = useStoreSettings();
  const priceResult = calculateMattressPrice(product, value);

  const handleSizeSelect = (size: SizeId) => {
    onChange({
      ...value,
      size,
      customDimensions:
        size === 'custom'
          ? value.customDimensions ?? { widthInches: 60, lengthInches: 75 }
          : undefined,
    });
  };

  return (
    <div className="space-y-6">
      {/* 1. Size */}
      <section className="space-y-2.5">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <span className="text-xs font-bold tracking-wider text-[#0E0E11] uppercase">
              1. Select Size
            </span>
            {!compact && (
              <p className="text-[11px] text-[#5A5F6A]">
                Standard bed dimensions or custom measurements.
              </p>
            )}
          </div>
          <span className="rounded-full bg-[#F4F5F8] px-2.5 py-0.5 text-xs font-semibold text-[#1463FF]">
            {priceResult.snapshot.dimensionsLabel}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {product.supportedSizes.map((sizeId) => {
            const opt = SIZE_OPTIONS[sizeId];
            const selected = value.size === sizeId;
            return (
              <button
                key={sizeId}
                type="button"
                onClick={() => handleSizeSelect(sizeId)}
                aria-pressed={selected}
                className={cn(
                  'relative rounded-2xl border px-3.5 py-2.5 text-left transition-all duration-150',
                  selected
                    ? 'border-[#0E0E11] bg-[#0E0E11] text-white'
                    : 'border-black/10 bg-[#F4F5F8]/70 text-[#0E0E11] hover:border-black/25 hover:bg-[#F4F5F8]'
                )}
              >
                <span className="block text-xs font-bold">{opt.label}</span>
                {opt.dimensionsInches && sizeId !== 'custom' && (
                  <span
                    className={cn(
                      'mt-0.5 block text-[11px]',
                      selected ? 'text-white/70' : 'text-[#5A5F6A]'
                    )}
                  >
                    {opt.dimensionsInches.width}&quot; × {opt.dimensionsInches.length}&quot;
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {value.size === 'custom' && product.allowCustomSize && (
          <div className="mt-2 grid grid-cols-2 gap-3 rounded-2xl border border-black/10 bg-[#F4F5F8] p-3.5">
            <div>
              <label htmlFor="custom-width" className="block text-xs font-semibold text-[#0E0E11]">
                Width (28&quot;–84&quot;)
              </label>
              <input
                id="custom-width"
                type="number"
                min={28}
                max={84}
                value={value.customDimensions?.widthInches ?? 60}
                onChange={(e) =>
                  onChange({
                    ...value,
                    customDimensions: {
                      widthInches: Number(e.target.value) || 28,
                      lengthInches: value.customDimensions?.lengthInches ?? 75,
                    },
                  })
                }
                className="mt-1 w-full rounded-xl border border-black/12 bg-white px-3 py-1.5 text-sm font-medium"
              />
            </div>
            <div>
              <label htmlFor="custom-length" className="block text-xs font-semibold text-[#0E0E11]">
                Length (60&quot;–86&quot;)
              </label>
              <input
                id="custom-length"
                type="number"
                min={60}
                max={86}
                value={value.customDimensions?.lengthInches ?? 75}
                onChange={(e) =>
                  onChange({
                    ...value,
                    customDimensions: {
                      widthInches: value.customDimensions?.widthInches ?? 60,
                      lengthInches: Number(e.target.value) || 60,
                    },
                  })
                }
                className="mt-1 w-full rounded-xl border border-black/12 bg-white px-3 py-1.5 text-sm font-medium"
              />
            </div>
          </div>
        )}
      </section>

      {/* 2. Core Material */}
      <section className="space-y-2.5 border-t border-black/8 pt-5">
        <div>
          <span className="block text-xs font-bold tracking-wider text-[#0E0E11] uppercase">
            2. Core Material
          </span>
          {!compact && (
            <p className="text-[11px] text-[#5A5F6A]">
              Determines spinal support, airflow, and bounce.
            </p>
          )}
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {product.supportedMaterials.map((matId: MaterialId) => {
            const opt = MATERIAL_OPTIONS[matId];
            const selected = value.material === matId;
            return (
              <button
                key={matId}
                type="button"
                onClick={() => onChange({ ...value, material: matId })}
                aria-pressed={selected}
                className={cn(
                  'rounded-2xl border p-3.5 text-left transition-all duration-150',
                  selected
                    ? 'border-[#1463FF] bg-[#1463FF]/8 text-[#0E0E11] ring-1 ring-[#1463FF]'
                    : 'border-black/10 bg-white text-[#0E0E11] hover:border-black/25 hover:bg-[#F4F5F8]'
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-bold">
                    {selected && <Check className="h-3.5 w-3.5 text-[#1463FF]" />}
                    <span>{opt.label}</span>
                  </span>
                  <span
                    className="h-4 w-4 rounded-full border border-black/15"
                    style={{ backgroundColor: opt.colorHex }}
                  />
                </div>
                {!compact && (
                  <p className="mt-1.5 text-[11px] leading-snug text-[#5A5F6A]">
                    {opt.description}
                  </p>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Comfort Layer / Stuffing */}
      <section className="space-y-2.5 border-t border-black/8 pt-5">
        <div>
          <span className="block text-xs font-bold tracking-wider text-[#0E0E11] uppercase">
            3. Comfort & Stuffing Layer
          </span>
          {!compact && (
            <p className="text-[11px] text-[#5A5F6A]">
              Top cushioning layer directly beneath the quilted cover.
            </p>
          )}
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {product.supportedStuffings.map((stfId: StuffingId) => {
            const opt = STUFFING_OPTIONS[stfId];
            const selected = value.stuffing === stfId;
            return (
              <button
                key={stfId}
                type="button"
                onClick={() => onChange({ ...value, stuffing: stfId })}
                aria-pressed={selected}
                className={cn(
                  'rounded-2xl border p-3.5 text-left transition-all duration-150',
                  selected
                    ? 'border-[#1463FF] bg-[#1463FF]/8 text-[#0E0E11] ring-1 ring-[#1463FF]'
                    : 'border-black/10 bg-white text-[#0E0E11] hover:border-black/25 hover:bg-[#F4F5F8]'
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-bold">
                    {selected && <Check className="h-3.5 w-3.5 text-[#1463FF]" />}
                    <span>{opt.label}</span>
                  </span>
                  <span
                    className="h-4 w-4 rounded-full border border-black/15"
                    style={{ backgroundColor: opt.colorHex }}
                  />
                </div>
                {!compact && (
                  <p className="mt-1.5 text-[11px] leading-snug text-[#5A5F6A]">
                    {opt.description}
                  </p>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* 4 & 5. Firmness & Thickness */}
      <section className="grid gap-5 border-t border-black/8 pt-5 sm:grid-cols-2">
        {product.supportedFirmnesses.length > 0 && (
          <div className="space-y-2">
            <div>
              <span className="block text-xs font-bold tracking-wider text-[#0E0E11] uppercase">
                4. Firmness
              </span>
              {!compact && (
                <p className="text-[11px] text-[#5A5F6A]">Surface feel & pushback.</p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {product.supportedFirmnesses.map((firmId: FirmnessId) => {
                const opt = FIRMNESS_OPTIONS[firmId];
                const selected = value.firmness === firmId;
                return (
                  <button
                    key={firmId}
                    type="button"
                    onClick={() => onChange({ ...value, firmness: firmId })}
                    aria-pressed={selected}
                    className={cn(
                      'rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all duration-150',
                      selected
                        ? 'border-[#1463FF] bg-[#1463FF] text-white'
                        : 'border-black/10 bg-[#F4F5F8]/70 text-[#0E0E11] hover:border-black/25'
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {product.supportedThicknesses.length > 0 && (
          <div className="space-y-2">
            <div>
              <span className="block text-xs font-bold tracking-wider text-[#0E0E11] uppercase">
                5. Thickness
              </span>
              {!compact && (
                <p className="text-[11px] text-[#5A5F6A]">Overall profile height.</p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {product.supportedThicknesses.map((thk: ThicknessInches) => {
                const opt = THICKNESS_OPTIONS[thk];
                const selected = value.thicknessInches === thk;
                return (
                  <button
                    key={thk}
                    type="button"
                    onClick={() => onChange({ ...value, thicknessInches: thk })}
                    aria-pressed={selected}
                    className={cn(
                      'rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all duration-150',
                      selected
                        ? 'border-[#0E0E11] bg-[#0E0E11] text-white'
                        : 'border-black/10 bg-[#F4F5F8]/70 text-[#0E0E11] hover:border-black/25'
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Quantity */}
      {onQuantityChange && (
        <div className="flex items-center justify-between rounded-2xl border border-black/8 bg-[#F4F5F8] px-4 py-3">
          <span className="text-xs font-bold tracking-wider text-[#0E0E11] uppercase">
            Quantity
          </span>
          <div className="inline-flex items-center rounded-full border border-black/12 bg-white">
            <button
              type="button"
              onClick={() => onQuantityChange(Math.max(1, quantity - 1))}
              aria-label="Decrease quantity"
              className="px-3.5 py-1.5 text-sm font-bold text-[#0E0E11] hover:text-[#1463FF]"
            >
              −
            </button>
            <span className="min-w-[36px] text-center text-sm font-bold tabular-nums">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => onQuantityChange(Math.min(10, quantity + 1))}
              aria-label="Increase quantity"
              className="px-3.5 py-1.5 text-sm font-bold text-[#0E0E11] hover:text-[#1463FF]"
            >
              +
            </button>
          </div>
        </div>
      )}

      {/* Unavailable Combination Notice */}
      {!priceResult.valid && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <div>
            <p className="font-bold">Combination unavailable</p>
            <p className="mt-0.5">{priceResult.reason}</p>
          </div>
        </div>
      )}

      {/* Live Price & Configuration Summary */}
      <div className="rounded-2xl border border-[#1463FF]/20 bg-[#F4F5F8] p-4">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold tracking-wider text-[#5A5F6A] uppercase">
              Configured Price
            </p>
            <p className="text-2xl font-bold text-[#0E0E11] tabular-nums">
              {formatMinorCurrency(
                priceResult.unitPriceMinor,
                settings.currency,
                settings.locale
              )}
            </p>
          </div>
          {quantity > 1 && (
            <div className="text-right">
              <p className="text-[11px] font-semibold text-[#5A5F6A]">Line Total ({quantity})</p>
              <p className="text-lg font-bold text-[#1463FF] tabular-nums">
                {formatMinorCurrency(
                  priceResult.unitPriceMinor * quantity,
                  settings.currency,
                  settings.locale
                )}
              </p>
            </div>
          )}
        </div>
        <p className="mt-2 text-xs leading-relaxed text-[#424650]">
          {priceResult.snapshot.summaryText}
        </p>
        <p className="mt-1 font-mono text-[11px] text-[#5A5F6A]">
          SKU: {priceResult.snapshot.sku}
        </p>
      </div>
    </div>
  );
}
