import React from 'react';
import { AdBannerSlotData } from '../utils/adBannerStorage';
import {
  AdSenseConfig,
  isValidAdSenseClientId,
  isValidAdSenseSlotId,
} from '../utils/adsense';
import { ExternalBannerAd } from './ExternalBannerAd';
import { GoogleAdSenseUnit } from './GoogleAdSenseUnit';

interface AdBannerSlotProps {
  banner: AdBannerSlotData;
  adsenseConfig: AdSenseConfig;
}

/**
 * Renders verified Google AdSense ad units when a slot ID is configured,
 * or falls back to the configured external 160x300 display banner in the primary slot.
 */
export const AdBannerSlot: React.FC<AdBannerSlotProps> = ({
  banner,
  adsenseConfig,
}) => {
  if (!banner.published) return null;

  const hasValidAdSense =
    isValidAdSenseClientId(adsenseConfig.clientId) &&
    isValidAdSenseSlotId(banner.adsenseSlotId);

  if (!hasValidAdSense) {
    if (banner.slotNumber === 1) {
      return <ExternalBannerAd variant="468x60" />;
    }
    if (banner.slotNumber === 2) {
      return <ExternalBannerAd variant="160x300" />;
    }
    return null;
  }

  return (
    <aside aria-label={`Advertisement ${banner.slotNumber}`} className="w-full py-4">
      <p className="mb-1.5 text-[11px] font-mono text-zinc-500 dark:text-zinc-500">
        Advertisement
      </p>
      <GoogleAdSenseUnit
        clientId={adsenseConfig.clientId}
        slotId={banner.adsenseSlotId}
        placement={banner.placement}
        testMode={adsenseConfig.testMode}
      />
    </aside>
  );
};
