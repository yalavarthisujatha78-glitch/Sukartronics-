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

    if (el.getAttribute('data-adsbygoogle-status')) {
      pushedKeyRef.current = unitKey;
      return;
    }

    try {
      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.push({});
      pushedKeyRef.current = unitKey;
    } catch {
      // AdSense script may be blocked by an ad blocker
    }
  }, [valid, normalizedClient, unitKey]);

  const adFormat = placement === 'showcase' ? 'auto' : 'horizontal';

  if (!valid) return null;

  return (
    <div className="w-full overflow-hidden">
      <ins
        key={unitKey}
        ref={insRef}
        className="adsbygoogle block w-full"
        style={{ display: 'block' }}
        data-ad-client={normalizedClient}
        data-ad-slot={cleanSlot}
        data-ad-format={adFormat}
        data-full-width-responsive="true"
        {...(testMode ? { 'data-adtest': 'on' } : {})}
      />
    </div>
  );
};
