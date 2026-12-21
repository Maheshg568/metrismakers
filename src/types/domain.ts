export type SizeId = 'single' | 'double' | 'queen' | 'king' | 'custom';

export type MaterialId =
  | 'memory-foam'
  | 'latex'
  | 'coir'
  | 'bonnell-spring'
  | 'pocket-spring'
  | 'hybrid';

export type StuffingId =
  | 'high-resilience-foam'
  | 'memory-foam-comfort'
  | 'latex-comfort'
  | 'cotton-felt'
  | 'hybrid-layering';

export type FirmnessId = 'soft' | 'medium' | 'medium-firm' | 'firm';

export type ThicknessInches = 6 | 8 | 10 | 12;

export interface MattressOption<T extends string | number = string> {
  id: T;
  label: string;
  shortLabel?: string;
  description: string;
  priceAdjustmentMinor: number; // in minor units (e.g. paise)
  dimensionsInches?: { width: number; length: number };
  colorHex?: string;
}

export interface CustomDimensions {
  widthInches: number;
  lengthInches: number;
}

export interface MattressConfiguration {
  size: SizeId;
  customDimensions?: CustomDimensions;
  material: MaterialId;
  stuffing: StuffingId;
  firmness?: FirmnessId;
  thicknessInches?: ThicknessInches;
}

export interface ConfigurationSnapshot {
  sizeLabel: string;
  dimensionsLabel: string;
  materialLabel: string;
  stuffingLabel: string;
  firmnessLabel?: string;
  thicknessLabel?: string;
  sku: string;
  summaryText: string;
}

export interface PricingRule {
  id: string;
  label: string;
  sizeAdjustmentsMinor: Partial<Record<SizeId, number>>;
  materialAdjustmentsMinor: Partial<Record<MaterialId, number>>;
  stuffingAdjustmentsMinor: Partial<Record<StuffingId, number>>;
  firmnessAdjustmentsMinor: Partial<Record<FirmnessId, number>>;
  thicknessAdjustmentsMinor: Partial<Record<ThicknessInches, number>>;
  customSqInchRateMinor?: number;
}

export interface UnavailableCombination {
  size?: SizeId;
  material?: MaterialId;
  stuffing?: StuffingId;
  firmness?: FirmnessId;
  thicknessInches?: ThicknessInches;
  reason: string;
}

export interface ProductVariant {
  id: string;
  sku: string;
  size: SizeId;
  material: MaterialId;
  stuffing: StuffingId;
  firmness?: FirmnessId;
  thicknessInches?: ThicknessInches;
  priceOverrideMinor?: number;
  stock: number;
  isAvailable: boolean;
}

export interface ProductImage {
  id: string;
  url: string; // Data URL or local object URL in demo mode; empty in initial seed
  alt: string;
  order: number;
  fileName?: string;
  mimeType?: string;
  sizeBytes?: number;
}

export interface ProductSpecification {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  slug: string;
  skuPrefix: string;
  name: string;
  subtitle: string;
  description: string;
  category: string;
  basePriceMinor: number; // Base price for Single size in minor units (paise)
  stock: number;
  isActive: boolean;
  isFeatured: boolean;
  allowCustomSize: boolean;
  supportedSizes: SizeId[];
  supportedMaterials: MaterialId[];
  supportedStuffings: StuffingId[];
  supportedFirmnesses: FirmnessId[];
  supportedThicknesses: ThicknessInches[];
  defaultConfiguration: MattressConfiguration;
  pricingRule: PricingRule;
  unavailableCombinations: UnavailableCombination[];
  variants: ProductVariant[];
  images: ProductImage[];
  specifications: ProductSpecification[];
  careInstructions: string[];
  warrantyYears: number;
  leadTimeDays: number;
  seoTitle?: string;
  seoDescription?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  id: string;
  productId: string;
  productSlug: string;
  productName: string;
  configuration: MattressConfiguration;
  snapshot: ConfigurationSnapshot;
  unitPriceMinor: number;
  quantity: number;
}

export interface CartTotals {
  subtotalMinor: number;
  shippingMinor: number;
  taxMinor: number;
  discountMinor: number;
  grandTotalMinor: number;
  itemCount: number;
}

export interface Address {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  landmark?: string;
}

export interface CustomerDetails {
  fullName: string;
  email: string;
  phone: string;
  address: Address;
  deliveryNotes?: string;
  consentAccepted: boolean;
}

export type OrderStatus =
  | 'order_placed'
  | 'order_confirmed'
  | 'in_production'
  | 'quality_check'
  | 'ready_to_ship'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'payment_failed'
  | 'delayed_exception';

export type PaymentStatus =
  | 'pending'
  | 'verification_pending'
  | 'paid'
  | 'failed'
  | 'refunded'
  | 'cod_pending';

export type PaymentMethod = 'upi_qr' | 'simulated_online' | 'cod';

export interface TrackingEvent {
  id: string;
  status: OrderStatus;
  title: string;
  description: string;
  timestamp: string;
  note?: string;
}

export interface Payment {
  id: string;
  method: PaymentMethod;
  status: PaymentStatus;
  amountMinor: number;
  currency: string;
  provider: string;
  transactionRef: string;
  customerUtr?: string;
  upiUri?: string;
  advanceAmountMinor?: number;
  remainingAmountMinor?: number;
  advancePaid?: boolean;
  advancePaidAt?: string;
  verifiedAt?: string;
  verificationNote?: string;
  isSimulated: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  id: string;
  productId: string;
  productSlug: string;
  productName: string;
  configuration: MattressConfiguration;
  snapshot: ConfigurationSnapshot;
  unitPriceMinor: number;
  quantity: number;
  lineTotalMinor: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  customer: CustomerDetails;
  items: OrderItem[];
  subtotalMinor: number;
  shippingMinor: number;
  taxMinor: number;
  discountMinor: number;
  grandTotalMinor: number;
  currency: string;
  status: OrderStatus;
  previousActiveStatus?: OrderStatus;
  invoiceNumber?: string;
  payment: Payment;
  trackingEvents: TrackingEvent[];
  estimatedDeliveryDate: string;
  courierName?: string;
  trackingReference?: string;
  latestNote?: string;
  createdAt: string;
  updatedAt: string;
}

export type ReviewStatus = 'pending' | 'approved' | 'rejected';

export interface Review {
  id: string;
  productId: string;
  productName: string;
  authorName: string;
  authorEmail?: string; // Optional for verification, never shown publicly
  orderNumber?: string; // Optional for verified purchase check
  isVerifiedPurchase: boolean;
  rating: 1 | 2 | 3 | 4 | 5;
  title: string;
  comment: string;
  status: ReviewStatus;
  adminResponse?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  supportEmail: string;
  supportPhone: string;
  factoryAddress: string;
  showroomHours: string;
  currency: string;
  locale: string;
  shippingFlatMinor: number;
  freeShippingThresholdMinor: number;
  taxRatePercent: number;
  codEnabled: boolean;
  upiEnabled: boolean;
  upiId: string;
  upiPayeeName: string;
  paymentProviderName: string;
  emailConfirmationTemplate: string;
  emailStatusUpdateTemplate: string;
  updatedAt: string;
}

export type NotificationType =
  | 'order_confirmation'
  | 'payment_result'
  | 'status_update'
  | 'shipping'
  | 'delivery';

export interface NotificationRecord {
  id: string;
  orderId: string;
  orderNumber: string;
  recipientEmail: string;
  type: NotificationType;
  subject: string;
  bodyPreview: string;
  isSimulated: true;
  createdAt: string;
}
