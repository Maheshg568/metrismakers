'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  BarChart3,
  Clock,
  IndianRupee,
  MessageSquare,
  Package,
  ShoppingCart,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Badge } from '@/components/ui/Badge';
import { getOrderStatusLabel } from '@/features/orders/tracking-utils';
import { useStoreSettings } from '@/features/settings/settings-context';
import { formatMinorCurrency, minorToMajor } from '@/lib/currency';
import { formatDateTime } from '@/lib/utils';
import { orderRepository, productRepository, reviewRepository } from '@/services';
import type { Order, Product, Review } from '@/types/domain';

export default function AdminDashboardPage() {
  const { settings } = useStoreSettings();
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const [p, o, r] = await Promise.all([
          productRepository.list({ includeInactive: true }),
          orderRepository.list(),
          reviewRepository.listAll(),
        ]);
        if (!mounted) return;
        setProducts(p);
        setOrders(o);
        setReviews(r);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    void load();
    return () => {
      mounted = false;
    };
  }, []);

  const metrics = useMemo(() => {
    const paidOrders = orders.filter((o) => o.payment.status === 'paid');
    const totalPaidMinor = paidOrders.reduce((s, o) => s + o.grandTotalMinor, 0);
    const totalOrders = orders.length;
    const avgOrderMinor =
      totalOrders > 0
        ? Math.round(orders.reduce((s, o) => s + o.grandTotalMinor, 0) / totalOrders)
        : 0;
    const inProduction = orders.filter((o) => o.status === 'in_production').length;
    const pendingReviews = reviews.filter((r) => r.status === 'pending').length;
    const lowStockProducts = products.filter((p) => p.isActive && p.stock <= 5);

    const chartMap = new Map<string, { name: string; orders: number; revenueMajor: number }>();
    orders.forEach((o) => {
      const label = getOrderStatusLabel(o.status);
      const prev = chartMap.get(label) ?? { name: label, orders: 0, revenueMajor: 0 };
      chartMap.set(label, {
        name: label,
        orders: prev.orders + 1,
        revenueMajor: prev.revenueMajor + minorToMajor(o.grandTotalMinor),
      });
    });

    return {
      totalPaidMinor,
      paidCount: paidOrders.length,
      totalOrders,
      avgOrderMinor,
      inProduction,
      pendingReviews,
      lowStockProducts,
      chartData: Array.from(chartMap.values()),
    };
  }, [orders, products, reviews]);

  return (
    <AdminLayout
      title="Workshop Dashboard"
      subtitle="Live overview of orders, manufacturing queue, stock, and customer reviews."
    >
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-28 animate-pulse rounded-3xl bg-white" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-3xl border border-black/8 bg-white p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#5A5F6A]">
                <span>Total Paid Revenue</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#1463FF]/10 text-[#1463FF]">
                  <IndianRupee className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold text-[#0E0E11] tabular-nums">
                {formatMinorCurrency(
                  metrics.totalPaidMinor,
                  settings.currency,
                  settings.locale
                )}
              </p>
              <p className="mt-1 text-[11px] text-[#5A5F6A]">
                Across {metrics.paidCount} paid orders
              </p>
            </div>

            <div className="rounded-3xl border border-black/8 bg-white p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#5A5F6A]">
                <span>Total Orders</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#1463FF]/10 text-[#1463FF]">
                  <ShoppingCart className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold text-[#0E0E11] tabular-nums">
                {metrics.totalOrders}
              </p>
              <p className="mt-1 text-[11px] text-[#5A5F6A]">
                Includes online & COD orders
              </p>
            </div>

            <div className="rounded-3xl border border-black/8 bg-white p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#5A5F6A]">
                <span>Average Order Value</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#1463FF]/10 text-[#1463FF]">
                  <BarChart3 className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold text-[#0E0E11] tabular-nums">
                {formatMinorCurrency(
                  metrics.avgOrderMinor,
                  settings.currency,
                  settings.locale
                )}
              </p>
              <p className="mt-1 text-[11px] text-[#5A5F6A]">
                Mean grand total across orders
              </p>
            </div>

            <div className="rounded-3xl border border-black/8 bg-white p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#5A5F6A]">
                <span>In Production</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#1463FF]/10 text-[#1463FF]">
                  <Clock className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold text-[#0E0E11] tabular-nums">
                {metrics.inProduction}
              </p>
              <p className="mt-1 text-[11px] text-[#5A5F6A]">
                Currently on workshop floor
              </p>
            </div>

            <Link
              href="/admin/reviews"
              className="rounded-3xl border border-black/8 bg-white p-5 transition-all hover:border-[#1463FF]"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-[#5A5F6A]">
                <span>Pending Reviews</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#1463FF]/10 text-[#1463FF]">
                  <MessageSquare className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold text-[#0E0E11] tabular-nums">
                {metrics.pendingReviews}
              </p>
              <p className="mt-1 text-[11px] font-semibold text-[#1463FF]">
                Review moderation queue →
              </p>
            </Link>

            <Link
              href="/admin/products"
              className="rounded-3xl border border-black/8 bg-white p-5 transition-all hover:border-[#1463FF]"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-[#5A5F6A]">
                <span>Low-Stock Products (≤ 5)</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                  <AlertTriangle className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold text-[#0E0E11] tabular-nums">
                {metrics.lowStockProducts.length}
              </p>
              <p className="mt-1 text-[11px] font-semibold text-[#1463FF]">
                Manage catalogue inventory →
              </p>
            </Link>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <section className="lg:col-span-7 rounded-3xl border border-black/8 bg-white p-6">
              <div className="mb-4">
                <h2 className="text-base font-bold text-[#0E0E11]">
                  Orders by Lifecycle Stage
                </h2>
                <p className="text-xs text-[#5A5F6A]">
                  Live breakdown from recorded orders
                </p>
              </div>
              {metrics.chartData.length === 0 ? (
                <div className="flex h-64 items-center justify-center rounded-2xl border border-dashed border-black/15 bg-[#F4F5F8] text-sm text-[#5A5F6A]">
                  No order data available yet.
                </div>
              ) : (
                <div className="mt-4 h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={metrics.chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(14,14,17,0.06)" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#5A5F6A' }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#5A5F6A' }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#FFFFFF',
                          borderColor: 'rgba(14,14,17,0.1)',
                          borderRadius: '12px',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="orders" fill="#1463FF" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>

            <section className="lg:col-span-5 space-y-6">
              <div className="rounded-3xl border border-black/8 bg-white p-5">
                <div className="flex items-center justify-between border-b border-black/6 pb-3">
                  <h2 className="text-base font-bold text-[#0E0E11]">Recent Orders</h2>
                  <Link
                    href="/admin/orders"
                    className="text-xs font-semibold text-[#1463FF] hover:underline"
                  >
                    View all
                  </Link>
                </div>
                {orders.length === 0 ? (
                  <p className="mt-4 text-xs text-[#5A5F6A]">No orders recorded yet.</p>
                ) : (
                  <ul className="mt-3 divide-y divide-black/6">
                    {orders.slice(0, 4).map((o) => (
                      <li key={o.id} className="py-3 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-bold text-[#0E0E11]">
                            {o.orderNumber}
                          </span>
                          <span className="font-bold text-[#1463FF] tabular-nums">
                            {formatMinorCurrency(
                              o.grandTotalMinor,
                              o.currency,
                              settings.locale
                            )}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-2 text-[#5A5F6A]">
                          <span>{o.customer.fullName}</span>
                          <Badge variant="blue">{getOrderStatusLabel(o.status)}</Badge>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#5A5F6A]/80">
                          {formatDateTime(o.createdAt, settings.locale)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-3xl border border-black/8 bg-white p-5">
                <div className="flex items-center justify-between border-b border-black/6 pb-3">
                  <h2 className="text-base font-bold text-[#0E0E11]">Low Stock Alerts</h2>
                  <Package className="h-4 w-4 text-[#5A5F6A]" />
                </div>
                {metrics.lowStockProducts.length === 0 ? (
                  <p className="mt-3 text-xs text-[#5A5F6A]">
                    All active products have healthy stock.
                  </p>
                ) : (
                  <ul className="mt-3 space-y-2 text-xs">
                    {metrics.lowStockProducts.map((p) => (
                      <li
                        key={p.id}
                        className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-amber-950"
                      >
                        <span className="font-semibold">{p.name}</span>
                        <span className="font-bold">{p.stock} left</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </div>
        </>
      )}
    </AdminLayout>
  );
}
