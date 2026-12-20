/**
 * Central media & hero configuration for Mattress Maker Store.
 *
 * ADDING YOUR HERO BACKGROUND IMAGE:
 * 1. Place your optimized landscape image at: public/images/hero-background.webp
 * 2. Set `heroDesktopBackgroundSrc` to '/images/hero-background.webp'
 * 3. Optionally set `heroMobileBackgroundSrc` or adjust focal-point positions below.
 */
export interface SiteMediaConfig {
  heroDesktopBackgroundSrc: string | null;
  heroMobileBackgroundSrc: string | null;
  desktopObjectPosition: string;
  mobileObjectPosition: string;
  overlayStrength: 'light' | 'medium' | 'strong';
  consultationAvailable: boolean;
  consultationLabel: string;
  consultationActionHref: string;
}

export const siteMedia: SiteMediaConfig = {
  heroDesktopBackgroundSrc: '/images/hero-background.png',
  heroMobileBackgroundSrc: '/images/hero-background.png',
  desktopObjectPosition: '62% 50%',
  mobileObjectPosition: '50% 50%',
  overlayStrength: 'medium',
  // Set to true only when live workshop consultation staff are actively available
  consultationAvailable: false,
  consultationLabel: 'Need Help Choosing?',
  consultationActionHref: '/contact',
};
