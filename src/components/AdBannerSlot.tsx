import React, { useState } from 'react';
import { ArrowUpRight, Megaphone, PenSquare } from 'lucide-react';
import { AdBannerAccent, AdBannerId, AdBannerSlotData, sanitizeAdUrl } from '../utils/adBannerStorage';
import {
  AdSenseConfig,
  isValidAdSenseClientId,
  isValidAdSenseSlotId,
} from '../utils/adsense';
import { GoogleAdSenseUnit } from './GoogleAdSenseUnit';

interface AdBannerSlotProps {
  banner: AdBannerSlotData;
  adsenseConfig: AdSenseConfig;
  onEditBanner: (id: AdBannerId, openAdSenseTab?: boolean) => void;
  onTrackClick: (id: AdBannerId) => void;
}

const ACCENT_STYLES: Record<
  AdBannerAccent,
  {
    surface: string;
    button: string;
    sponsorText: string;
    subtleMesh: string;
  }
> = {
  amber: {
    surface: 'bg-[#FAF9F6] dark:bg-[#12161F] border-zinc-200 dark:border-[#242C3B]',
    button: 'bg-amber-500 hover:bg-amber-400 text-zinc-950',
    sponsorText: 'text-amber-700 dark:text-amber-400',
    subtleMesh: 'from-amber-500/10 via-transparent to-transparent',
  },
  teal: {
    surface: 'bg-[#FAF9F6] dark:bg-[#12161F] border-zinc-200 dark:border-[#242C3B]',
    button: 'bg-teal-600 hover:bg-teal-500 text-white',
    sponsorText: 'text-teal-700 dark:text-teal-400',
    subtleMesh: 'from-teal-500/10 via-transparent to-transparent',
  },
  blue: {
    surface: 'bg-[#FAF9F6] dark:bg-[#12161F] border-zinc-200 dark:border-[#242C3B]',
    button: 'bg-sky-600 hover:bg-sky-500 text-white',
    sponsorText: 'text-sky-700 dark:text-sky-400',
    subtleMesh: 'from-sky-500/10 via-transparent to-transparent',
  },
  slate: {
    surface: 'bg-[#FAF9F6] dark:bg-[#12161F] border-zinc-200 dark:border-[#242C3B]',
    button: 'bg-zinc-900 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white text-white dark:text-zinc-950',
    sponsorText: 'text-zinc-700 dark:text-zinc-300',
    subtleMesh: 'from-zinc-500/10 via-transparent to-transparent',
  },
};

