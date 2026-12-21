import type {
  Address,
  Order,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from '@/types/domain';

export const ORDER_LIFECYCLE_STEPS: {
  status: OrderStatus;
  label: string;
  description: string;
}[] = [
  {
    status: 'order_placed',
    label: 'Order Placed',
    description: 'Order received and queued for factory verification.',
  },
  {
    status: 'order_confirmed',
    label: 'Order Confirmed',
    description: 'Specifications verified and material allocated.',
  },
  {
    status: 'in_production',
    label: 'In Production',
    description: 'Mattress core cutting, layering, and quilting in progress.',
  },
  {
    status: 'quality_check',
    label: 'Quality Check',
    description: 'Dimensions, stitching, and firmness inspected.',
  },
  {
    status: 'ready_to_ship',
    label: 'Ready to Ship',
    description: 'Protective packaging complete and staged for dispatch.',
  },
  {
    status: 'out_for_delivery',
    label: 'Out for Delivery',
    description: 'Dispatched with courier or workshop delivery van.',
  },
  {
    status: 'delivered',
    label: 'Delivered',
    description: 'Delivered to customer address.',
  },
];

export const ALL_ORDER_STATUSES: { status: OrderStatus; label: string }[] = [
  ...ORDER_LIFECYCLE_STEPS.map((s) => ({ status: s.status, label: s.label })),
  { status: 'delayed_exception', label: 'Delayed / Exception' },
  { status: 'payment_failed', label: 'Payment Failed' },
  { status: 'cancelled', label: 'Cancelled' },
];

export function getOrderStatusLabel(status: OrderStatus): string {
  return ALL_ORDER_STATUSES.find((s) => s.status === status)?.label ?? status;
}

export function getPaymentStatusLabel(status: PaymentStatus): string {
  switch (status) {
    case 'pending':
      return 'Payment Pending';
    case 'verification_pending':
      return 'Payment Pending Verification';
    case 'paid':
      return 'Paid';
    case 'failed':
      return 'Payment Failed';
    case 'refunded':
      return 'Refunded';
    case 'cod_pending':
      return 'COD Pending';
    default:
      return status;
  }
}

export function getPaymentMethodLabel(method: PaymentMethod): string {
  switch (method) {
    case 'upi_qr':
      return 'UPI QR Payment';
    case 'cod':
      return 'Cash on Delivery (50% Advance + 50% on Delivery)';
    case 'simulated_online':
      return 'Online Payment (Demo)';
    default:
      return method;
  }
}

const FORWARD_SEQUENCE: OrderStatus[] = ORDER_LIFECYCLE_STEPS.map((s) => s.status);

/**
 * Returns the list of valid next OrderStatus values for a given order,
 * enforcing forward-only progression, UPI payment verification gating,
 * and terminal state rules.
 */
export function getAllowedNextStatuses(order: Order): OrderStatus[] {
  const current = order.status;

  // Terminal states cannot transition further
  if (current === 'delivered' || current === 'cancelled') {
    return [current];
  }

  if (current === 'payment_failed') {
    return ['payment_failed', 'cancelled'];
  }

  // Delayed / Exception can resume to previousActiveStatus (or order_placed) or be cancelled
  if (current === 'delayed_exception') {
    const resumeTarget = order.previousActiveStatus ?? 'order_placed';
    const allowed: OrderStatus[] = ['delayed_exception'];
    if (!allowed.includes(resumeTarget)) {
      if (
        order.payment.method === 'upi_qr' &&
        order.payment.status !== 'paid' &&
        resumeTarget !== 'order_placed'
      ) {
        allowed.push('order_placed');
      } else {
        allowed.push(resumeTarget);
      }
    }
    allowed.push('cancelled');
    return allowed;
  }

  const idx = FORWARD_SEQUENCE.indexOf(current);
  const allowed: OrderStatus[] = [current];

  if (idx !== -1 && idx + 1 < FORWARD_SEQUENCE.length) {
    const nextStage = FORWARD_SEQUENCE[idx + 1];
    // For UPI orders, do not allow moving to order_confirmed or beyond unless payment is verified (paid)
    const upiBlocked =
      order.payment.method === 'upi_qr' &&
      order.payment.status !== 'paid' &&
      nextStage !== 'order_placed';
    // For 50%-advance COD orders, require 50% advance verification before confirming/transporting
    const codAdvanceBlocked =
      order.payment.method === 'cod' &&
      order.payment.advanceAmountMinor !== undefined &&
      !order.payment.advancePaid &&
      order.payment.status !== 'paid' &&
      nextStage !== 'order_placed';
    if (!upiBlocked && !codAdvanceBlocked) {
      allowed.push(nextStage);
    }
  }

  allowed.push('delayed_exception', 'cancelled');
  return allowed;
}

export function validateOrderStatusTransition(
  order: Order,
  nextStatus: OrderStatus,
  note?: string
): { valid: boolean; reason?: string } {
  const allowed = getAllowedNextStatuses(order);

  if (!allowed.includes(nextStatus)) {
    if (
      order.payment.method === 'upi_qr' &&
      order.payment.status !== 'paid' &&
      nextStatus === 'order_confirmed'
    ) {
      return {
        valid: false,
        reason:
          'Verify the customer’s UPI payment before confirming this order for manufacturing.',
      };
    }
    if (
      order.payment.method === 'cod' &&
      order.payment.advanceAmountMinor !== undefined &&
      !order.payment.advancePaid &&
      order.payment.status !== 'paid' &&
      nextStatus === 'order_confirmed'
    ) {
      return {
        valid: false,
        reason:
          'Verify the 50% COD advance payment before confirming this order for manufacturing and transport.',
      };
    }
    return {
      valid: false,
      reason: `Cannot move directly from "${getOrderStatusLabel(order.status)}" to "${getOrderStatusLabel(nextStatus)}".`,
    };
  }

  if (nextStatus === 'delayed_exception' && !note?.trim()) {
    return {
      valid: false,
      reason: 'An explanation note is required when marking an order as Delayed / Exception.',
    };
  }

  return { valid: true };
}

export function normalizePhoneDigits(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  // Match last 10 digits to tolerate +91 or leading 0 differences
  return digits.length > 10 ? digits.slice(-10) : digits;
}

/**
 * Verifies guest tracking credentials: requires BOTH a matching order number
 * AND matching email OR phone number used during checkout.
 */
export function verifyOrderTrackingCredentials(
  order: Order,
  orderNumberInput: string,
  contactInput: string
): boolean {
  const normalizedOrderNum = orderNumberInput.trim().toUpperCase();
  const normalizedContact = contactInput.trim().toLowerCase();

  if (!normalizedOrderNum || !normalizedContact) return false;
  if (order.orderNumber.toUpperCase() !== normalizedOrderNum) return false;

  const orderEmail = order.customer.email.trim().toLowerCase();
  if (normalizedContact === orderEmail) {
    return true;
  }

  const inputDigits = normalizePhoneDigits(contactInput);
  const orderDigits = normalizePhoneDigits(order.customer.phone);
  if (inputDigits.length >= 7 && inputDigits === orderDigits) {
    return true;
  }

  return false;
}

/**
 * Masks street-level address details for privacy-conscious guest tracking display.
 */
export function maskAddressForTracking(address: Address): string {
  const maskedLine1 =
    address.line1.length > 6 ? `${address.line1.slice(0, 4)}••••` : '••••';
  return `${maskedLine1}, ${address.city}, ${address.state} ${address.postalCode}, ${address.country}`;
}
