'use client';

import React, { useState, useSyncExternalStore } from 'react';
import dynamic from 'next/dynamic';
import { Layers, RotateCcw } from 'lucide-react';
import {
  FIRMNESS_OPTIONS,
  MATERIAL_OPTIONS,
  SIZE_OPTIONS,
  STUFFING_OPTIONS,
} from '@/features/pricing/options';
import type { MattressConfiguration } from '@/types/domain';

const MattressScene = dynamic(() => import('./MattressScene'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-[#F4F5F8] text-xs font-medium text-[#5A5F6A]">
      Loading 3D layer preview...
    </div>
  ),
});

interface Mattress3DPreviewProps {
  configuration: MattressConfiguration;
  summaryText: string;
}

function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

function subscribeNoop() {
  return () => {};
}

function subscribeReducedMotion(callback: () => void) {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {};
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  mq.addEventListener('change', callback);
  return () => mq.removeEventListener('change', callback);
}

function getReducedMotionSnapshot(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function Mattress3DPreview({
  configuration,
  summaryText,
}: Mattress3DPreviewProps) {
  const [cutaway, setCutaway] = useState(false);
  const [resetCounter, setResetCounter] = useState(0);

  const webglAvailable = useSyncExternalStore(
    subscribeNoop,
    detectWebGLSupport,
    () => true
  );
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false
  );

  const materialLabel = MATERIAL_OPTIONS[configuration.material]?.label;
  const materialColor = MATERIAL_OPTIONS[configuration.material]?.colorHex ?? '#C8D3DC';
  const stuffingLabel = STUFFING_OPTIONS[configuration.stuffing]?.label;
  const stuffingColor = STUFFING_OPTIONS[configuration.stuffing]?.colorHex ?? '#E8DFC8';
  const sizeLabel = SIZE_OPTIONS[configuration.size]?.label;
  const firmnessLabel = configuration.firmness
    ? FIRMNESS_OPTIONS[configuration.firmness]?.label
    : undefined;

  return (
    <div className="rounded-3xl border border-black/8 bg-white p-4 sm:p-5">
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold tracking-wider text-[#1463FF] uppercase">
            Interactive 3D Model
          </p>
          <h2 className="text-base font-bold text-[#0E0E11]">
            Layer & Proportion Preview
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCutaway((prev) => !prev)}
            aria-pressed={cutaway}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all duration-150 ${
              cutaway
                ? 'border-[#1463FF] bg-[#1463FF] text-white'
                : 'border-black/12 bg-[#F4F5F8] text-[#0E0E11] hover:border-black/30'
            }`}
          >
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{cutaway ? 'Assemble Layers' : 'Cutaway View'}</span>
          </button>

          {webglAvailable && (
            <button
              type="button"
              onClick={() => setResetCounter((c) => c + 1)}
              className="inline-flex items-center gap-1 rounded-full border border-black/12 bg-[#F4F5F8] px-3 py-1.5 text-xs font-semibold text-[#0E0E11] transition-colors hover:border-black/30"
              aria-label="Reset 3D camera view"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          )}
        </div>
      </div>

      <div className="relative h-72 w-full overflow-hidden rounded-2xl border border-black/8 bg-[#F4F5F8] sm:h-80">
        {webglAvailable ? (
          <MattressScene
            configuration={configuration}
            cutaway={cutaway}
            resetCounter={resetCounter}
            reducedMotion={reducedMotion}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#5A5F6A]">
              Static Layer Preview (WebGL Unavailable)
            </p>
            <div className="mt-4 w-full max-w-xs space-y-1.5">
              <div className="rounded-t-lg border border-black/10 bg-white py-2 text-xs font-semibold text-[#0E0E11]">
                Quilted Cover ({firmnessLabel ?? 'Standard'})
              </div>
              <div
                className="border border-black/10 py-3 text-xs font-semibold text-[#0E0E11]"
                style={{ backgroundColor: stuffingColor }}
              >
                Comfort Layer: {stuffingLabel}
              </div>
              <div
                className="rounded-b-lg border border-black/10 py-4 text-xs font-semibold text-[#0E0E11]"
                style={{ backgroundColor: materialColor }}
              >
                Core: {materialLabel} ({sizeLabel}, {configuration.thicknessInches ?? 8}&quot;)
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="mt-3.5 space-y-2 rounded-2xl border border-black/6 bg-[#F4F5F8] p-3.5 text-xs text-[#424650]">
        <div className="flex flex-wrap items-center gap-3.5">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="h-3 w-3 rounded-xs border border-black/15 bg-white" />
            <span>Quilted Top</span>
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span
              className="h-3 w-3 rounded-xs border border-black/15"
              style={{ backgroundColor: stuffingColor }}
            />
            <span>{stuffingLabel}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span
              className="h-3 w-3 rounded-xs border border-black/15"
              style={{ backgroundColor: materialColor }}
            />
            <span>{materialLabel}</span>
          </span>
        </div>
        <p className="text-[11px] leading-relaxed text-[#5A5F6A]" aria-live="polite">
          <strong className="font-semibold text-[#0E0E11]">Selected:</strong> {summaryText}.{' '}
          <span className="italic">Drag to rotate • Scroll to zoom • Visual representation only.</span>
        </p>
      </div>
    </div>
  );
}
