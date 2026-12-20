'use client';

import React, { useState } from 'react';
import { RotateCcw, Save, QrCode, AlertTriangle } from 'lucide-react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { isValidUpiId, isUpiAvailable } from '@/features/payments/upi';
import { useStoreSettings } from '@/features/settings/settings-context';
import { majorToMinor, minorToMajor } from '@/lib/currency';
import { resetAllDemoData } from '@/services';
import type { StoreSettings } from '@/types/domain';

export default function AdminSettingsPage() {
  const { settings, updateSettings, refreshSettings } = useStoreSettings();
  return (
    <AdminSettingsForm
      key={settings.updatedAt}
      settings={settings}
      updateSettings={updateSettings}
      refreshSettings={refreshSettings}
    />
  );
}

function AdminSettingsForm({
  settings,
  updateSettings,
  refreshSettings,
}: {
  settings: StoreSettings;
  updateSettings: (next: StoreSettings) => Promise<void>;
  refreshSettings: () => Promise<void>;
}) {
  const [draft, setDraft] = useState<StoreSettings>(settings);
  const [shippingMajor, setShippingMajor] = useState(
    String(minorToMajor(settings.shippingFlatMinor))
  );
  const [freeThresholdMajor, setFreeThresholdMajor] = useState(
    String(minorToMajor(settings.freeShippingThresholdMinor))
  );
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);

  const upiTrimmed = draft.upiId.trim();
  const payeeTrimmed = draft.upiPayeeName.trim();
  const upiStatus = isUpiAvailable({
    currency: draft.currency,
    upiEnabled: draft.upiEnabled,
    upiId: upiTrimmed,
    upiPayeeName: payeeTrimmed,
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorNotice(null);

    if (draft.upiEnabled) {
      if (!upiTrimmed || !isValidUpiId(upiTrimmed)) {
        setErrorNotice(
          'Enter a valid merchant UPI ID / VPA (for example, merchant@okaxis) before enabling UPI QR payment.'
        );
        return;
      }
      if (!payeeTrimmed) {
        setErrorNotice('Enter a UPI Payee / Merchant Name before enabling UPI QR payment.');
        return;
      }
    }

    const updated: StoreSettings = {
      ...draft,
      upiId: upiTrimmed,
      upiPayeeName: payeeTrimmed,
      shippingFlatMinor: majorToMinor(Number(shippingMajor) || 0),
      freeShippingThresholdMinor: majorToMinor(Number(freeThresholdMajor) || 0),
    };
    await updateSettings(updated);
    setSavedNotice('Store settings saved to local demo storage.');
    setTimeout(() => setSavedNotice(null), 3000);
  };

  const handleResetDemo = async () => {
    if (
      !window.confirm(
        'Reset all demo products, orders, reviews, cart, and settings back to initial seed data?'
      )
    ) {
      return;
    }
    resetAllDemoData();
    await refreshSettings();
    window.location.reload();
  };

  return (
    <AdminLayout
      title="Store Settings"
      subtitle="Configure currency, locale, shipping, tax, Cash on Delivery, and demo templates."
      actions={
        <button
          type="button"
          onClick={handleResetDemo}
          className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset Demo Data</span>
        </button>
      }
    >
      {savedNotice && (
        <div role="status" className="rounded-xl border border-[#B8D1C4] bg-[#EDF5F0] p-3 text-xs font-semibold text-[#1B3630]">
          {savedNotice}
        </div>
      )}
      {errorNotice && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
          {errorNotice}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6 text-xs">
        <section className="rounded-2xl border border-[#E2DDD2] bg-white p-6 space-y-4">
          <h2 className="text-base font-bold text-[#1B2421]">Business & Showroom Details</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block font-semibold">Store Name</label>
              <input
                type="text"
                value={draft.storeName}
                onChange={(e) => setDraft({ ...draft, storeName: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#E2DDD2] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block font-semibold">Tagline</label>
              <input
                type="text"
                value={draft.tagline}
                onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#E2DDD2] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block font-semibold">Support Email</label>
              <input
                type="email"
                value={draft.supportEmail}
                onChange={(e) => setDraft({ ...draft, supportEmail: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#E2DDD2] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block font-semibold">Support Phone</label>
              <input
                type="text"
                value={draft.supportPhone}
                onChange={(e) => setDraft({ ...draft, supportPhone: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#E2DDD2] px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold">Factory / Showroom Address</label>
              <input
                type="text"
                value={draft.factoryAddress}
                onChange={(e) => setDraft({ ...draft, factoryAddress: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#E2DDD2] px-3 py-2 text-sm"
              />
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-[#E2DDD2] bg-white p-6 space-y-4">
          <h2 className="text-base font-bold text-[#1B2421]">Currency, Shipping & Checkout</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block font-semibold">Currency Code</label>
              <select
                value={draft.currency}
                onChange={(e) => setDraft({ ...draft, currency: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#E2DDD2] px-3 py-2 text-sm"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold">Locale</label>
              <select
                value={draft.locale}
                onChange={(e) => setDraft({ ...draft, locale: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#E2DDD2] px-3 py-2 text-sm"
              >
                <option value="en-IN">en-IN</option>
                <option value="en-US">en-US</option>
                <option value="en-GB">en-GB</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold">Flat Shipping ({draft.currency})</label>
              <input
                type="number"
                value={shippingMajor}
                onChange={(e) => setShippingMajor(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E2DDD2] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block font-semibold">Free Shipping Over ({draft.currency})</label>
              <input
                type="number"
                value={freeThresholdMajor}
                onChange={(e) => setFreeThresholdMajor(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E2DDD2] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block font-semibold">Tax Rate (%)</label>
              <input
                type="number"
                min={0}
                max={30}
                value={draft.taxRatePercent}
                onChange={(e) =>
                  setDraft({ ...draft, taxRatePercent: Math.max(0, Number(e.target.value) || 0) })
                }
                className="mt-1 w-full rounded-lg border border-[#E2DDD2] px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2 flex items-end pb-2">
              <label className="inline-flex items-center gap-2 font-semibold text-sm">
                <input
                  type="checkbox"
                  checked={draft.codEnabled}
                  onChange={(e) => setDraft({ ...draft, codEnabled: e.target.checked })}
                  className="h-4 w-4 accent-[#1B3630]"
                />
                <span>Enable Cash on Delivery (COD) in Guest Checkout</span>
              </label>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-[#E2DDD2] bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <QrCode className="h-4 w-4 text-[#1463FF]" />
              <h2 className="text-base font-bold text-[#1B2421]">
                Dynamic UPI QR Payment Configuration
              </h2>
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                upiStatus.available
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border border-amber-200'
              }`}
            >
              {upiStatus.available ? 'Active at Checkout' : 'Disabled at Checkout'}
            </span>
          </div>

          <p className="text-xs text-[#6B7280]">
            Configure your real merchant UPI ID (VPA) and payee name. Customers will see a dynamic
            QR code with the exact order grand total in INR and submit their UTR for manual admin
            verification. No secret gateway keys are stored in the frontend.
          </p>

          {draft.currency !== 'INR' && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <span>
                UPI QR payments are only available when store currency is set to{' '}
                <strong>INR</strong>. Current currency: <strong>{draft.currency}</strong>.
              </span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="inline-flex items-center gap-2 font-semibold text-sm">
                <input
                  type="checkbox"
                  checked={draft.upiEnabled}
                  onChange={(e) => {
                    setErrorNotice(null);
                    setDraft({ ...draft, upiEnabled: e.target.checked });
                  }}
                  className="h-4 w-4 accent-[#1463FF]"
                />
                <span>Enable Dynamic UPI QR Payment in Guest Checkout</span>
              </label>
            </div>
            <div>
              <label htmlFor="upiId" className="block font-semibold">
                Merchant UPI ID / VPA
              </label>
              <input
                id="upiId"
                type="text"
                placeholder="e.g. yourstore@okhdfcbank"
                value={draft.upiId}
                onChange={(e) => {
                  setErrorNotice(null);
                  setDraft({ ...draft, upiId: e.target.value });
                }}
                className="mt-1 w-full rounded-lg border border-[#E2DDD2] px-3 py-2 text-sm"
              />
              {upiTrimmed && !isValidUpiId(upiTrimmed) && (
                <p className="mt-1 text-[11px] font-medium text-red-600">
                  Invalid VPA format. Expected format like name@bankhandle.
                </p>
              )}
            </div>
            <div>
              <label htmlFor="upiPayeeName" className="block font-semibold">
                UPI Payee / Merchant Name
              </label>
              <input
                id="upiPayeeName"
                type="text"
                placeholder="e.g. Mattress Maker Store"
                value={draft.upiPayeeName}
                onChange={(e) => {
                  setErrorNotice(null);
                  setDraft({ ...draft, upiPayeeName: e.target.value });
                }}
                className="mt-1 w-full rounded-lg border border-[#E2DDD2] px-3 py-2 text-sm"
              />
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-[#E2DDD2] bg-white p-6 space-y-4">
          <h2 className="text-base font-bold text-[#1B2421]">
            Payment & Notification Placeholders (Demo)
          </h2>
          <div>
            <label className="block font-semibold">Payment Provider Label</label>
            <input
              type="text"
              value={draft.paymentProviderName}
              onChange={(e) => setDraft({ ...draft, paymentProviderName: e.target.value })}
              className="mt-1 w-full rounded-lg border border-[#E2DDD2] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block font-semibold">Order Confirmation Email Template</label>
            <textarea
              rows={2}
              value={draft.emailConfirmationTemplate}
              onChange={(e) =>
                setDraft({ ...draft, emailConfirmationTemplate: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-[#E2DDD2] px-3 py-2 text-sm"
            />
          </div>
        </section>

        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-full bg-[#0E0E11] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1463FF]"
        >
          <Save className="h-4 w-4" />
          <span>Save Settings</span>
        </button>
      </form>
    </AdminLayout>
  );
}
