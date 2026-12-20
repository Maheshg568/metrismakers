/**
 * LocalStorage persistence helper for the frontend-first demo.
 *
 * IMPORTANT DEMO LIMITATIONS:
 * - LocalStorage is NOT a production database.
 * - Demo orders, products, reviews, and settings are visible only in the same browser.
 * - Do NOT enter real customer personal information or payment credentials.
 * - Production deployment requires authenticated backend APIs and a persistent database.
 */

export const STORAGE_KEYS = {
  PRODUCTS: 'mms_demo_products_v2',
  ORDERS: 'mms_demo_orders_v2',
  LEGACY_ORDERS: 'mms_demo_orders_v1',
  REVIEWS: 'mms_demo_reviews_v2',
  SETTINGS: 'mms_demo_settings_v1',
  NOTIFICATIONS: 'mms_demo_notifications_v2',
  CART: 'mms_demo_cart_v1',
} as const;

export const ORDERS_UPDATED_EVENT = 'mms-orders-updated';

const memoryFallback = new Map<string, string>();

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function dispatchOrdersUpdatedEvent(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(ORDERS_UPDATED_EVENT));
}

export function readStorage<T>(key: string, seedValue: T): T {
  if (!isBrowser()) {
    const mem = memoryFallback.get(key);
    if (!mem) {
      memoryFallback.set(key, JSON.stringify(seedValue));
      return structuredClone(seedValue);
    }
    return JSON.parse(mem) as T;
  }

  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      window.localStorage.setItem(key, JSON.stringify(seedValue));
      return structuredClone(seedValue);
    }
    return JSON.parse(raw) as T;
  } catch {
    return structuredClone(seedValue);
  }
}

export function readRawStorage<T>(key: string): T | null {
  if (!isBrowser()) {
    const mem = memoryFallback.get(key);
    return mem ? (JSON.parse(mem) as T) : null;
  }
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function writeStorage<T>(key: string, value: T): void {
  const serialized = JSON.stringify(value);
  if (!isBrowser()) {
    memoryFallback.set(key, serialized);
    return;
  }

  try {
    window.localStorage.setItem(key, serialized);
  } catch (err) {
    console.warn(`[DemoStorage] Failed to write key "${key}":`, err);
  }
}

export function clearAllDemoStorage(): void {
  memoryFallback.clear();
  if (!isBrowser()) return;
  Object.values(STORAGE_KEYS).forEach((key) => {
    window.localStorage.removeItem(key);
  });
  dispatchOrdersUpdatedEvent();
}
