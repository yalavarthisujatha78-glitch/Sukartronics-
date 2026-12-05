import capabilityIcImg from '../assets/images/capability_ic_macro_1796445248783.jpg';
import heroBenchImg from '../assets/images/hero_sukartronics_bench_1796445248494.jpg';
import pcbFabBannerImg from '../assets/images/ad_banner_pcb_fab_1796445248890.jpg';
import { getEnvAdSenseDefaults } from './adsense';

export type AdBannerId = 'ad-banner-1' | 'ad-banner-2' | 'ad-banner-3';
export type AdBannerAccent = 'amber' | 'teal' | 'blue' | 'slate';
export type AdBannerMode = 'adsense' | 'custom';

export interface AdBannerSlotData {
  id: AdBannerId;
  slotNumber: 1 | 2 | 3;
  slotTitle: string;
  dimensionsLabel: string;
  placement: 'leaderboard' | 'showcase' | 'footer';
  published: boolean;
  adMode: AdBannerMode;
  adsenseSlotId: string;
  sponsorName: string;
  headline: string;
  imageUrl: string;
  targetUrl: string;
  accent: AdBannerAccent;
}

export function sanitizeAdUrl(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return 'https://www.arduino.cc/';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    if (/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(\/.*)?$/.test(trimmed)) {
      return `https://${trimmed}`;
    }
  }
  return 'https://www.arduino.cc/';
}

/**
 * Site-owner advertisement banner configuration.
 * To update an ad banner, replace `imageUrl` (local import or https image URL)
 * and `targetUrl` (destination link when visitors click the banner image).
 */
function buildDefaultBanners(): AdBannerSlotData[] {
  const envAd = getEnvAdSenseDefaults();
  const hasEnvClient = Boolean(envAd.clientId);

  return [
    {
      id: 'ad-banner-1',
      slotNumber: 1,
      slotTitle: 'Top Leaderboard',
      dimensionsLabel: '728 × 90',
      placement: 'leaderboard',
      published: true,
      adMode: hasEnvClient && envAd.slot1 ? 'adsense' : 'custom',
      adsenseSlotId: envAd.slot1,
      sponsorName: 'CopperLine PCB Fabrication',
      headline: '2-Layer & 4-Layer ENIG Gold Prototypes Shipped in 48 Hours',
      imageUrl: pcbFabBannerImg,
      targetUrl: 'https://jlcpcb.com/',
      accent: 'amber',
    },
    {
      id: 'ad-banner-2',
      slotNumber: 2,
      slotTitle: 'Mid-Page Feature Banner',
      dimensionsLabel: '970 × 250',
      placement: 'showcase',
      published: true,
      adMode: hasEnvClient && envAd.slot2 ? 'adsense' : 'custom',
      adsenseSlotId: envAd.slot2,
      sponsorName: 'Precision Silicon Supply',
      headline: 'Authentic AVR, ARM Cortex-M & ESP32 Kits for Embedded Labs',
      imageUrl: capabilityIcImg,
      targetUrl: 'https://www.digikey.com/',
      accent: 'teal',
    },
    {
      id: 'ad-banner-3',
      slotNumber: 3,
      slotTitle: 'Pre-Footer Partner Banner',
      dimensionsLabel: '728 × 90',
      placement: 'footer',
      published: true,
      adMode: hasEnvClient && envAd.slot3 ? 'adsense' : 'custom',
      adsenseSlotId: envAd.slot3,
      sponsorName: 'BenchScope Test Instruments',
      headline: '100 MHz Mixed-Signal USB Oscilloscopes & 16-Channel Logic Analyzers',
      imageUrl: heroBenchImg,
      targetUrl: 'https://www.arduino.cc/',
      accent: 'blue',
    },
  ];
}

export const DEFAULT_AD_BANNERS: AdBannerSlotData[] = buildDefaultBanners();

export function loadAdBanners(): AdBannerSlotData[] {
  return buildDefaultBanners();
}
