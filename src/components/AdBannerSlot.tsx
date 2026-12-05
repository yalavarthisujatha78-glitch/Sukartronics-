import React, { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { AdBannerSlotData, sanitizeAdUrl } from '../utils/adBannerStorage';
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

export const AdBannerSlot: React.FC<AdBannerSlotProps> = ({
  banner,
  adsenseConfig,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (!banner.published) return null;

  const isAdSenseActive = banner.adMode === 'adsense';
  const hasValidAdSense =
    isValidAdSenseClientId(adsenseConfig.clientId) &&
    isValidAdSenseSlotId(banner.adsenseSlotId);

  const safeHref = sanitizeAdUrl(banner.targetUrl);
  const isShowcase = banner.placement === 'showcase';

  if (isAdSenseActive && hasValidAdSense) {
    return (
      <aside aria-label={`Advertisement ${banner.slotNumber}`} className="w-full">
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
  }

  return (
    <aside aria-label={`Advertisement ${banner.slotNumber}: ${banner.sponsorName}`} className="w-full">
      <p className="mb-1.5 text-[11px] font-mono text-zinc-500 dark:text-zinc-500">
        Advertisement
      </p>
      <a
        href={safeHref}
        target="_blank"
        rel="noopener noreferrer sponsored"
        aria-label={`${banner.sponsorName} — ${banner.headline}`}
        className={`group relative block w-full overflow-hidden rounded-xl border border-zinc-200 dark:border-[#242C3B] bg-[#11151D] transition-all hover:border-amber-500/70 focus:outline-none focus:ring-2 focus:ring-amber-500/50 ${
          isShowcase ? 'h-[190px] sm:h-[240px]' : 'h-[116px] sm:h-[132px]'
        }`}
      >
        {banner.imageUrl && !imgFailed ? (
          <img
            src={banner.imageUrl}
            alt={`${banner.sponsorName} — ${banner.headline}`}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-r from-[#121722] via-[#192232] to-[#0E131D]" />
        )}

        {/* Crisp gradient scrim so banner headline remains legible over any image */}
        <div className="absolute inset-0 bg-gradient-to-r from-zinc-950/88 via-zinc-950/60 to-zinc-950/20" />

        <div className="absolute inset-0 px-5 sm:px-8 flex items-center justify-between gap-4">
          <div className="min-w-0 max-w-2xl space-y-1">
            <span className="block text-[11px] font-mono uppercase tracking-wider text-amber-400">
              {banner.sponsorName}
            </span>
            <p
              className={`font-display font-bold tracking-tight text-white leading-snug line-clamp-2 ${
                isShowcase ? 'text-lg sm:text-2xl' : 'text-sm sm:text-lg'
              }`}
            >
              {banner.headline}
            </p>
          </div>

          <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-white/15 text-white border border-white/25 backdrop-blur-xs group-hover:bg-amber-500 group-hover:text-zinc-950 group-hover:border-amber-400 transition-colors shrink-0">
            <ArrowUpRight className="w-4 h-4" />
          </span>
        </div>
      </a>
    </aside>
  );
};
