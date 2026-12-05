import React, { useEffect, useRef } from 'react';
import {
  ensureAdSenseScriptLoaded,
  isValidAdSenseClientId,
  isValidAdSenseSlotId,
  normalizeAdSenseClientId,
} from '../utils/adsense';

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

interface GoogleAdSenseUnitProps {
  clientId: string;
  slotId: string;
  placement: 'leaderboard' | 'showcase' | 'footer';
  testMode?: boolean;
}

export const GoogleAdSenseUnit: React.FC<GoogleAdSenseUnitProps> = ({
  clientId,
  slotId,
  placement,
  testMode = false,
}) => {
  const insRef = useRef<HTMLModElement | null>(null);
  const pushedKeyRef = useRef<string | null>(null);

  const normalizedClient = normalizeAdSenseClientId(clientId);
  const cleanSlot = (slotId || '').trim();
  const valid = isValidAdSenseClientId(normalizedClient) && isValidAdSenseSlotId(cleanSlot);
  const unitKey = `${normalizedClient}:${cleanSlot}:${placement}:${testMode ? 'test' : 'live'}`;

  useEffect(() => {
    if (!valid) return;
    ensureAdSenseScriptLoaded(normalizedClient);

    if (pushedKeyRef.current === unitKey) return;
    const el = insRef.current;
    if (!el) return;

    // Avoid pushing twice into an already initialized <ins> tag
    if (el.getAttribute('data-adsbygoogle-status')) {
      pushedKeyRef.current = unitKey;
      return;
    }

    try {
      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.push({});
      pushedKeyRef.current = unitKey;
    } catch {
      // AdSense script may be blocked by ad blockers or not yet approved on preview domain
    }
  }, [valid, normalizedClient, unitKey]);

  const minHeightClass = placement === 'showcase' ? 'min-h-[250px]' : 'min-h-[96px]';
  const adFormat = placement === 'showcase' ? 'auto' : 'horizontal';

  if (!valid) return null;

  return (
    <div
      className={`relative w-full ${minHeightClass} rounded-xl border border-zinc-200 dark:border-[#242C3B] bg-[#FAF9F6] dark:bg-[#10141C] overflow-hidden flex items-center justify-center`}
    >
      {/* Subtle underneath notice visible only while AdSense is unfilled/pending domain approval */}
      <div className="absolute inset-0 flex flex-col items-center justify-center px-4 text-center pointer-events-none select-none z-0">
        <span className="font-mono text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
          Google AdSense Unit · {normalizedClient} · Slot {cleanSlot}
        </span>
        <span className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-1">
          {testMode
            ? 'Test mode enabled (data-adtest="on") — live ads render once approved by Google AdSense.'
            : 'Ads served automatically by Google AdSense once your domain is verified and approved.'}
        </span>
      </div>

      {/* Official Google AdSense <ins> Unit */}
      <ins
        key={unitKey}
        ref={insRef}
        className="adsbygoogle relative z-10 w-full block"
        style={{ display: 'block', minHeight: placement === 'showcase' ? '250px' : '90px' }}
        data-ad-client={normalizedClient}
        data-ad-slot={cleanSlot}
        data-ad-format={adFormat}
        data-full-width-responsive="true"
        {...(testMode ? { 'data-adtest': 'on' } : {})}
      />
    </div>
  );
};
