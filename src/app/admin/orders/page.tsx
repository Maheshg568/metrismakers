'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Mail,
  QrCode,
  Search,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { downloadOrderInvoicePdf } from '@/features/invoices/invoice-generator';
import {
  ALL_ORDER_STATUSES,
  getAllowedNextStatuses,
  getOrderStatusLabel,
  getPaymentMethodLabel,
  getPaymentStatusLabel,
  validateOrderStatusTransition,
} from '@/features/orders/tracking-utils';
import { useStoreSettings } from '@/features/settings/settings-context';
import { formatMinorCurrency } from '@/lib/currency';
import { formatDate, formatDateTime } from '@/lib/utils';
import {
  emailService,
  notificationRepository,
  orderRepository,
} from '@/services';
import { ORDERS_UPDATED_EVENT, STORAGE_KEYS } from '@/services/storage';
import type {
  NotificationRecord,
  Order,
  OrderStatus,
  PaymentStatus,
} from '@/types/domain';

export default function AdminOrdersPage() {
  const { settings } = useStoreSettings();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all');
  const [paymentFilter, setPaymentFilter] = useState<PaymentStatus | 'all'>('all');

  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [orderNotifications, setOrderNotifications] = useState<NotificationRecord[]>([]);

  const [nextStatus, setNextStatus] = useState<OrderStatus>('order_confirmed');
  const [nextDeliveryDate, setNextDeliveryDate] = useState('');
  const [courierName, setCourierName] = useState('');
  const [trackingRef, setTrackingRef] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [verificationNote, setVerificationNote] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadOrders = useCallback(async () => {
    try {
      const list = await orderRepository.list();
      setOrders(list);
      setSelectedOrder((prev) => {
        if (!prev) return null;
        return list.find((item) => item.id === prev.id) ?? prev;
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    const handleSync = () => {
      void loadOrders();
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEYS.ORDERS || e.key === null) {
        void loadOrders();
      }
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void loadOrders();
      }
    };

    window.addEventListener(ORDERS_UPDATED_EVENT, handleSync);
    window.addEventListener('storage', handleStorage);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener(ORDERS_UPDATED_EVENT, handleSync);
      window.removeEventListener('storage', handleStorage);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [loadOrders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (paymentFilter !== 'all' && o.payment.status !== paymentFilter) return false;
      if (q) {
        const hay =
          `${o.orderNumber} ${o.customer.fullName} ${o.customer.email} ${o.customer.phone}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, search, statusFilter, paymentFilter]);

  const openOrderDetail = async (order: Order) => {
    setSelectedOrder(order);
    setNextStatus(order.status);
    setNextDeliveryDate(order.estimatedDeliveryDate.slice(0, 10));
    setCourierName(order.courierName ?? '');
    setTrackingRef(order.trackingReference ?? '');
    setStatusNote('');
    setVerificationNote('');
    setActionError(null);
    setActionSuccess(null);
    const notifs = await notificationRepository.listByOrder(order.id);
    setOrderNotifications(notifs);
  };

  const handleUpdateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder || saving) return;
    setActionError(null);
    setActionSuccess(null);

    const validation = validateOrderStatusTransition(selectedOrder, nextStatus, statusNote);
    if (!validation.valid) {
      setActionError(validation.reason || 'Invalid status transition.');
      return;
    }

    setSaving(true);
    try {
      const isoDelivery = nextDeliveryDate
        ? new Date(`${nextDeliveryDate}T00:00:00.000Z`).toISOString()
        : selectedOrder.estimatedDeliveryDate;

      const updated = await orderRepository.updateStatus({
        orderId: selectedOrder.id,
        status: nextStatus,
        note: statusNote,
        estimatedDeliveryDate: isoDelivery,
        courierName: courierName.trim() || undefined,
        trackingReference: trackingRef.trim() || undefined,
      });

      if (updated) {
        const notifType =
          nextStatus === 'delivered'
            ? 'delivery'
            : nextStatus === 'out_for_delivery' || nextStatus === 'ready_to_ship'
              ? 'shipping'
              : 'status_update';

        await emailService.sendSimulatedOrderNotification({
          order: updated,
          type: notifType,
          customMessage: statusNote.trim() || undefined,
        });

        setSelectedOrder(updated);
        setNextStatus(updated.status);
        setStatusNote('');
        setActionSuccess(`Order updated to ${getOrderStatusLabel(updated.status)}.`);
        const notifs = await notificationRepository.listByOrder(updated.id);
        setOrderNotifications(notifs);
        await loadOrders();
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to update order.');
    } finally {
      setSaving(false);
    }
  };

  const handleVerifyUpi = async (approved: boolean) => {
    if (!selectedOrder || saving) return;
    setActionError(null);
    setActionSuccess(null);
    setSaving(true);
    try {
      const updated = await orderRepository.verifyUpiPayment({
        orderId: selectedOrder.id,
        approved,
        note: verificationNote.trim() || undefined,
      });
      if (!updated) return;
      await emailService.sendSimulatedOrderNotification({
        order: updated,
        type: 'payment_result',
        customMessage: approved
          ? `UPI payment verified (UTR: ${updated.payment.customerUtr}).`
          : `UPI payment rejected${verificationNote.trim() ? `: ${verificationNote.trim()}` : '.'}`,
      });
      setSelectedOrder(updated);
      setVerificationNote('');
      setActionSuccess(
        approved
          ? 'UPI payment marked as Paid. You may now confirm manufacturing.'
          : 'UPI payment marked as Failed.'
      );
      const notifs = await notificationRepository.listByOrder(updated.id);
      setOrderNotifications(notifs);
      await loadOrders();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to update payment status.');
    } finally {
      setSaving(false);
    }
  };

  const handleVerifyCodAdvance = async (approved: boolean) => {
    if (!selectedOrder || saving) return;
    setActionError(null);
    setActionSuccess(null);
    setSaving(true);
    try {
      const updated = await orderRepository.verifyCodAdvance({
        orderId: selectedOrder.id,
        approved,
        note: verificationNote.trim() || undefined,
      });
      if (!updated) return;
      await emailService.sendSimulatedOrderNotification({
        order: updated,
        type: 'payment_result',
        customMessage: approved
          ? `50% COD advance verified (UTR: ${updated.payment.customerUtr}). Order can now proceed to transport.`
          : `50% COD advance rejected${verificationNote.trim() ? `: ${verificationNote.trim()}` : '.'}`,
      });
      setSelectedOrder(updated);
      setVerificationNote('');
      setActionSuccess(
        approved
          ? '50% COD advance verified. You may now confirm manufacturing and transport.'
          : '50% COD advance marked as Failed.'
      );
      const notifs = await notificationRepository.listByOrder(updated.id);
      setOrderNotifications(notifs);
      await loadOrders();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to verify COD advance.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmCodCollected = async () => {
    if (!selectedOrder || saving) return;
    setActionError(null);
    setActionSuccess(null);
    setSaving(true);
    try {
      const updated = await orderRepository.confirmCodCollected({
        orderId: selectedOrder.id,
        note: verificationNote.trim() || undefined,
      });
      if (!updated) return;
      await emailService.sendSimulatedOrderNotification({
        order: updated,
        type: 'payment_result',
        customMessage: 'Cash on Delivery payment collected and marked as Paid.',
      });
      setSelectedOrder(updated);
      setVerificationNote('');
      setActionSuccess('Cash collection confirmed. Payment marked as Paid.');
      const notifs = await notificationRepository.listByOrder(updated.id);
      setOrderNotifications(notifs);
      await loadOrders();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to confirm COD collection.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmRefund = async () => {
    if (!selectedOrder || saving) return;
    setActionError(null);
    setActionSuccess(null);
    setSaving(true);
    try {
      const updated = await orderRepository.confirmRefund({
        orderId: selectedOrder.id,
        note: verificationNote.trim() || undefined,
      });
      if (!updated) return;
      await emailService.sendSimulatedOrderNotification({
        order: updated,
        type: 'payment_result',
        customMessage: 'Refund processed and recorded.',
      });
      setSelectedOrder(updated);
      setVerificationNote('');
      setActionSuccess('Refund confirmed and recorded.');
      const notifs = await notificationRepository.listByOrder(updated.id);
      setOrderNotifications(notifs);
      await loadOrders();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to confirm refund.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout
      title="Order Management"
      subtitle="Search guest orders, update manufacturing/delivery stages, and inspect simulated email logs."
    >
      <div className="grid gap-3 sm:grid-cols-12">
        <div className="relative sm:col-span-6">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#57635E]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by order #, name, email, or phone..."
            className="w-full rounded-xl border border-[#D8D0C1] bg-[#FFFDF9] py-2.5 pl-10 pr-3 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as OrderStatus | 'all')}
          className="sm:col-span-3 rounded-xl border border-[#D8D0C1] bg-[#FFFDF9] px-3.5 py-2.5 text-sm font-medium"
        >
          <option value="all">All Order Statuses</option>
          {ALL_ORDER_STATUSES.map((s) => (
            <option key={s.status} value={s.status}>
              {s.label}
            </option>
          ))}
        </select>
        <select
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value as PaymentStatus | 'all')}
          className="sm:col-span-3 rounded-xl border border-[#D8D0C1] bg-[#FFFDF9] px-3.5 py-2.5 text-sm font-medium"
        >
          <option value="all">All Payment Statuses</option>
          <option value="paid">Paid</option>
          <option value="verification_pending">Verification Pending</option>
          <option value="cod_pending">COD Pending</option>
          <option value="pending">Pending</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>

      {loading ? (
        <div className="h-64 animate-pulse rounded-2xl bg-[#EFEAE0]" />
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#E5DFD3] bg-[#FFFDF9] p-10 text-center text-sm text-[#57635E]">
          No orders match your filters.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((o) => (
            <div
              key={o.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E5DFD3] bg-[#FFFDF9] p-5 transition-colors hover:border-[#C7BFAE] sm:flex-row sm:items-center"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-bold text-[#0E0E11]">
                    {o.orderNumber}
                  </span>
                  <span className="rounded-full bg-[#1463FF]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#1463FF]">
                    {getOrderStatusLabel(o.status)}
                  </span>
                  <span className="rounded-full bg-[#F4F5F8] px-2.5 py-0.5 text-[11px] font-semibold uppercase text-[#5A5F6A]">
                    {o.payment.status.replace('_', ' ')}
                  </span>
                </div>
                <p className="text-xs text-[#5A5F6A]">
                  {o.customer.fullName} • {o.customer.email} • {o.customer.phone}
                </p>
                <p className="text-[11px] text-[#5A5F6A]/80">
                  Placed {formatDateTime(o.createdAt, settings.locale)} • Est. Delivery{' '}
                  {formatDate(o.estimatedDeliveryDate, settings.locale)}
                </p>
              </div>

              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <span className="text-lg font-bold text-[#0E0E11] tabular-nums">
                  {formatMinorCurrency(o.grandTotalMinor, o.currency, settings.locale)}
                </span>
                <button
                  type="button"
                  onClick={() => void openOrderDetail(o)}
                  className="rounded-full bg-[#0E0E11] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1463FF]"
                >
                  Manage Order
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Order Detail & Update Modal */}
      <Dialog.Root
        open={Boolean(selectedOrder)}
        onOpenChange={(open) => !open && setSelectedOrder(null)}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/45" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[92vh] w-[94vw] max-w-3xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-[#E2DDD2] bg-white p-6 shadow-2xl focus:outline-none">
            {selectedOrder && (
              <div className="space-y-6 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F2EFE8] pb-3">
                  <div>
                    <Dialog.Title className="font-mono text-lg font-bold text-[#1B2421]">
                      {selectedOrder.orderNumber}
                    </Dialog.Title>
                    <p className="text-[#5C6662]">
                      {selectedOrder.customer.fullName} • {selectedOrder.customer.email} •{' '}
                      {selectedOrder.customer.phone}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => downloadOrderInvoicePdf(selectedOrder, settings)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-black/15 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0E0E11] hover:bg-[#F4F5F8]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download Invoice</span>
                    </button>
                    <Dialog.Close asChild>
                      <button type="button" aria-label="Close order details" className="rounded-lg p-1 hover:bg-[#F2EFE8]">
                        <X className="h-5 w-5" />
                      </button>
                    </Dialog.Close>
                  </div>
                </div>

                {actionError && (
                  <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{actionError}</span>
                  </div>
                )}
                {actionSuccess && (
                  <div role="status" className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{actionSuccess}</span>
                  </div>
                )}

                {/* Payment Verification Panel */}
                <div className="rounded-xl border border-[#E2DDD2] bg-[#FAF8F4] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="flex items-center gap-1.5 font-bold text-[#1B2421]">
                      <QrCode className="h-4 w-4 text-[#1463FF]" />
                      <span>Payment Details &amp; Verification</span>
                    </p>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold border border-black/10">
                      {getPaymentStatusLabel(selectedOrder.payment.status)}
                    </span>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2">
                    <p>
                      Method: <strong>{getPaymentMethodLabel(selectedOrder.payment.method)}</strong>
                    </p>
                    <p>
                      Bill Amount:{' '}
                      <strong>
                        {formatMinorCurrency(
                          selectedOrder.grandTotalMinor,
                          selectedOrder.currency,
                          settings.locale
                        )}
                      </strong>
                    </p>
                    <p>
                      Merchant Ref:{' '}
                      <span className="font-mono">{selectedOrder.payment.transactionRef}</span>
                    </p>
                    <p>
                      Created: {formatDateTime(selectedOrder.payment.createdAt, settings.locale)}
                    </p>
                    {(selectedOrder.payment.method === 'upi_qr' ||
                      selectedOrder.payment.method === 'cod') && (
                      <p className="sm:col-span-2">
                        Customer-Submitted UTR:{' '}
                        <strong className="font-mono text-[#1463FF]">
                          {selectedOrder.payment.customerUtr || 'Not yet submitted'}
                        </strong>
                      </p>
                    )}
                    {selectedOrder.payment.method === 'cod' &&
                      selectedOrder.payment.advanceAmountMinor !== undefined && (
                        <>
                          <p>
                            50% Advance:{' '}
                            <strong>
                              {formatMinorCurrency(
                                selectedOrder.payment.advanceAmountMinor,
                                selectedOrder.currency,
                                settings.locale
                              )}
                            </strong>{' '}
                            ({selectedOrder.payment.advancePaid ? 'Verified' : 'Pending'})
                          </p>
                          <p>
                            50% Remaining (After Delivery):{' '}
                            <strong>
                              {formatMinorCurrency(
                                selectedOrder.payment.remainingAmountMinor ?? 0,
                                selectedOrder.currency,
                                settings.locale
                              )}
                            </strong>
                          </p>
                        </>
                      )}
                    {selectedOrder.payment.verifiedAt && (
                      <p className="sm:col-span-2 text-emerald-700">
                        Verified at: {formatDateTime(selectedOrder.payment.verifiedAt, settings.locale)}
                      </p>
                    )}
                  </div>

                  {((selectedOrder.payment.method === 'upi_qr' &&
                    selectedOrder.payment.status !== 'paid' &&
                    selectedOrder.payment.status !== 'refunded') ||
                    (selectedOrder.payment.method === 'cod' &&
                      selectedOrder.payment.status !== 'paid' &&
                      selectedOrder.payment.status !== 'refunded') ||
                    (selectedOrder.status === 'cancelled' &&
                      selectedOrder.payment.status === 'paid')) && (
                    <div className="space-y-2.5 border-t border-black/8 pt-3">
                      <input
                        type="text"
                        value={verificationNote}
                        onChange={(e) => setVerificationNote(e.target.value)}
                        placeholder="Optional verification / collection / refund note"
                        className="w-full rounded-lg border border-[#E2DDD2] bg-white px-3 py-2 text-xs"
                      />
                      <div className="flex flex-wrap gap-2">
                        {selectedOrder.payment.method === 'upi_qr' &&
                          selectedOrder.payment.status !== 'paid' && (
                            <>
                              <button
                                type="button"
                                disabled={saving || !selectedOrder.payment.customerUtr}
                                onClick={() => void handleVerifyUpi(true)}
                                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>Verify Payment / Mark as Paid</span>
                              </button>
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => void handleVerifyUpi(false)}
                                className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                <span>Reject Payment / Mark as Failed</span>
                              </button>
                            </>
                          )}
                        {selectedOrder.payment.method === 'cod' &&
                          selectedOrder.payment.advanceAmountMinor !== undefined &&
                          !selectedOrder.payment.advancePaid &&
                          selectedOrder.payment.status !== 'paid' && (
                            <>
                              <button
                                type="button"
                                disabled={saving || !selectedOrder.payment.customerUtr}
                                onClick={() => void handleVerifyCodAdvance(true)}
                                className="inline-flex items-center gap-1.5 rounded-full bg-[#1463FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E52DB] disabled:opacity-50"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>Verify 50% COD Advance</span>
                              </button>
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => void handleVerifyCodAdvance(false)}
                                className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                <span>Reject 50% Advance</span>
                              </button>
                            </>
                          )}
                        {selectedOrder.payment.method === 'cod' &&
                          selectedOrder.payment.status === 'cod_pending' &&
                          (selectedOrder.payment.advancePaid ||
                            selectedOrder.payment.advanceAmountMinor === undefined) && (
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => void handleConfirmCodCollected()}
                              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>
                                {selectedOrder.payment.advanceAmountMinor !== undefined
                                  ? 'Confirm Remaining 50% Collected (Mark Paid)'
                                  : 'Confirm Cash Collected (Mark Paid)'}
                              </span>
                            </button>
                          )}
                        {selectedOrder.status === 'cancelled' &&
                          selectedOrder.payment.status === 'paid' && (
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => void handleConfirmRefund()}
                              className="inline-flex items-center gap-1.5 rounded-full bg-[#0E0E11] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1463FF] disabled:opacity-50"
                            >
                              <span>Confirm Refund Processed</span>
                            </button>
                          )}
                      </div>
                      {selectedOrder.payment.method === 'upi_qr' &&
                        !selectedOrder.payment.customerUtr &&
                        selectedOrder.payment.status !== 'paid' && (
                          <p className="text-[11px] text-amber-800">
                            Customer must submit a UPI UTR before this payment can be marked Paid.
                          </p>
                        )}
                    </div>
                  )}
                </div>

                {/* Update Status Form */}
                <form
                  onSubmit={handleUpdateOrder}
                  className="space-y-3 rounded-xl border border-[#DCE6E0] bg-[#F5F9F6] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold text-[#1B3630]">Update Manufacturing &amp; Delivery Stage</p>
                    {selectedOrder.status === 'delayed_exception' &&
                      selectedOrder.previousActiveStatus && (
                        <span className="text-[11px] font-medium text-amber-800">
                          Previous stage: {getOrderStatusLabel(selectedOrder.previousActiveStatus)}
                        </span>
                      )}
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block font-semibold">Order Status (Allowed Transitions)</label>
                      <select
                        value={nextStatus}
                        onChange={(e) => setNextStatus(e.target.value as OrderStatus)}
                        className="mt-1 w-full rounded-lg border border-[#E2DDD2] bg-white px-3 py-2 text-sm"
                      >
                        {getAllowedNextStatuses(selectedOrder).map((statusCode) => (
                          <option key={statusCode} value={statusCode}>
                            {getOrderStatusLabel(statusCode)}
                            {statusCode === selectedOrder.status ? ' (Current / Note Update)' : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold">Estimated Delivery Date</label>
                      <input
                        type="date"
                        value={nextDeliveryDate}
                        onChange={(e) => setNextDeliveryDate(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-[#E2DDD2] bg-white px-3 py-2 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold">Courier Name (Optional)</label>
                      <input
                        type="text"
                        value={courierName}
                        onChange={(e) => setCourierName(e.target.value)}
                        placeholder="Workshop Direct Van"
                        className="mt-1 w-full rounded-lg border border-[#E2DDD2] bg-white px-3 py-2 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold">Tracking Reference (Optional)</label>
                      <input
                        type="text"
                        value={trackingRef}
                        onChange={(e) => setTrackingRef(e.target.value)}
                        placeholder="WDV-BLR-1029"
                        className="mt-1 w-full rounded-lg border border-[#E2DDD2] bg-white px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold">Tracking Note</label>
                    <input
                      type="text"
                      value={statusNote}
                      onChange={(e) => setStatusNote(e.target.value)}
                      placeholder="e.g. Quilting finished, moving to quality check."
                      className="mt-1 w-full rounded-lg border border-[#E2DDD2] bg-white px-3 py-2 text-sm"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B3630] px-4 py-2 font-semibold text-white hover:bg-[#264941] disabled:opacity-60"
                  >
                    <Truck className="h-3.5 w-3.5" />
                    <span>{saving ? 'Updating...' : 'Save Status & Log Simulated Email'}</span>
                  </button>
                </form>

                {/* Customer & Items */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#E2DDD2] p-4 space-y-1.5">
                    <p className="font-bold text-[#1B2421]">Delivery Address</p>
                    <p>{selectedOrder.customer.fullName}</p>
                    <p>{selectedOrder.customer.phone}</p>
                    <p>
                      {selectedOrder.customer.address.line1}
                      {selectedOrder.customer.address.line2
                        ? `, ${selectedOrder.customer.address.line2}`
                        : ''}
                    </p>
                    <p>
                      {selectedOrder.customer.address.city}, {selectedOrder.customer.address.state}{' '}
                      {selectedOrder.customer.address.postalCode}
                    </p>
                    <p>{selectedOrder.customer.address.country}</p>
                    {selectedOrder.customer.deliveryNotes && (
                      <p className="pt-1 italic text-[#5C6662]">
                        Note: {selectedOrder.customer.deliveryNotes}
                      </p>
                    )}
                  </div>

                  <div className="rounded-xl border border-[#E2DDD2] p-4 space-y-1.5">
                    <p className="font-bold text-[#1B2421]">Payment & Totals</p>
                    <p>
                      Provider: {selectedOrder.payment.provider} ({selectedOrder.payment.transactionRef})
                    </p>
                    <p>
                      Subtotal:{' '}
                      {formatMinorCurrency(
                        selectedOrder.subtotalMinor,
                        selectedOrder.currency,
                        settings.locale
                      )}
                    </p>
                    <p>
                      Shipping:{' '}
                      {formatMinorCurrency(
                        selectedOrder.shippingMinor,
                        selectedOrder.currency,
                        settings.locale
                      )}
                    </p>
                    <p>
                      Tax:{' '}
                      {formatMinorCurrency(
                        selectedOrder.taxMinor,
                        selectedOrder.currency,
                        settings.locale
                      )}
                    </p>
                    <p className="font-bold text-[#1B2421]">
                      Grand Total:{' '}
                      {formatMinorCurrency(
                        selectedOrder.grandTotalMinor,
                        selectedOrder.currency,
                        settings.locale
                      )}
                    </p>
                  </div>
                </div>

                {/* Items */}
                <div className="rounded-xl border border-[#E2DDD2] p-4 space-y-2">
                  <p className="font-bold text-[#1B2421]">Configuration Snapshots</p>
                  {selectedOrder.items.map((item) => (
                    <div key={item.id} className="rounded-lg bg-[#FAF8F4] p-2.5">
                      <p className="font-bold">
                        {item.productName} × {item.quantity}
                      </p>
                      <p className="text-[#5C6662]">{item.snapshot.summaryText}</p>
                      <p className="font-mono text-[11px] text-[#7B8480]">SKU: {item.snapshot.sku}</p>
                    </div>
                  ))}
                </div>

                {/* Complete Order Tracking History */}
                <div className="rounded-xl border border-[#E2DDD2] p-4 space-y-2">
                  <p className="font-bold text-[#1B2421]">Complete Tracking History</p>
                  <ol className="space-y-2">
                    {selectedOrder.trackingEvents.map((ev) => (
                      <li key={ev.id} className="rounded-lg bg-[#FAF8F4] p-2.5">
                        <div className="flex flex-wrap justify-between gap-2 font-semibold text-[#1B2421]">
                          <span>{ev.title}</span>
                          <span className="text-[#7B8480]">
                            {formatDateTime(ev.timestamp, settings.locale)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[#5C6662]">{ev.description}</p>
                        {ev.note && (
                          <p className="mt-1 font-medium text-[#1463FF]">Note: {ev.note}</p>
                        )}
                      </li>
                    ))}
                  </ol>
                </div>

                {/* Simulated Notification Log */}
                <div className="rounded-xl border border-[#E2DDD2] p-4 space-y-2">
                  <p className="flex items-center gap-1.5 font-bold text-[#1B2421]">
                    <Mail className="h-4 w-4 text-[#1B3630]" />
                    <span>Simulated Email Notification Activity</span>
                  </p>
                  {orderNotifications.length === 0 ? (
                    <p className="text-[#5C6662]">No simulated email events recorded yet.</p>
                  ) : (
                    <ul className="space-y-2">
                      {orderNotifications.map((n) => (
                        <li key={n.id} className="rounded-lg bg-[#FAF8F4] p-2.5">
                          <div className="flex justify-between gap-2 font-semibold">
                            <span>{n.subject}</span>
                            <span className="text-[#7B8480]">
                              {formatDateTime(n.createdAt, settings.locale)}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[#5C6662]">{n.bodyPreview}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </AdminLayout>
  );
}
