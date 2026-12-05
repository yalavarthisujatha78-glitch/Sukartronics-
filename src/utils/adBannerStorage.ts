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
  description: string;
  ctaLabel: string;
  targetUrl: string;
  imageUrl: string;
  accent: AdBannerAccent;
  adUnitId: string;
  clicks: number;
  updatedAt: string;
}

const STORAGE_KEY = 'sukartronics_ad_banners_v1';

export function sanitizeAdUrl(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '#ad-publisher';
  if (trimmed.startsWith('#')) return trimmed;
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
  return '#ad-publisher';
}

function buildDefaultBanners(): AdBannerSlotData[] {
  const envAd = getEnvAdSenseDefaults();
  const hasEnvClient = Boolean(envAd.clientId);

  return [
    {
      id: 'ad-banner-1',
      slotNumber: 1,
      slotTitle: 'Top Leaderboard',
      dimensionsLabel: '728 × 90 · Responsive Horizontal',
      placement: 'leaderboard',
      published: true,
      adMode: hasEnvClient && envAd.slot1 ? 'adsense' : 'custom',
      adsenseSlotId: envAd.slot1,
      sponsorName: 'CopperLine PCB Fabrication',
      headline: '2-Layer & 4-Layer ENIG Gold Prototypes Shipped in 48 Hours',
      description:
        'Upload Gerber or BOM files directly from your hardware workbench with automated DRC checks and matte-black solder mask.',
      ctaLabel: 'Get Instant Quote',
      targetUrl: '#ad-publisher',
      imageUrl: '',
      accent: 'amber',
      adUnitId: 'SKT-AD-01-LEADERBOARD',
      clicks: 0,
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'ad-banner-2',
      slotNumber: 2,
      slotTitle: 'Mid-Page Feature Banner',
      dimensionsLabel: '970 × 250 · Responsive Display',
      placement: 'showcase',
      published: true,
      adMode: hasEnvClient && envAd.slot2 ? 'adsense' : 'custom',
      adsenseSlotId: envAd.slot2,
      sponsorName: 'Precision Silicon Supply',
      headline: 'Authentic AVR, ARM Cortex-M & ESP32 Kits for Embedded Labs',
      description:
        'Direct-from-distributor trays of ATmega328P, STM32F4, 74HC logic families, and precision 1% metal-film resistor assortments with same-day dispatch.',
      ctaLabel: 'Browse Component Kits',
      targetUrl: '#ad-publisher',
      imageUrl: pcbFabBannerImg,
      accent: 'teal',
      adUnitId: 'SKT-AD-02-BILLBOARD',
      clicks: 0,
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'ad-banner-3',
      slotNumber: 3,
      slotTitle: 'Pre-Footer Partner Banner',
      dimensionsLabel: '728 × 90 · Responsive Horizontal',
      placement: 'footer',
      published: true,
      adMode: hasEnvClient && envAd.slot3 ? 'adsense' : 'custom',
      adsenseSlotId: envAd.slot3,
      sponsorName: 'BenchScope Test Instruments',
      headline: '100 MHz Mixed-Signal USB Oscilloscopes & 16-Channel Logic Analyzers',
      description:
        'Decode SPI, I2C, UART, and CAN bus packets alongside your microcontroller firmware with zero bench clutter.',
      ctaLabel: 'Explore Instruments',
      targetUrl: '#ad-publisher',
      imageUrl: '',
      accent: 'blue',
      adUnitId: 'SKT-AD-03-FOOTER',
      clicks: 0,
      updatedAt: new Date().toISOString(),
    },
  ];
}

export const DEFAULT_AD_BANNERS: AdBannerSlotData[] = buildDefaultBanners();

export function loadAdBanners(): AdBannerSlotData[] {
  const defaults = buildDefaultBanners();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length !== 3) return defaults;

    return defaults.map((def, idx) => {
      const candidate = parsed[idx] as Partial<AdBannerSlotData> | undefined;
      if (!candidate || candidate.id !== def.id) return def;
      return {
        ...def,
        ...candidate,
        id: def.id,
        slotNumber: def.slotNumber,
        placement: def.placement,
        adMode: candidate.adMode === 'adsense' ? 'adsense' : 'custom',
        adsenseSlotId:
          typeof candidate.adsenseSlotId === 'string' ? candidate.adsenseSlotId : def.adsenseSlotId,
        targetUrl: sanitizeAdUrl(candidate.targetUrl ?? def.targetUrl),
        clicks:
          typeof candidate.clicks === 'number' && Number.isFinite(candidate.clicks)
            ? candidate.clicks
            : 0,
      };
    });
  } catch {
    return defaults;
  }
}

export function saveAdBanners(banners: AdBannerSlotData[]): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(banners));
    return true;
  } catch {
    return false;
  }
}
