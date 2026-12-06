import { getEnvAdSenseDefaults } from './adsense';

export type AdBannerId = 'ad-banner-1' | 'ad-banner-2' | 'ad-banner-3';
export type AdBannerAccent = 'amber' | 'teal' | 'blue' | 'slate';
export type AdBannerMode = 'adsense';

export interface AdBannerSlotData {
  id: AdBannerId;
  slotNumber: 1 | 2 | 3;
  slotTitle: string;
  dimensionsLabel: string;
  placement: 'leaderboard' | 'showcase' | 'footer';
  published: boolean;
  adMode: AdBannerMode;
  adsenseSlotId: string;
  accent: AdBannerAccent;
}

/**
 * Policy-compliant Google AdSense slot configuration.
 * Only renders an explicit <ins class="adsbygoogle"> unit when both a valid
 * ca-pub-* Publisher ID and numeric AdSense Slot ID are provided via env vars.
 * Otherwise, Google AdSense Auto Ads (loaded in index.html) manages ad placement
 * automatically with zero fake/placeholder banners.
 */
function buildDefaultBanners(): AdBannerSlotData[] {
  const envAd = getEnvAdSenseDefaults();
  const hasEnvClient = Boolean(envAd.clientId);

  return [
    {
      id: 'ad-banner-1',
      slotNumber: 1,
      slotTitle: 'Top Leaderboard',
      dimensionsLabel: 'Responsive',
      placement: 'leaderboard',
      published: Boolean(hasEnvClient && envAd.slot1),
      adMode: 'adsense',
      adsenseSlotId: envAd.slot1,
      accent: 'amber',
    },
    {
      id: 'ad-banner-2',
      slotNumber: 2,
      slotTitle: 'Mid-Page Feature',
      dimensionsLabel: 'Responsive',
      placement: 'showcase',
      published: Boolean(hasEnvClient && envAd.slot2),
      adMode: 'adsense',
      adsenseSlotId: envAd.slot2,
      accent: 'teal',
    },
    {
      id: 'ad-banner-3',
      slotNumber: 3,
      slotTitle: 'Pre-Footer Unit',
      dimensionsLabel: 'Responsive',
      placement: 'footer',
      published: Boolean(hasEnvClient && envAd.slot3),
      adMode: 'adsense',
      adsenseSlotId: envAd.slot3,
      accent: 'blue',
    },
  ];
}

export const DEFAULT_AD_BANNERS: AdBannerSlotData[] = buildDefaultBanners();

export function loadAdBanners(): AdBannerSlotData[] {
  return buildDefaultBanners();
}
