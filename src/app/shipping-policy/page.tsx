import type { Metadata } from 'next';
import { PolicyPageLayout } from '@/components/storefront/PolicyPageLayout';

export const metadata: Metadata = {
  title: 'Shipping & Delivery Policy',
};

export default function ShippingPolicyPage() {
  return (
    <PolicyPageLayout
      eyebrow="Store Policies"
      title="Shipping & Delivery Policy (Placeholder)"
      subtitle="Editable placeholder terms for made-to-order manufacturing and dispatch."
    >
      <section className="space-y-2">
        <h2 className="text-base font-bold text-[#1B2421]">1. Manufacturing Lead Time</h2>
        <p>
          Standard-sized mattresses typically take 4–7 business days to assemble, inspect, and
          package in our workshop. Custom-sized dimensions may require an additional 2–3 business
          days.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-base font-bold text-[#1B2421]">2. Shipping Charges</h2>
        <p>
          Shipping rates and free-shipping thresholds are configured in Store Settings and
          displayed transparently in your cart and checkout summary before order placement.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-base font-bold text-[#1B2421]">3. Tracking Your Delivery</h2>
        <p>
          Every order receives a unique order number. Use the Track Order page with your order
          number and checkout email or phone number to view live production and delivery progress.
        </p>
      </section>
    </PolicyPageLayout>
  );
}
