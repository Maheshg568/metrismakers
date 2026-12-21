import {
  SEED_NOTIFICATIONS,
  SEED_ORDERS,
  SEED_PRODUCTS,
  SEED_REVIEWS,
  SEED_SETTINGS,
} from '@/data/seed';
import {
  getOrderStatusLabel,
  validateOrderStatusTransition,
  verifyOrderTrackingCredentials,
} from '@/features/orders/tracking-utils';
import { generateId } from '@/lib/utils';
import type {
  EmailService,
  MediaService,
  NotificationRepository,
  OrderRepository,
  PaymentService,
  ProductRepository,
  ReviewRepository,
  SettingsRepository,
} from '@/services/interfaces';
import {
  clearAllDemoStorage,
  dispatchOrdersUpdatedEvent,
  readRawStorage,
  readStorage,
  STORAGE_KEYS,
  writeStorage,
} from '@/services/storage';
import type {
  NotificationRecord,
  Order,
  Product,
  Review,
  StoreSettings,
} from '@/types/domain';

const ALLOWED_IMAGE_MIME = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

function normalizeOrder(order: Order): Order {
  return {
    ...order,
    invoiceNumber: order.invoiceNumber || `INV-${order.orderNumber}`,
    payment: {
      ...order.payment,
      isSimulated: order.payment.isSimulated ?? true,
    },
    trackingEvents: Array.isArray(order.trackingEvents) ? order.trackingEvents : [],
  };
}

/**
 * Loads orders safely:
 * - Initializes with SEED_ORDERS if storage is empty.
 * - Migrates any legacy v1 orders without duplicating seeded orders.
 * - Preserves all customer-created orders and existing tracking history.
 */
function loadMigratedOrders(): Order[] {
  const current = readRawStorage<Order[]>(STORAGE_KEYS.ORDERS);
  if (current !== null) {
    // Ensure seeded orders exist if storage was initialized empty by an older build
    if (current.length === 0) {
      const seeded = SEED_ORDERS.map(normalizeOrder);
      writeStorage(STORAGE_KEYS.ORDERS, seeded);
      return seeded;
    }
    return current.map(normalizeOrder);
  }

  const legacy = readRawStorage<Order[]>(STORAGE_KEYS.LEGACY_ORDERS) ?? [];
  const merged = new Map<string, Order>();

  for (const seed of SEED_ORDERS) {
    const norm = normalizeOrder(seed);
    merged.set(norm.id, norm);
  }

  for (const old of legacy) {
    const norm = normalizeOrder(old);
    const duplicateByNumber = Array.from(merged.values()).some(
      (o) => o.orderNumber.toUpperCase() === norm.orderNumber.toUpperCase()
    );
    if (!merged.has(norm.id) && !duplicateByNumber) {
      merged.set(norm.id, norm);
    }
  }

  const list = Array.from(merged.values());
  writeStorage(STORAGE_KEYS.ORDERS, list);
  return list;
}

function loadMigratedNotifications(): NotificationRecord[] {
  const current = readRawStorage<NotificationRecord[]>(STORAGE_KEYS.NOTIFICATIONS);
  if (current !== null) {
    if (current.length === 0) {
      writeStorage(STORAGE_KEYS.NOTIFICATIONS, SEED_NOTIFICATIONS);
      return structuredClone(SEED_NOTIFICATIONS);
    }
    return current;
  }
  writeStorage(STORAGE_KEYS.NOTIFICATIONS, SEED_NOTIFICATIONS);
  return structuredClone(SEED_NOTIFICATIONS);
}

