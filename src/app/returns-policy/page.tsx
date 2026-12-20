import type { Metadata } from 'next';
import { PolicyPageLayout } from '@/components/storefront/PolicyPageLayout';

export const metadata: Metadata = {
  title: 'Returns & Warranty Policy',
};

export default function ReturnsPolicyPage() {
  return (
    <PolicyPageLayout
      eyebrow="Store Policies"
      title="Returns & Warranty Policy (Placeholder)"
      subtitle="Editable placeholder terms for trial, returns, and manufacturer warranty."
    >
      <section className="space-y-2">
        <h2 className="text-base font-bold text-[#1B2421]">1. Manufacturing Defects & Transit Damage</h2>
        <p>
          Every mattress undergoes a Quality Check before dispatch. If a mattress arrives with a
          manufacturing defect or transit damage, please contact our workshop support team within
          48 hours of delivery with your order number.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-base font-bold text-[#1B2421]">2. Custom Size Orders</h2>
        <p>
          Because custom-dimension mattresses are cut and quilted to your exact bed frame
          measurements, please verify your width and length measurements carefully before
          completing checkout.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-base font-bold text-[#1B2421]">3. Manufacturer Warranty</h2>
        <p>
          Warranty coverage duration is listed on each mattress’s product detail page and covers
          core sagging or structural defects under normal domestic use.
        </p>
      </section>
    </PolicyPageLayout>
  );
}
