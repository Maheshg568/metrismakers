# Mattress Maker Store (Frontend-First E-Commerce Demo)

A responsive, frontend-first e-commerce application for a local mattress manufacturer and seller, built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Zustand**, **React Hook Form + Zod**, **Three.js / React Three Fiber**, **Recharts**, and **Vitest**.

---

## Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Useful Scripts

- `npm run dev` — Start the Next.js development server
- `npm run build` — Build for production
- `npm run start` — Start the production server
- `npm run lint` — Run ESLint
- `npm run typecheck` — Run TypeScript type-checking (`tsc --noEmit`)
- `npm run test` — Run Vitest unit tests

---

## Architecture Overview

The codebase is organized by feature with clear boundaries between domain logic, services, and UI:

- `src/types/domain.ts` — Core TypeScript interfaces (`Product`, `MattressConfiguration`, `CartItem`, `Order`, `Review`, `StoreSettings`, `NotificationRecord`, etc.).
- `src/features/pricing/` — Typed configuration options (`options.ts`) and deterministic minor-unit (paise) pricing engine (`pricing-engine.ts`).
- `src/features/cart/` — Pure cart matching/merging and totals calculation (`cart-utils.ts`) + persisted Zustand store (`cart-store.ts`).
- `src/features/orders/` — 7-stage manufacturing & delivery lifecycle, credential matching, and privacy-conscious address masking (`tracking-utils.ts`).
- `src/features/settings/` — React context provider for store currency, locale, shipping, tax, and COD settings.
- `src/services/` — Typed async repository/service interfaces (`interfaces.ts`) and browser `localStorage` mock implementations (`mock/repositories.ts`).
- `src/components/mattress-3d/` — Dynamically loaded procedural Three.js mattress configurator with cutaway layer mode, reset view, reduced-motion support, and WebGL fallback.
- `src/components/ui/ProductImage.tsx` — Zero-layout-shift neutral mattress placeholder when no local demo image is attached.

---

## Demo Instructions & Acceptance Flow

1. **Shop & Configure (`/shop`, `/product/[slug]`)**: Browse factory-direct mattresses, customize Size (including Custom Dimensions where enabled), Core Material, Comfort Layer, Firmness, Thickness, and Quantity. Watch the live price and 3D layer preview update.
2. **Cart (`/cart`)**: Edit configurations directly in the cart, adjust quantities, test promo code `FACTORY500`, and refresh the browser to verify `localStorage` persistence.
3. **Guest Checkout (`/checkout`)**: Complete checkout without an account using Simulated Online Payment (supports testing both success and simulated failure) or Cash on Delivery.
4. **Order Confirmation & Tracking (`/order/success/[orderId]`, `/track-order`)**: View the generated order number, then track it using **both** the order number and matching email/phone (e.g., `MMS-2026-1002` + `rohan.k@example.com`).
5. **Guest Reviews (`/product/[slug]#reviews`)**: Submit a review (with optional order number for Verified Purchase matching). New reviews start as `pending`.
6. **Admin Demo (`/admin`)**:
   - **Products (`/admin/products`)**: Create, edit, duplicate, activate/deactivate, or delete mattresses, and test local JPG/PNG/WebP image previews.
   - **Orders (`/admin/orders`)**: Advance orders through `Order Placed → Order Confirmed → In Production → Quality Check → Ready to Ship → Out for Delivery → Delivered`, add notes, and view simulated email logs.
   - **Reviews (`/admin/reviews`)**: Approve or reject pending reviews and add workshop responses.
   - **Settings (`/admin/settings`)**: Change currency/locale, shipping, tax, COD toggle, or reset all demo data.

---

## Assumptions & Demo Limitations

- **Frontend-First Persistence**: All data is stored in browser `localStorage`. Orders, product edits, and reviews are visible only in the same browser. Do not enter real personal or payment information.
- **No Customer Accounts**: Guest checkout and order-number + contact verification are used by design.
- **Demo Admin**: `/admin` displays a visible *"Demo mode – not production authentication"* banner and does not enforce authentication.
- **Minor Currency Units**: All prices are stored and calculated as integer minor units (e.g., paise for `INR`) to avoid floating-point rounding drift.
- **Blank Initial Images**: All seeded products intentionally start with `images: []` and render the `ProductImage` placeholder without external stock URLs.

---

## Adding the Hero Background Image

The homepage hero includes an optional full-bleed background image system configured in [src/config/site-media.ts](src/config/site-media.ts) (`heroDesktopBackgroundSrc` and `heroMobileBackgroundSrc` are `null` by default, rendering a clean `#F4F5F8` isometric fallback).

1. Place your optimized image at: `public/images/hero-background.webp`
2. Open `src/config/site-media.ts` and set:
   - `heroDesktopBackgroundSrc: '/images/hero-background.webp'`
   - Optionally set `heroMobileBackgroundSrc` if you want a separate mobile crop.
3. Adjust focal-point positioning if needed:
   - `desktopObjectPosition` (default `'62% 50%'`)
   - `mobileObjectPosition` (default `'50% 50%'`)
   - `overlayStrength` (`'light' | 'medium' | 'strong'`)

**Recommended image guidance:**
- Landscape image, preferably `2400×1600` (or at least `1920×1280`) in WebP or optimized JPG.
- Keep the main visual subject toward the right side because the hero headline occupies the left column.
- Avoid embedded text in the image and keep key subjects away from extreme edges for responsive cropping.

---

## Backend Integration TODOs

Replace the mock implementations in `src/services/mock/repositories.ts` with real backend adapters implementing `src/services/interfaces.ts`:

1. **Database & APIs**: Implement `ProductRepository`, `OrderRepository`, `ReviewRepository`, and `SettingsRepository` against PostgreSQL/Prisma or REST/GraphQL endpoints.
2. **Admin Authentication**: Protect `/admin` routes and admin API endpoints with session/JWT/RBAC authentication.
3. **Payment Gateway (Razorpay / Stripe)**:
   - Create payment orders/intents exclusively on the server.
   - Never expose secret keys in frontend code.
   - Verify payment signatures and webhooks server-side before marking orders `paid`.
4. **Email Delivery (Resend / SendGrid / SES / SMTP)**: Trigger transactional emails from server-side order creation and status-change handlers.
5. **Cloud Image Storage**: Replace `MediaService` local `FileReader` previews with signed uploads to S3, Cloudflare R2, Cloudinary, or Vercel Blob.
