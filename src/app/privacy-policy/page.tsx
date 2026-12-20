import type { Metadata } from 'next';
import { PolicyPageLayout } from '@/components/storefront/PolicyPageLayout';

export const metadata: Metadata = {
  title: 'Privacy Policy',
};

export default function PrivacyPolicyPage() {
  return (
    <PolicyPageLayout
      eyebrow="Store Policies"
      title="Privacy Policy (Demo Placeholder)"
      subtitle="Editable placeholder policy describing how guest order details are handled."
    >
      <section className="space-y-2">
        <h2 className="text-base font-bold text-[#1B2421]">1. Demo Mode Notice</h2>
        <p>
          This application is currently running in frontend-only demo mode. Order details, cart
          items, and submitted reviews are stored locally in your browser’s storage and are not
          transmitted to a production server. Please do not enter sensitive real-world personal
          or payment data.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-base font-bold text-[#1B2421]">2. Guest Checkout Information</h2>
        <p>
          When deployed with a production backend, customer name, email, phone number, and
          delivery address are collected solely to manufacture, dispatch, and provide order
          tracking updates without requiring customer account registration.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-base font-bold text-[#1B2421]">3. Review Email Privacy</h2>
        <p>
          Optional email addresses submitted with product reviews are used only for purchase
          verification and moderation, and are never displayed publicly on the storefront.
        </p>
      </section>
    </PolicyPageLayout>
  );
}
