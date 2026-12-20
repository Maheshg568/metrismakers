import { describe, expect, it } from 'vitest';
import { SEED_ORDERS } from '@/data/seed';
import {
  maskAddressForTracking,
  verifyOrderTrackingCredentials,
} from '../tracking-utils';

describe('tracking-utils', () => {
  const sampleOrder = SEED_ORDERS[0]; // MMS-2026-1001, ananya.sharma@example.com, 9876501234

  it('matches order number with case-insensitive email', () => {
    expect(
      verifyOrderTrackingCredentials(
        sampleOrder,
        'mms-2026-1001',
        'ANANYA.SHARMA@EXAMPLE.COM'
      )
    ).toBe(true);
  });

  it('matches order number with phone number including country prefix', () => {
    expect(
      verifyOrderTrackingCredentials(sampleOrder, 'MMS-2026-1001', '+91 98765-01234')
    ).toBe(true);
  });

  it('rejects valid order number when contact does not match', () => {
    expect(
      verifyOrderTrackingCredentials(sampleOrder, 'MMS-2026-1001', 'wrong@example.com')
    ).toBe(false);
    expect(
      verifyOrderTrackingCredentials(sampleOrder, 'MMS-2026-1001', '9999999999')
    ).toBe(false);
  });

  it('masks street address line for privacy-conscious tracking display', () => {
    const masked = maskAddressForTracking(sampleOrder.customer.address);
    expect(masked).toContain('••••');
    expect(masked).toContain('Bengaluru');
    expect(masked).not.toContain('Indiranagar');
  });
});
