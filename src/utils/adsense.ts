export interface AdSenseConfig {
  clientId: string; // e.g. ca-pub-1234567890123456
  testMode: boolean; // sets data-adtest="on" while testing
}

const ADSENSE_CONFIG_KEY = 'sukartronics_adsense_config_v1';

export const ADSENSE_CLIENT_REGEX = /^ca-pub-\d{10,20}$/;
export const ADSENSE_SLOT_REGEX = /^\d{6,15}$/;

export function normalizeAdSenseClientId(raw: string): string {
  const cleaned = (raw || '').trim();
  if (!cleaned) return '';
  if (cleaned.startsWith('pub-') && /^pub-\d{10,20}$/.test(cleaned)) {
    return `ca-${cleaned}`;
  }
  return cleaned;
}

export function isValidAdSenseClientId(clientId: string): boolean {
  return ADSENSE_CLIENT_REGEX.test(normalizeAdSenseClientId(clientId));
}

export function isValidAdSenseSlotId(slotId: string): boolean {
  return ADSENSE_SLOT_REGEX.test((slotId || '').trim());
}

/**
 * Safely extracts data-ad-client and data-ad-slot from a pasted Google AdSense snippet
 * using strict regex matching (never evaluates or injects raw HTML).
 */
export function parseAdSenseSnippet(snippet: string): { clientId?: string; slotId?: string } {
  const clientMatch = snippet.match(/ca-pub-\d{10,20}/);
  const slotMatch =
    snippet.match(/data-ad-slot\s*=\s*["']?(\d{6,15})["']?/i) ||
    snippet.match(/\b(\d{10})\b/);
  return {
    clientId: clientMatch ? clientMatch[0] : undefined,
    slotId: slotMatch ? slotMatch[1] : undefined,
  };
}

const DEFAULT_ADSENSE_CLIENT_ID = 'ca-pub-7100076879745204';

export function getEnvAdSenseDefaults(): {
  clientId: string;
  slot1: string;
  slot2: string;
  slot3: string;
} {
  const env = import.meta.env as Record<string, string | undefined>;
  const clientId = normalizeAdSenseClientId(env.VITE_ADSENSE_CLIENT_ID || DEFAULT_ADSENSE_CLIENT_ID);
  return {
    clientId: isValidAdSenseClientId(clientId) ? clientId : DEFAULT_ADSENSE_CLIENT_ID,
    slot1: isValidAdSenseSlotId(env.VITE_ADSENSE_SLOT_1 || '') ? (env.VITE_ADSENSE_SLOT_1 || '').trim() : '',
    slot2: isValidAdSenseSlotId(env.VITE_ADSENSE_SLOT_2 || '') ? (env.VITE_ADSENSE_SLOT_2 || '').trim() : '',
    slot3: isValidAdSenseSlotId(env.VITE_ADSENSE_SLOT_3 || '') ? (env.VITE_ADSENSE_SLOT_3 || '').trim() : '',
  };
}

export function loadAdSenseConfig(): AdSenseConfig {
  const envDefaults = getEnvAdSenseDefaults();
  try {
    const raw = window.localStorage.getItem(ADSENSE_CONFIG_KEY);
    if (!raw) {
      return {
        clientId: envDefaults.clientId,
        testMode: false,
      };
    }
    const parsed = JSON.parse(raw) as Partial<AdSenseConfig>;
    const normalized = normalizeAdSenseClientId(parsed.clientId || envDefaults.clientId);
    return {
      clientId: isValidAdSenseClientId(normalized) ? normalized : envDefaults.clientId,
      testMode: Boolean(parsed.testMode),
    };
  } catch {
    return {
      clientId: envDefaults.clientId,
      testMode: false,
    };
  }
}

export function saveAdSenseConfig(config: AdSenseConfig): boolean {
  try {
    const normalized = normalizeAdSenseClientId(config.clientId);
    window.localStorage.setItem(
      ADSENSE_CONFIG_KEY,
      JSON.stringify({
        clientId: normalized,
        testMode: Boolean(config.testMode),
      })
    );
    return true;
  } catch {
    return false;
  }
}

/**
 * Dynamically injects Google AdSense script and account meta tag into <head>
 * only when a strictly validated ca-pub-... Publisher ID is configured.
 */
export function ensureAdSenseScriptLoaded(clientId: string): boolean {
  const normalized = normalizeAdSenseClientId(clientId);
  if (!isValidAdSenseClientId(normalized)) return false;

  // Ensure <meta name="google-adsense-account"> is present for AdSense site verification
  let meta = document.querySelector<HTMLMetaElement>('meta[name="google-adsense-account"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'google-adsense-account';
    document.head.appendChild(meta);
  }
  meta.content = normalized;

  // Avoid duplicate script tags for the same Publisher ID
  const scriptSrc = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
    normalized
  )}`;
  const existing = document.querySelector<HTMLScriptElement>(
    'script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]'
  );
  if (existing) {
    if (existing.src === scriptSrc) return true;
    existing.remove();
  }

  const script = document.createElement('script');
  script.async = true;
  script.src = scriptSrc;
  script.crossOrigin = 'anonymous';
  script.dataset.sukartronicsAdsense = 'true';
  document.head.appendChild(script);
  return true;
}

export function buildAdsTxtContent(clientId: string): string {
  const normalized = normalizeAdSenseClientId(clientId);
  const pubId = normalized.replace(/^ca-/, '') || 'pub-0000000000000000';
  return `google.com, ${pubId}, DIRECT, f08c47fec0942fa0\n`;
}
