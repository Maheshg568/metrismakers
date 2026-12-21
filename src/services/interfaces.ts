import type {
  CustomerDetails,
  NotificationRecord,
  NotificationType,
  Order,
  OrderItem,
  OrderStatus,
  Payment,
  PaymentMethod,
  Product,
  ProductImage,
  Review,
  ReviewStatus,
  StoreSettings,
} from '@/types/domain';

/**
 * ProductRepository
 * TODO(backend): Replace mock implementation with REST/GraphQL/Server Actions backed by PostgreSQL/Prisma.
 */
export interface ProductRepository {
  list(options?: { includeInactive?: boolean }): Promise<Product[]>;
  getBySlug(slug: string): Promise<Product | null>;
  getById(id: string): Promise<Product | null>;
  save(product: Product): Promise<Product>;
  duplicate(id: string): Promise<Product | null>;
  delete(id: string): Promise<void>;
}

/**
 * OrderRepository
 * TODO(backend): Replace mock implementation with authenticated admin APIs and guest order endpoints.
 */
export interface OrderRepository {
  list(): Promise<Order[]>;
  getById(id: string): Promise<Order | null>;
  findForTracking(orderNumber: string, contact: string): Promise<Order | null>;
  create(input: {
    customer: CustomerDetails;
    items: OrderItem[];
    subtotalMinor: number;
    shippingMinor: number;
    taxMinor: number;
    discountMinor: number;
    grandTotalMinor: number;
    currency: string;
    payment: Payment;
    initialStatus: OrderStatus;
    estimatedDeliveryDate: string;
  }): Promise<Order>;
  updateStatus(input: {
    orderId: string;
    status: OrderStatus;
    note?: string;
    estimatedDeliveryDate?: string;
    courierName?: string;
    trackingReference?: string;
  }): Promise<Order | null>;
  submitCustomerUtr(input: { orderId: string; utr: string }): Promise<Order | null>;
  verifyUpiPayment(input: {
    orderId: string;
    approved: boolean;
    note?: string;
  }): Promise<Order | null>;
  verifyCodAdvance(input: {
    orderId: string;
    approved: boolean;
    note?: string;
  }): Promise<Order | null>;
  confirmCodCollected(input: { orderId: string; note?: string }): Promise<Order | null>;
  confirmRefund(input: { orderId: string; note?: string }): Promise<Order | null>;
}

/**
 * ReviewRepository
 * TODO(backend): Replace mock implementation with server-side moderation & verified-purchase checks.
 */
export interface ReviewRepository {
  listAll(): Promise<Review[]>;
  listApprovedByProduct(productId: string): Promise<Review[]>;
  listRecentApproved(limit?: number): Promise<Review[]>;
  submit(input: {
    productId: string;
    productName: string;
    authorName: string;
    authorEmail?: string;
    orderNumber?: string;
    rating: 1 | 2 | 3 | 4 | 5;
    title: string;
    comment: string;
  }): Promise<Review>;
  moderate(input: {
    reviewId: string;
    status: ReviewStatus;
    adminResponse?: string;
  }): Promise<Review | null>;
}

/**
 * SettingsRepository
 * TODO(backend): Persist store configuration in a secure database table.
 */
export interface SettingsRepository {
  get(): Promise<StoreSettings>;
  update(settings: StoreSettings): Promise<StoreSettings>;
}

/**
 * NotificationRepository
 * TODO(backend): Persist email audit logs in database.
 */
export interface NotificationRepository {
  list(): Promise<NotificationRecord[]>;
  listByOrder(orderId: string): Promise<NotificationRecord[]>;
  add(record: Omit<NotificationRecord, 'id' | 'createdAt'>): Promise<NotificationRecord>;
}

/**
 * PaymentService
 * TODO(backend): Integrate Razorpay or Stripe on a secure backend:
 * - Never place secret keys in frontend code.
 * - Create payment orders/intents on the server.
 * - Verify cryptographic signatures & webhooks server-side before marking orders paid.
 * - Process refunds exclusively via authenticated server endpoints.
 */
export interface PaymentService {
  processDemoPayment(input: {
    method: PaymentMethod;
    amountMinor: number;
    currency: string;
    simulateFailure?: boolean;
  }): Promise<Payment>;
}

/**
 * EmailService
 * TODO(backend): Integrate Resend, SendGrid, Amazon SES, or SMTP from server routes/workers.
 */
export interface EmailService {
  sendSimulatedOrderNotification(input: {
    order: Order;
    type: NotificationType;
    customMessage?: string;
  }): Promise<NotificationRecord>;
}

/**
 * MediaService
 * TODO(backend): Replace local DataURL preview with signed S3 / R2 / Cloudinary / Vercel Blob uploads.
 * Validate MIME types and file sizes server-side before persisting URLs.
 */
export interface MediaService {
  validateAndPreviewImage(file: File, order: number, alt: string): Promise<ProductImage>;
}
