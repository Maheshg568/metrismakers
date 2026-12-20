import type { Metadata } from 'next';
import './globals.css';
import { StoreSettingsProvider } from '@/features/settings/settings-context';
import { CartDrawer } from '@/components/storefront/CartDrawer';
import { FloatingDock } from '@/components/storefront/FloatingDock';

export const metadata: Metadata = {
  title: {
    default: 'Mattress Maker Store | Handcrafted Factory-Direct Mattresses',
    template: '%s | Mattress Maker Store',
  },
  description:
    'Custom-configured mattresses handcrafted directly in our workshop. Configure size, core material, comfort layering, and firmness with transparent factory-direct pricing.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-white text-[#0E0E11] selection:bg-[#1463FF] selection:text-white">
        <StoreSettingsProvider>
          {children}
          <CartDrawer />
          <FloatingDock />
        </StoreSettingsProvider>
      </body>
    </html>
  );
}
