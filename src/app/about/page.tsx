import type { Metadata } from 'next';
import { PolicyPageLayout } from '@/components/storefront/PolicyPageLayout';
import { PillLink } from '@/components/ui/PillButton';

export const metadata: Metadata = {
  title: 'About Our Workshop',
  description:
    'Learn how Mattress Maker Store crafts made-to-order mattresses directly in our workshop.',
};

export default function AboutPage() {
  return (
    <PolicyPageLayout
      eyebrow="Our Story"
      title="Crafted Directly by the Manufacturer"
      subtitle="Transparent materials, custom sizing, and zero retail middlemen."
    >
      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#0E0E11]">Why We Build to Order</h2>
        <p>
          Most mattresses sit compressed in distribution warehouses for months before reaching a
          showroom. At Mattress Maker Store, we assemble each mattress only after your order is
          confirmed—allowing you to choose the exact core material, comfort layering, firmness,
          and dimensions your bed frame requires.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#0E0E11]">Material Transparency</h2>
        <p>
          Whether you select high-density rubberized coconut coir, open-cell memory foam, natural
          pin-core latex, or tempered pocket springs, every specification is listed clearly on the
          product page and recorded in your order snapshot.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-[#0E0E11]">Track Every Production Stage</h2>
        <p>
          Because we run our own workshop, you can follow your mattress from Order Confirmed and In
          Production through Quality Check, Ready to Ship, and Delivery.
        </p>
      </section>

      <div className="pt-2">
        <PillLink href="/shop" variant="dark" withArrowBadge>
          Explore Mattresses
        </PillLink>
      </div>
    </PolicyPageLayout>
  );
}
