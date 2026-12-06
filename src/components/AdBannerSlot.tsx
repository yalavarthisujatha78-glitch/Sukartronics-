import React from 'react';
import { AdBannerSlotData } from '../utils/adBannerStorage';
import {
  AdSenseConfig,
  isValidAdSenseClientId,
  isValidAdSenseSlotId,
} from '../utils/adsense';
import { GoogleAdSenseUnit } from './GoogleAdSenseUnit';

interface AdBannerSlotProps {
  banner: AdBannerSlotData;
  adsenseConfig: AdSenseConfig;
}

/**
 * Renders only genuine, verified Google AdSense ad units.
 * When no explicit slot ID is configured, returns null so Google Auto Ads
 * (from index.html) can manage placements cleanly without placeholder boxes.
 */
export const AdBannerSlot: React.FC<AdBannerSlotProps> = ({
  banner,
  adsenseConfig,
}) => {
  if (!banner.published) return null;

  const hasValidAdSense =
    isValidAdSenseClientId(adsenseConfig.clientId) &&
    isValidAdSenseSlotId(banner.adsenseSlotId);

  if (!hasValidAdSense) return null;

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
