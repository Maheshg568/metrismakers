'use client';

import React, { useState } from 'react';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { PolicyPageLayout } from '@/components/storefront/PolicyPageLayout';
import { useStoreSettings } from '@/features/settings/settings-context';

export default function ContactPage() {
  const { settings } = useStoreSettings();
  const [submitted, setSubmitted] = useState(false);

  return (
    <PolicyPageLayout
      eyebrow="Contact & Showroom"
      title="Talk to Our Workshop Team"
      subtitle="Questions about custom sizing, firmness, or an active order? Reach out below."
    >
      <div className="grid gap-8 md:grid-cols-2">
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-[#0E0E11]">Factory & Showroom Details</h2>
          <div className="space-y-3 text-sm text-[#424650]">
            <p className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#1463FF]" />
              <span>{settings.factoryAddress}</span>
            </p>
            <p className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-[#1463FF]" />
              <span>{settings.supportPhone}</span>
            </p>
            <p className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 shrink-0 text-[#1463FF]" />
              <span>{settings.supportEmail}</span>
            </p>
            <p className="flex items-start gap-2.5">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#1463FF]" />
              <span>{settings.showroomHours}</span>
            </p>
          </div>
          <p className="rounded-2xl border border-black/8 bg-white p-3.5 text-xs text-[#5A5F6A]">
            Placeholder contact information configured in Admin Settings.
          </p>
        </div>

        <div>
          {submitted ? (
            <div className="rounded-2xl border border-[#10B981]/30 bg-white p-5">
              <h3 className="text-base font-bold text-[#0E0E11]">Demo Inquiry Recorded</h3>
              <p className="mt-1 text-sm text-[#5A5F6A]">
                In this frontend demo, contact forms are simulated locally and do not send an
                external email.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="mt-4 rounded-full bg-[#0E0E11] px-4 py-2 text-xs font-semibold text-white"
              >
                Send Another Note
              </button>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSubmitted(true);
              }}
              className="space-y-4"
            >
              <div>
                <label htmlFor="contact-name" className="block text-xs font-semibold text-[#0E0E11]">
                  Your Name
                </label>
                <input
                  id="contact-name"
                  required
                  type="text"
                  className="mt-1 w-full rounded-xl border border-black/12 bg-white px-3.5 py-2.5 text-sm"
                  placeholder="Enter your name"
                />
              </div>
              <div>
                <label htmlFor="contact-email" className="block text-xs font-semibold text-[#0E0E11]">
                  Email Address
                </label>
                <input
                  id="contact-email"
                  required
                  type="email"
                  className="mt-1 w-full rounded-xl border border-black/12 bg-white px-3.5 py-2.5 text-sm"
                  placeholder="you@example.com"
                />
              </div>
              <div>
                <label htmlFor="contact-msg" className="block text-xs font-semibold text-[#0E0E11]">
                  Message
                </label>
                <textarea
                  id="contact-msg"
                  required
                  rows={4}
                  className="mt-1 w-full rounded-xl border border-black/12 bg-white px-3.5 py-2.5 text-sm"
                  placeholder="Ask about custom dimensions, materials, or an existing order..."
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-full bg-[#0E0E11] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1463FF]"
              >
                Send Message (Demo)
              </button>
            </form>
          )}
        </div>
      </div>
    </PolicyPageLayout>
  );
}