export const AdBannerSlot: React.FC<AdBannerSlotProps> = ({
  banner,
  adsenseConfig,
  onEditBanner,
  onTrackClick,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const style = ACCENT_STYLES[banner.accent] || ACCENT_STYLES.amber;
  const safeHref = sanitizeAdUrl(banner.targetUrl);
  const isExternal = safeHref.startsWith('http://') || safeHref.startsWith('https://');
  const isShowcase = banner.placement === 'showcase';

  const isAdSenseActive = banner.adMode === 'adsense';
  const hasValidAdSense =
    isValidAdSenseClientId(adsenseConfig.clientId) &&
    isValidAdSenseSlotId(banner.adsenseSlotId);

  const handleCtaClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    onTrackClick(banner.id);
    if (!isExternal && safeHref === '#ad-publisher') {
      e.preventDefault();
      onEditBanner(banner.id, false);
    }
  };

  return (
    <aside
      aria-label={`Advertisement Banner ${banner.slotNumber}: ${banner.slotTitle}`}
      className="w-full"
    >
      {/* Clean unboxed slot metadata & publisher edit control */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs text-zinc-500 dark:text-zinc-400">
        <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums">
          <span className="font-medium text-zinc-700 dark:text-zinc-300">
            Ad Banner {banner.slotNumber}
          </span>
          <span aria-hidden="true">·</span>
          <span>{banner.slotTitle}</span>
          <span aria-hidden="true" className="hidden sm:inline">·</span>
          <span className="hidden sm:inline">
            {isAdSenseActive
              ? hasValidAdSense
                ? `Google AdSense (${banner.adsenseSlotId})`
                : 'Google AdSense (Setup Required)'
              : banner.dimensionsLabel}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onEditBanner(banner.id, isAdSenseActive)}
          className="inline-flex items-center gap-1.5 text-[11px] font-medium text-zinc-600 dark:text-zinc-400 hover:text-amber-600 dark:hover:text-amber-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <PenSquare className="w-3.5 h-3.5 shrink-0" />
          <span>{isAdSenseActive ? 'Configure AdSense' : 'Edit / AdSense'}</span>
        </button>
      </div>

      {/* Main Ad Banner Frame */}
      {!banner.published ? (
        <div className="rounded-xl border border-dashed border-zinc-300 dark:border-[#2D3648] bg-zinc-100/70 dark:bg-[#10141C] px-6 py-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
              <Megaphone className="w-4 h-4 text-amber-500 shrink-0" />
              <span>Available Ad Slot {banner.slotNumber}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{banner.dimensionsLabel}</span>
            </div>
            <p className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
              Ready for Google AdSense or custom sponsor banner
            </p>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 max-w-2xl">
              Connect your Google AdSense Publisher ID &amp; Slot ID or publish a custom display banner directly here.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onEditBanner(banner.id, true)}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Connect Google AdSense
          </button>
        </div>
      ) : isAdSenseActive ? (
        hasValidAdSense ? (
          <GoogleAdSenseUnit
            clientId={adsenseConfig.clientId}
            slotId={banner.adsenseSlotId}
            placement={banner.placement}
            testMode={adsenseConfig.testMode}
          />
        ) : (
          <div className="rounded-xl border border-dashed border-amber-500/40 bg-amber-500/5 px-6 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Google AdSense selected for Banner {banner.slotNumber} — finish connecting your IDs
              </p>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">
                Add your Google AdSense Publisher ID (<span className="font-mono">ca-pub-...</span>) and Slot ID for Banner {banner.slotNumber} to serve live ads here.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onEditBanner(banner.id, true)}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Add AdSense IDs
            </button>
          </div>
        )
      ) : isShowcase ? (
        /* Custom Banner 2: Wide Editorial Billboard / Showcase Format */
        <div
          className={`relative overflow-hidden rounded-xl border ${style.surface} grid grid-cols-1 lg:grid-cols-12 items-stretch`}
        >
          <div className={`absolute inset-0 bg-gradient-to-r ${style.subtleMesh} pointer-events-none`} />

          <div className="relative lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs">
                <span className={`font-semibold ${style.sponsorText}`}>
                  {banner.sponsorName || 'Sponsored Partner'}
                </span>
                <span aria-hidden="true" className="text-zinc-400">·</span>
                <span className="text-zinc-500 dark:text-zinc-400">Sponsored Placement</span>
              </div>
              <h3 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 leading-snug text-balance">
                {banner.headline}
              </h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-2xl">
                {banner.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <a
                href={safeHref}
                target={isExternal ? '_blank' : undefined}
                rel={isExternal ? 'noopener noreferrer' : undefined}
                onClick={handleCtaClick}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${style.button}`}
              >
                <span>{banner.ctaLabel || 'Learn More'}</span>
                <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
              </a>
              <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
                {banner.clicks} tracked clicks
              </span>
            </div>
          </div>

          <div className="relative lg:col-span-5 min-h-[190px] lg:min-h-[240px] bg-zinc-200 dark:bg-[#0B0E14] border-t lg:border-t-0 lg:border-l border-zinc-200 dark:border-[#242C3B] overflow-hidden">
            {banner.imageUrl && !imgFailed ? (
              <img
                src={banner.imageUrl}
                alt={`${banner.sponsorName} advertisement banner`}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-zinc-900 via-[#121824] to-[#0B0E14]">
                <svg width="52" height="52" viewBox="0 0 48 48" fill="none" aria-hidden="true" className="mb-3 opacity-80">
                  <rect x="6" y="6" width="36" height="36" rx="6" stroke="#14B8A6" strokeWidth="1.5" />
                  <path d="M14 30V20L22 14H34" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
                  <circle cx="14" cy="30" r="2.5" fill="#F59E0B" />
                  <circle cx="34" cy="14" r="2.5" fill="#14B8A6" />
                </svg>
                <span className="font-display text-sm font-semibold text-zinc-200">
                  {banner.sponsorName}
                </span>
                <span className="font-mono text-[11px] text-zinc-400 mt-1">
                  {banner.dimensionsLabel}
                </span>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Custom Banner 1 & Banner 3: Crisp Horizontal Leaderboard Format */
        <div
          className={`relative overflow-hidden rounded-xl border ${style.surface} px-5 py-4 sm:px-6 sm:py-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4`}
        >
          <div className={`absolute inset-0 bg-gradient-to-r ${style.subtleMesh} pointer-events-none`} />

          <div className="relative flex items-start sm:items-center gap-4 min-w-0 flex-1">
            {banner.imageUrl && !imgFailed && (
              <div className="w-20 h-14 rounded-lg overflow-hidden shrink-0 border border-zinc-200 dark:border-[#283142] bg-zinc-900">
                <img
                  src={banner.imageUrl}
                  alt={`${banner.sponsorName} banner`}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className={`font-semibold ${style.sponsorText}`}>
                  {banner.sponsorName || 'Sponsored Partner'}
                </span>
                <span aria-hidden="true" className="text-zinc-400">·</span>
                <span className="text-zinc-500 dark:text-zinc-400">Sponsored</span>
              </div>
              <h3 className="font-display text-base sm:text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-50 leading-snug">
                {banner.headline}
              </h3>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 line-clamp-2 max-w-3xl">
                {banner.description}
              </p>
            </div>
          </div>

          <div className="relative flex items-center gap-3 shrink-0 self-stretch md:self-center justify-between md:justify-end">
            <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums md:hidden lg:inline">
              {banner.clicks} clicks
            </span>
            <a
              href={safeHref}
              target={isExternal ? '_blank' : undefined}
              rel={isExternal ? 'noopener noreferrer' : undefined}
              onClick={handleCtaClick}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${style.button}`}
            >
              <span>{banner.ctaLabel || 'Visit Sponsor'}</span>
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
            </a>
          </div>
        </div>
      )}
    </aside>
  );
};