export const mockProductRepository: ProductRepository = {
  async list(options) {
    const products = readStorage<Product[]>(STORAGE_KEYS.PRODUCTS, SEED_PRODUCTS);
    if (options?.includeInactive) return products;
    return products.filter((p) => p.isActive);
  },

  async getBySlug(slug) {
    const products = readStorage<Product[]>(STORAGE_KEYS.PRODUCTS, SEED_PRODUCTS);
    return products.find((p) => p.slug === slug) ?? null;
  },

  async getById(id) {
    const products = readStorage<Product[]>(STORAGE_KEYS.PRODUCTS, SEED_PRODUCTS);
    return products.find((p) => p.id === id) ?? null;
  },

  async save(product) {
    const products = readStorage<Product[]>(STORAGE_KEYS.PRODUCTS, SEED_PRODUCTS);
    const now = new Date().toISOString();
    const index = products.findIndex((p) => p.id === product.id);
    const updatedProduct: Product = { ...product, updatedAt: now };

    if (index === -1) {
      products.unshift({ ...updatedProduct, createdAt: product.createdAt || now });
    } else {
      products[index] = updatedProduct;
    }

    writeStorage(STORAGE_KEYS.PRODUCTS, products);
    return updatedProduct;
  },

  async duplicate(id) {
    const products = readStorage<Product[]>(STORAGE_KEYS.PRODUCTS, SEED_PRODUCTS);
    const source = products.find((p) => p.id === id);
    if (!source) return null;

    const now = new Date().toISOString();
    const copy: Product = {
      ...structuredClone(source),
      id: generateId('prod'),
      name: `${source.name} (Copy)`,
      slug: `${source.slug}-copy-${Math.random().toString(36).slice(2, 6)}`,
      isActive: false,
      isFeatured: false,
      createdAt: now,
      updatedAt: now,
    };

    products.unshift(copy);
    writeStorage(STORAGE_KEYS.PRODUCTS, products);
    return copy;
  },

  async delete(id) {
    const products = readStorage<Product[]>(STORAGE_KEYS.PRODUCTS, SEED_PRODUCTS);
    writeStorage(
      STORAGE_KEYS.PRODUCTS,
      products.filter((p) => p.id !== id)
    );
  },
};

