import type {
  FirmnessId,
  MaterialId,
  MattressOption,
  SizeId,
  StuffingId,
  ThicknessInches,
} from '@/types/domain';

export const SIZE_OPTIONS: Record<SizeId, MattressOption<SizeId>> = {
  single: {
    id: 'single',
    label: 'Single',
    shortLabel: 'Single (36" × 72")',
    description: 'Compact single-sleeper size ideal for solo rooms and guest beds.',
    priceAdjustmentMinor: 0,
    dimensionsInches: { width: 36, length: 72 },
  },
  double: {
    id: 'double',
    label: 'Double',
    shortLabel: 'Double (48" × 72")',
    description: 'Generous solo or cozy couples size for compact bedrooms.',
    priceAdjustmentMinor: 350000, // +₹3,500
    dimensionsInches: { width: 48, length: 72 },
  },
  queen: {
    id: 'queen',
    label: 'Queen',
    shortLabel: 'Queen (60" × 78")',
    description: 'Most popular couples mattress with balanced width and length.',
    priceAdjustmentMinor: 750000, // +₹7,500
    dimensionsInches: { width: 60, length: 78 },
  },
  king: {
    id: 'king',
    label: 'King',
    shortLabel: 'King (72" × 78")',
    description: 'Expansive master bedroom size for maximum personal space.',
    priceAdjustmentMinor: 1150000, // +₹11,500
    dimensionsInches: { width: 72, length: 78 },
  },
  custom: {
    id: 'custom',
    label: 'Custom Size',
    shortLabel: 'Custom Dimensions',
    description: 'Made-to-order dimensions crafted to fit your exact bed frame.',
    priceAdjustmentMinor: 250000, // +₹2,500 tailoring fee + area rate
    dimensionsInches: { width: 60, length: 75 },
  },
};

export const MATERIAL_OPTIONS: Record<MaterialId, MattressOption<MaterialId>> = {
  'memory-foam': {
    id: 'memory-foam',
    label: 'Memory Foam',
    description: 'Body-contouring viscoelastic foam that relieves pressure points.',
    priceAdjustmentMinor: 150000,
    colorHex: '#C8D3DC',
  },
  latex: {
    id: 'latex',
    label: 'Natural Latex',
    description: 'Responsive, breathable pinhole latex with natural bounce.',
    priceAdjustmentMinor: 450000,
    colorHex: '#E8DFC8',
  },
  coir: {
    id: 'coir',
    label: 'Rubberized Coir',
    description: 'Firm, airy coconut-fibre core engineered for spinal alignment.',
    priceAdjustmentMinor: 0,
    colorHex: '#B68D5E',
  },
  'bonnell-spring': {
    id: 'bonnell-spring',
    label: 'Bonnell Spring',
    description: 'Classic interconnected steel coil system with steady edge support.',
    priceAdjustmentMinor: 100000,
    colorHex: '#8B9AA6',
  },
  'pocket-spring': {
    id: 'pocket-spring',
    label: 'Pocket Spring',
    description: 'Individually wrapped coils that isolate partner movement.',
    priceAdjustmentMinor: 350000,
    colorHex: '#6F8291',
  },
  hybrid: {
    id: 'hybrid',
    label: 'Hybrid Core',
    description: 'Pocketed coil support paired with multi-density foam layers.',
    priceAdjustmentMinor: 500000,
    colorHex: '#5C746A',
  },
};

export const STUFFING_OPTIONS: Record<StuffingId, MattressOption<StuffingId>> = {
  'high-resilience-foam': {
    id: 'high-resilience-foam',
    label: 'High-Resilience Foam',
    description: 'Supportive open-cell foam layer for durable everyday resilience.',
    priceAdjustmentMinor: 0,
    colorHex: '#D8CFC2',
  },
  'memory-foam-comfort': {
    id: 'memory-foam-comfort',
    label: 'Memory Foam Comfort Layer',
    description: 'Plush contouring top layer that cradles shoulders and hips.',
    priceAdjustmentMinor: 200000,
    colorHex: '#C5D1DB',
  },
  'latex-comfort': {
    id: 'latex-comfort',
    label: 'Latex Comfort Layer',
    description: 'Cool, buoyant natural latex quilt for responsive support.',
    priceAdjustmentMinor: 350000,
    colorHex: '#EFE6D1',
  },
  'cotton-felt': {
    id: 'cotton-felt',
    label: 'Cotton / Felt Layering',
    description: 'Breathable carded cotton and felt padding for traditional firmness.',
    priceAdjustmentMinor: 100000,
    colorHex: '#EDE9E0',
  },
  'hybrid-layering': {
    id: 'hybrid-layering',
    label: 'Hybrid Layering',
    description: 'Dual-stage transition foam and quilted comfort topper.',
    priceAdjustmentMinor: 280000,
    colorHex: '#B7C7BE',
  },
};

export const FIRMNESS_OPTIONS: Record<FirmnessId, MattressOption<FirmnessId>> = {
  soft: {
    id: 'soft',
    label: 'Soft',
    description: 'Plush sink-in feel suited for lightweight and side sleepers.',
    priceAdjustmentMinor: 0,
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    description: 'Balanced contouring and pushback for combination sleepers.',
    priceAdjustmentMinor: 0,
  },
  'medium-firm': {
    id: 'medium-firm',
    label: 'Medium-Firm',
    description: 'Versatile orthopedic balance recommended for back and mixed sleepers.',
    priceAdjustmentMinor: 50000,
  },
  firm: {
    id: 'firm',
    label: 'Firm',
    description: 'Minimal sinkage and crisp lumbar support for stomach and back sleepers.',
    priceAdjustmentMinor: 50000,
  },
};

export const THICKNESS_OPTIONS: Record<ThicknessInches, MattressOption<ThicknessInches>> = {
  6: {
    id: 6,
    label: '6 Inches',
    shortLabel: '6"',
    description: 'Low-profile build ideal for trundles, bunk beds, and firm coir.',
    priceAdjustmentMinor: 0,
  },
  8: {
    id: 8,
    label: '8 Inches',
    shortLabel: '8"',
    description: 'Everyday flagship profile balancing comfort and support.',
    priceAdjustmentMinor: 250000,
  },
  10: {
    id: 10,
    label: '10 Inches',
    shortLabel: '10"',
    description: 'Deep-profile luxury build with extra transition cushioning.',
    priceAdjustmentMinor: 500000,
  },
  12: {
    id: 12,
    label: '12 Inches',
    shortLabel: '12"',
    description: 'Plush hotel-grade thickness for maximum pressure relief.',
    priceAdjustmentMinor: 750000,
  },
};

export const ALL_SIZE_IDS: SizeId[] = ['single', 'double', 'queen', 'king', 'custom'];
export const ALL_MATERIAL_IDS: MaterialId[] = [
  'memory-foam',
  'latex',
  'coir',
  'bonnell-spring',
  'pocket-spring',
  'hybrid',
];
export const ALL_STUFFING_IDS: StuffingId[] = [
  'high-resilience-foam',
  'memory-foam-comfort',
  'latex-comfort',
  'cotton-felt',
  'hybrid-layering',
];
export const ALL_FIRMNESS_IDS: FirmnessId[] = ['soft', 'medium', 'medium-firm', 'firm'];
export const ALL_THICKNESS_VALUES: ThicknessInches[] = [6, 8, 10, 12];
