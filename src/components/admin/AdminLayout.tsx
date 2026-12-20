'use client';

import React, { Suspense, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import * as Dialog from '@radix-ui/react-dialog';
import {
  AlertCircle,
  ArrowLeft,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  Settings,
  ShoppingCart,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const ADMIN_AUTH_KEY = 'mms_admin_demo_auth_v1';
const ADMIN_AUTH_EVENT = 'mms-admin-auth-change';

// Demo-only credentials (not production authentication)
const DEMO_ADMIN_ID = 'admin';
const DEMO_ADMIN_PASS = 'admin123';

function subscribeAdminAuth(callback: () => void) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(ADMIN_AUTH_EVENT, callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener(ADMIN_AUTH_EVENT, callback);
    window.removeEventListener('storage', callback);
  };
}

function getAdminAuthSnapshot(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(ADMIN_AUTH_KEY) === 'true';
  } catch {
    return false;
  }
}

function setAdminAuthenticated(authed: boolean) {
  if (typeof window === 'undefined') return;
  try {
    if (authed) {
      window.sessionStorage.setItem(ADMIN_AUTH_KEY, 'true');
    } else {
      window.sessionStorage.removeItem(ADMIN_AUTH_KEY);
    }
    window.dispatchEvent(new Event(ADMIN_AUTH_EVENT));
  } catch {
    // ignore storage errors
  }
}

const ADMIN_NAV = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/products', label: 'Products', icon: Package },
  { href: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  { href: '/admin/reviews', label: 'Reviews', icon: MessageSquare },
  { href: '/admin/settings', label: 'Settings', icon: Settings },
];

function AdminNavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin navigation" className="space-y-1">
      {ADMIN_NAV.map((item) => {
        const Icon = item.icon;
        const active =
          item.href === '/admin'
            ? pathname === '/admin'
            : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors',
              active
                ? 'bg-white font-bold text-[#0E0E11] shadow-xs'
                : 'text-white/70 hover:bg-white/10 hover:text-white'
            )}
          >
            <Icon
              className={cn('h-4 w-4 shrink-0', active ? 'text-[#1463FF]' : 'text-white/55')}
              aria-hidden="true"
            />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function AdminLoginScreen() {
  const [adminId, setAdminId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (adminId.trim() === DEMO_ADMIN_ID && password === DEMO_ADMIN_PASS) {
      setAdminAuthenticated(true);
      return;
    }

    setError('Invalid admin ID or password. Please check your credentials.');
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F4F5F8] px-4 py-12 text-[#0E0E11]">
      <div className="w-full max-w-md rounded-3xl border border-black/10 bg-white p-7 shadow-sm sm:p-8">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0E0E11] text-white">
            <Lock className="h-5 w-5 text-[#1463FF]" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#0E0E11]">
              Workshop Admin Login
            </h1>
            <p className="text-xs text-[#5A5F6A]">Mattress Maker Store</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="admin-id" className="block text-xs font-semibold text-[#0E0E11]">
              Admin ID
            </label>
            <input
              id="admin-id"
              type="text"
              autoComplete="username"
              required
              value={adminId}
              onChange={(e) => setAdminId(e.target.value)}
              placeholder="Enter admin ID"
              className="mt-1.5 w-full rounded-xl border border-black/12 bg-[#F4F5F8]/60 px-3.5 py-2.5 text-sm focus:bg-white"
            />
          </div>

          <div>
            <label htmlFor="admin-pass" className="block text-xs font-semibold text-[#0E0E11]">
              Password
            </label>
            <input
              id="admin-pass"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="mt-1.5 w-full rounded-xl border border-black/12 bg-[#F4F5F8]/60 px-3.5 py-2.5 text-sm focus:bg-white"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full rounded-full bg-[#0E0E11] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1463FF]"
          >
            Sign In to Admin
          </button>
        </form>

        <div className="mt-6 border-t border-black/8 pt-4 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5A5F6A] hover:text-[#0E0E11]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Storefront</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export function AdminLayout({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const isAuthenticated = useSyncExternalStore(
    subscribeAdminAuth,
    getAdminAuthSnapshot,
    () => false
  );

  if (!isAuthenticated) {
    return <AdminLoginScreen />;
  }

  return (
    <div className="flex min-h-screen bg-[#F4F5F8] text-[#0E0E11]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-white/10 bg-[#0E0E11] p-5 text-white lg:flex">
        <div className="space-y-6">
          <div className="flex items-center gap-3 border-b border-white/10 pb-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1463FF] text-sm font-bold text-white">
              M
            </span>
            <div>
              <p className="text-sm font-bold leading-tight text-white">
                Workshop Admin
              </p>
              <p className="text-[10px] font-semibold tracking-wider text-white/55 uppercase">
                Mattress Maker Store
              </p>
            </div>
          </div>

          <Suspense fallback={<div className="h-44" />}>
            <AdminNavLinks />
          </Suspense>
        </div>

        <div className="space-y-2.5 border-t border-white/10 pt-4">
          <button
            type="button"
            onClick={() => setAdminAuthenticated(false)}
            className="flex w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white/85 transition-colors hover:bg-white/15"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
          <Link
            href="/"
            className="flex items-center justify-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Storefront</span>
          </Link>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-black/8 bg-white/95 backdrop-blur-md">
          <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Open admin navigation"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-black/10 bg-[#F4F5F8] text-[#0E0E11] lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-[#0E0E11] sm:text-2xl">
                  {title}
                </h1>
                {subtitle && (
                  <p className="hidden text-xs text-[#5A5F6A] sm:block">{subtitle}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {actions}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-black/6 bg-[#F4F5F8] px-4 py-1.5 text-[11px] md:hidden">
            <button
              type="button"
              onClick={() => setAdminAuthenticated(false)}
              className="font-bold text-red-700 underline"
            >
              Sign Out
            </button>
            <Link href="/" className="font-bold text-[#1463FF] underline">
              Storefront
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>

      {/* Mobile Admin Navigation Drawer */}
      <Dialog.Root open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] lg:hidden" />
          <Dialog.Content className="fixed inset-y-0 left-0 z-50 flex w-72 flex-col justify-between bg-[#0E0E11] p-5 text-white shadow-2xl focus:outline-none lg:hidden">
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <Dialog.Title className="text-base font-bold text-white">
                  Workshop Admin
                </Dialog.Title>
                <Dialog.Close asChild>
                  <button
                    type="button"
                    aria-label="Close admin menu"
                    className="rounded-full p-1 text-white/70 hover:bg-white/10"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </Dialog.Close>
              </div>
              <Suspense fallback={<div className="h-44" />}>
                <AdminNavLinks onNavigate={() => setMobileNavOpen(false)} />
              </Suspense>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  setAdminAuthenticated(false);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-semibold text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
              <Link
                href="/"
                onClick={() => setMobileNavOpen(false)}
                className="flex items-center justify-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-2.5 text-xs font-semibold text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to Storefront</span>
              </Link>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