export const mockOrderRepository: OrderRepository = {
  async list() {
    const orders = loadMigratedOrders();
    return [...orders].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  async getById(id) {
    const orders = loadMigratedOrders();
    return orders.find((o) => o.id === id) ?? null;
  },

  async findForTracking(orderNumber, contact) {
    const orders = loadMigratedOrders();
    return (
      orders.find((o) => verifyOrderTrackingCredentials(o, orderNumber, contact)) ?? null
    );
  },

  async create(input) {
    const orders = loadMigratedOrders();
    const now = new Date().toISOString();
    const year = new Date().getFullYear();

    // Generate next unique sequential order number without colliding with seeded/existing numbers
    let maxSeq = 1000;
    for (const existing of orders) {
      const match = existing.orderNumber.match(/(\d+)$/);
      if (match) {
        const num = Number(match[1]);
        if (Number.isFinite(num) && num > maxSeq) maxSeq = num;
      }
    }
    const orderNumber = `MMS-${year}-${maxSeq + 1}`;
    const invoiceNumber = `INV-${orderNumber}`;

    const initialTitle = getOrderStatusLabel(input.initialStatus);
    const initialDescription =
      input.payment.method === 'cod'
        ? 'Guest order placed with Cash on Delivery selected.'
        : input.payment.method === 'upi_qr'
          ? 'Guest order placed with UPI QR Payment. Awaiting payment & UTR verification.'
          : 'Guest order placed and simulated online payment recorded.';

    const newOrder: Order = {
      id: generateId('ord'),
      orderNumber,
      invoiceNumber,
      customer: input.customer,
      items: input.items,
      subtotalMinor: input.subtotalMinor,
      shippingMinor: input.shippingMinor,
      taxMinor: input.taxMinor,
      discountMinor: input.discountMinor,
      grandTotalMinor: input.grandTotalMinor,
      currency: input.currency,
      status: input.initialStatus,
      payment: input.payment,
      trackingEvents: [
        {
          id: generateId('te'),
          status: input.initialStatus,
          title: initialTitle,
          description: initialDescription,
          timestamp: now,
        },
      ],
      estimatedDeliveryDate: input.estimatedDeliveryDate,
      createdAt: now,
      updatedAt: now,
    };

    orders.unshift(newOrder);
    writeStorage(STORAGE_KEYS.ORDERS, orders);
    dispatchOrdersUpdatedEvent();
    return newOrder;
  },

  async updateStatus(input) {
    const orders = loadMigratedOrders();
    const index = orders.findIndex((o) => o.id === input.orderId);
    if (index === -1) return null;

    const existing = orders[index];
    const validation = validateOrderStatusTransition(existing, input.status, input.note);
    if (!validation.valid) {
      throw new Error(validation.reason ?? 'Invalid order status transition.');
    }

    const nextEta = input.estimatedDeliveryDate ?? existing.estimatedDeliveryDate;
    const nextCourier =
      input.courierName !== undefined ? input.courierName : existing.courierName;
    const nextRef =
      input.trackingReference !== undefined
        ? input.trackingReference
        : existing.trackingReference;
    const trimmedNote = input.note?.trim() ?? '';

    const nothingChanged =
      existing.status === input.status &&
      existing.estimatedDeliveryDate === nextEta &&
      (existing.courierName ?? '') === (nextCourier ?? '') &&
      (existing.trackingReference ?? '') === (nextRef ?? '') &&
      trimmedNote === '';

    if (nothingChanged) {
      return existing;
    }

    const now = new Date().toISOString();
    const title = getOrderStatusLabel(input.status);

    let previousActiveStatus = existing.previousActiveStatus;
    if (input.status === 'delayed_exception' && existing.status !== 'delayed_exception') {
      previousActiveStatus = existing.status;
    } else if (input.status !== 'delayed_exception') {
      previousActiveStatus = undefined;
    }

    const updated: Order = {
      ...existing,
      status: input.status,
      previousActiveStatus,
      estimatedDeliveryDate: nextEta,
      courierName: nextCourier,
      trackingReference: nextRef,
      latestNote: trimmedNote || existing.latestNote,
      trackingEvents: [
        ...existing.trackingEvents,
        {
          id: generateId('te'),
          status: input.status,
          title,
          description: trimmedNote
            ? trimmedNote
            : existing.status === input.status
              ? 'Order tracking details updated.'
              : `Order moved to ${title}.`,
          timestamp: now,
          note: trimmedNote || undefined,
        },
      ],
      updatedAt: now,
    };

    orders[index] = updated;
    writeStorage(STORAGE_KEYS.ORDERS, orders);
    dispatchOrdersUpdatedEvent();
    return updated;
  },

  async submitCustomerUtr({ orderId, utr }) {
    const cleanUtr = utr.trim().toUpperCase();
    if (cleanUtr.length < 6) {
      throw new Error('Please enter a valid UPI transaction reference / UTR (at least 6 characters).');
    }

    const orders = loadMigratedOrders();
    const index = orders.findIndex((o) => o.id === orderId);
    if (index === -1) return null;

    const existing = orders[index];
    if (existing.payment.method !== 'upi_qr' && existing.payment.method !== 'cod') {
      throw new Error('UTR submission is only supported for UPI QR or 50% Advance COD orders.');
    }
    if (existing.payment.status === 'paid') {
      return existing;
    }

    const now = new Date().toISOString();
    const isCodAdvance = existing.payment.method === 'cod';
    const updated: Order = {
      ...existing,
      payment: {
        ...existing.payment,
        customerUtr: cleanUtr,
        status: 'verification_pending',
        updatedAt: now,
      },
      trackingEvents: [
        ...existing.trackingEvents,
        {
          id: generateId('te'),
          status: existing.status,
          title: isCodAdvance ? '50% COD Advance Reference Submitted' : 'UPI Reference Submitted',
          description: isCodAdvance
            ? `Customer submitted 50% advance UTR ${cleanUtr}. Awaiting admin verification before transport.`
            : `Customer submitted UTR ${cleanUtr}. Awaiting admin payment verification.`,
          timestamp: now,
        },
      ],
      updatedAt: now,
    };

    orders[index] = updated;
    writeStorage(STORAGE_KEYS.ORDERS, orders);
    dispatchOrdersUpdatedEvent();
    return updated;
  },

  async verifyUpiPayment({ orderId, approved, note }) {
    const orders = loadMigratedOrders();
    const index = orders.findIndex((o) => o.id === orderId);
    if (index === -1) return null;

    const existing = orders[index];
    if (existing.payment.method !== 'upi_qr') {
      throw new Error('UPI verification applies only to UPI QR orders.');
    }

    if (approved && !existing.payment.customerUtr?.trim()) {
      throw new Error('Cannot verify UPI payment before a customer UTR is submitted.');
    }

    const now = new Date().toISOString();
    const nextPaymentStatus = approved ? 'paid' : 'failed';
    const nextOrderStatus = approved
      ? existing.status
      : existing.status === 'order_placed'
        ? 'payment_failed'
        : existing.status;

    const eventTitle = approved ? 'UPI Payment Verified' : 'UPI Payment Rejected';
    const eventDesc = approved
      ? `Admin verified UPI transaction (UTR: ${existing.payment.customerUtr}).`
      : note?.trim()
        ? `UPI payment rejected: ${note.trim()}`
        : 'Admin marked UPI payment as failed.';

    const updated: Order = {
      ...existing,
      status: nextOrderStatus,
      payment: {
        ...existing.payment,
        status: nextPaymentStatus,
        verifiedAt: now,
        verificationNote: note?.trim() || undefined,
        updatedAt: now,
      },
      trackingEvents: [
        ...existing.trackingEvents,
        {
          id: generateId('te'),
          status: nextOrderStatus,
          title: eventTitle,
          description: eventDesc,
          timestamp: now,
          note: note?.trim() || undefined,
        },
      ],
      updatedAt: now,
    };

    orders[index] = updated;
    writeStorage(STORAGE_KEYS.ORDERS, orders);
    dispatchOrdersUpdatedEvent();
    return updated;
  },

  async verifyCodAdvance({ orderId, approved, note }) {
    const orders = loadMigratedOrders();
    const index = orders.findIndex((o) => o.id === orderId);
    if (index === -1) return null;

    const existing = orders[index];
    if (existing.payment.method !== 'cod') {
      throw new Error('COD advance verification applies only to COD orders.');
    }

    if (approved && !existing.payment.customerUtr?.trim()) {
      throw new Error('Cannot verify 50% COD advance before a customer UTR is submitted.');
    }

    const now = new Date().toISOString();
    const nextPaymentStatus = approved ? 'cod_pending' : 'failed';
    const nextOrderStatus = approved
      ? existing.status
      : existing.status === 'order_placed'
        ? 'payment_failed'
        : existing.status;

    const updated: Order = {
      ...existing,
      status: nextOrderStatus,
      payment: {
        ...existing.payment,
        status: nextPaymentStatus,
        advancePaid: approved,
        advancePaidAt: approved ? now : undefined,
        verificationNote: note?.trim() || undefined,
        updatedAt: now,
      },
      trackingEvents: [
        ...existing.trackingEvents,
        {
          id: generateId('te'),
          status: nextOrderStatus,
          title: approved ? '50% COD Advance Verified' : '50% COD Advance Rejected',
          description: approved
            ? `Admin verified 50% advance (UTR: ${existing.payment.customerUtr}). Order can proceed to transport; remaining 50% due on delivery.`
            : note?.trim()
              ? `50% COD advance rejected: ${note.trim()}`
              : 'Admin marked 50% COD advance payment as failed.',
          timestamp: now,
          note: note?.trim() || undefined,
        },
      ],
      updatedAt: now,
    };

    orders[index] = updated;
    writeStorage(STORAGE_KEYS.ORDERS, orders);
    dispatchOrdersUpdatedEvent();
    return updated;
  },

  async confirmCodCollected({ orderId, note }) {
    const orders = loadMigratedOrders();
    const index = orders.findIndex((o) => o.id === orderId);
    if (index === -1) return null;

    const existing = orders[index];
    if (existing.payment.method !== 'cod') {
      throw new Error('Cash collection confirmation applies only to COD orders.');
    }

    const now = new Date().toISOString();
    const updated: Order = {
      ...existing,
      payment: {
        ...existing.payment,
        status: 'paid',
        advancePaid: true,
        verifiedAt: now,
        verificationNote: note?.trim() || 'Remaining 50% COD balance collected upon delivery.',
        updatedAt: now,
      },
      trackingEvents: [
        ...existing.trackingEvents,
        {
          id: generateId('te'),
          status: existing.status,
          title: 'Remaining 50% COD Balance Collected',
          description:
            note?.trim() ||
            'Admin confirmed remaining 50% Cash on Delivery balance collected. Full payment completed.',
          timestamp: now,
        },
      ],
      updatedAt: now,
    };

    orders[index] = updated;
    writeStorage(STORAGE_KEYS.ORDERS, orders);
    dispatchOrdersUpdatedEvent();
    return updated;
  },

  async confirmRefund({ orderId, note }) {
    const orders = loadMigratedOrders();
    const index = orders.findIndex((o) => o.id === orderId);
    if (index === -1) return null;

    const existing = orders[index];
    if (existing.payment.status !== 'paid') {
      throw new Error('Only paid orders can be marked as refunded.');
    }

    const now = new Date().toISOString();
    const updated: Order = {
      ...existing,
      payment: {
        ...existing.payment,
        status: 'refunded',
        verificationNote: note?.trim() || 'Refund confirmed by admin.',
        updatedAt: now,
      },
      trackingEvents: [
        ...existing.trackingEvents,
        {
          id: generateId('te'),
          status: existing.status,
          title: 'Refund Confirmed',
          description: note?.trim() || 'Admin confirmed refund completion.',
          timestamp: now,
        },
      ],
      updatedAt: now,
    };

    orders[index] = updated;
    writeStorage(STORAGE_KEYS.ORDERS, orders);
    dispatchOrdersUpdatedEvent();
    return updated;
  },
};

export const mockReviewRepository: ReviewRepository = {
  async listAll() {
    const reviews = readStorage<Review[]>(STORAGE_KEYS.REVIEWS, SEED_REVIEWS);
    return [...reviews].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  async listApprovedByProduct(productId) {
    const reviews = readStorage<Review[]>(STORAGE_KEYS.REVIEWS, SEED_REVIEWS);
    return reviews
      .filter((r) => r.productId === productId && r.status === 'approved')
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  async listRecentApproved(limit = 6) {
    const reviews = readStorage<Review[]>(STORAGE_KEYS.REVIEWS, SEED_REVIEWS);
    return reviews
      .filter((r) => r.status === 'approved')
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, limit);
  },

  async submit(input) {
    const reviews = readStorage<Review[]>(STORAGE_KEYS.REVIEWS, SEED_REVIEWS);
    const orders = loadMigratedOrders();
    const now = new Date().toISOString();

    let isVerifiedPurchase = false;
    if (input.orderNumber?.trim()) {
      const normalizedOrderNum = input.orderNumber.trim().toUpperCase();
      const matchedOrder = orders.find(
        (o) =>
          o.orderNumber.toUpperCase() === normalizedOrderNum &&
          o.items.some((item) => item.productId === input.productId)
      );
      isVerifiedPurchase = Boolean(matchedOrder);
    }

    const review: Review = {
      id: generateId('rev'),
      productId: input.productId,
      productName: input.productName,
      authorName: input.authorName.trim(),
      authorEmail: input.authorEmail?.trim() || undefined,
      orderNumber: input.orderNumber?.trim().toUpperCase() || undefined,
      isVerifiedPurchase,
      rating: input.rating,
      title: input.title.trim(),
      comment: input.comment.trim(),
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };

    reviews.unshift(review);
    writeStorage(STORAGE_KEYS.REVIEWS, reviews);
    return review;
  },

  async moderate(input) {
    const reviews = readStorage<Review[]>(STORAGE_KEYS.REVIEWS, SEED_REVIEWS);
    const index = reviews.findIndex((r) => r.id === input.reviewId);
    if (index === -1) return null;

    const updated: Review = {
      ...reviews[index],
      status: input.status,
      adminResponse:
        input.adminResponse !== undefined
          ? input.adminResponse.trim() || undefined
          : reviews[index].adminResponse,
      updatedAt: new Date().toISOString(),
    };

    reviews[index] = updated;
    writeStorage(STORAGE_KEYS.REVIEWS, reviews);
    return updated;
  },
};

export const mockSettingsRepository: SettingsRepository = {
  async get() {
    const stored = readStorage<Partial<StoreSettings>>(STORAGE_KEYS.SETTINGS, SEED_SETTINGS);
    return {
      ...SEED_SETTINGS,
      ...stored,
      upiEnabled: stored.upiEnabled ?? SEED_SETTINGS.upiEnabled,
      upiId: stored.upiId ?? SEED_SETTINGS.upiId,
      upiPayeeName: stored.upiPayeeName ?? SEED_SETTINGS.upiPayeeName,
    };
  },

  async update(settings) {
    const updated: StoreSettings = {
      ...settings,
      updatedAt: new Date().toISOString(),
    };
    writeStorage(STORAGE_KEYS.SETTINGS, updated);
    return updated;
  },
};

export const mockNotificationRepository: NotificationRepository = {
  async list() {
    const items = loadMigratedNotifications();
    return [...items].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  async listByOrder(orderId) {
    const items = await this.list();
    return items.filter((n) => n.orderId === orderId);
  },

  async add(record) {
    const items = loadMigratedNotifications();
    const entry: NotificationRecord = {
      ...record,
      id: generateId('notif'),
      createdAt: new Date().toISOString(),
    };
    items.unshift(entry);
    writeStorage(STORAGE_KEYS.NOTIFICATIONS, items);
    return entry;
  },
};

export const mockPaymentService: PaymentService = {
  async processDemoPayment({ method, amountMinor, currency, simulateFailure }) {
    await new Promise((resolve) => setTimeout(resolve, 350));
    const now = new Date().toISOString();

    if (method === 'cod') {
      const advanceAmountMinor = Math.round(amountMinor / 2);
      const remainingAmountMinor = amountMinor - advanceAmountMinor;
      return {
        id: generateId('pay'),
        method: 'cod',
        status: 'cod_pending',
        amountMinor,
        advanceAmountMinor,
        remainingAmountMinor,
        advancePaid: false,
        currency,
        provider: 'COD (50% Advance + 50% on Delivery)',
        transactionRef: `COD-${Date.now().toString().slice(-6)}`,
        isSimulated: true,
        createdAt: now,
        updatedAt: now,
      };
    }

    if (method === 'upi_qr') {
      return {
        id: generateId('pay'),
        method: 'upi_qr',
        status: 'pending',
        amountMinor,
        currency,
        provider: 'UPI QR (Manual Verification)',
        transactionRef: `UPI-${Date.now().toString().slice(-8)}`,
        isSimulated: true,
        createdAt: now,
        updatedAt: now,
      };
    }

    if (simulateFailure) {
      return {
        id: generateId('pay'),
        method: 'simulated_online',
        status: 'failed',
        amountMinor,
        currency,
        provider: 'Simulated Online Gateway',
        transactionRef: `SIM-FAIL-${Date.now().toString().slice(-6)}`,
        isSimulated: true,
        createdAt: now,
        updatedAt: now,
      };
    }

    return {
      id: generateId('pay'),
      method: 'simulated_online',
      status: 'paid',
      amountMinor,
      currency,
      provider: 'Simulated Online Gateway',
      transactionRef: `SIM-TXN-${Date.now().toString().slice(-6)}`,
      isSimulated: true,
      createdAt: now,
      updatedAt: now,
    };
  },
};

export const mockEmailService: EmailService = {
  async sendSimulatedOrderNotification({ order, type, customMessage }) {
    const statusLabel = getOrderStatusLabel(order.status);
    const subjectMap: Record<typeof type, string> = {
      order_confirmation: `Order Confirmation: ${order.orderNumber} (Simulated)`,
      payment_result: `Payment Update (${order.payment.status.toUpperCase()}): ${order.orderNumber} (Simulated)`,
      status_update: `Order ${statusLabel}: ${order.orderNumber} (Simulated)`,
      shipping: `Shipping Update: ${order.orderNumber} (Simulated)`,
      delivery: `Delivered: ${order.orderNumber} (Simulated)`,
    };

    const bodyPreview =
      customMessage ??
      `Simulated email for ${order.customer.fullName}: order ${order.orderNumber} is currently "${statusLabel}".`;

    return mockNotificationRepository.add({
      orderId: order.id,
      orderNumber: order.orderNumber,
      recipientEmail: order.customer.email,
      type,
      subject: subjectMap[type],
      bodyPreview,
      isSimulated: true,
    });
  },
};

export const mockMediaService: MediaService = {
  async validateAndPreviewImage(file, order, alt) {
    if (!ALLOWED_IMAGE_MIME.includes(file.type)) {
      throw new Error('Only JPG, PNG, and WebP images are supported.');
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      throw new Error('Image size must be 5 MB or less.');
    }

    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ''));
      reader.onerror = () => reject(new Error('Failed to read image file.'));
      reader.readAsDataURL(file);
    });

    return {
      id: generateId('img'),
      url: dataUrl,
      alt: alt.trim() || file.name.replace(/\.[^.]+$/, ''),
      order,
      fileName: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
    };
  },
};

export function resetAllDemoData(): void {
  clearAllDemoStorage();
}
