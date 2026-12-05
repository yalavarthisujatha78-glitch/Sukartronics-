import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Globe,
  ImagePlus,
  Megaphone,
  RotateCcw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import {
  AdBannerAccent,
  AdBannerId,
  AdBannerMode,
  AdBannerSlotData,
  DEFAULT_AD_BANNERS,
  sanitizeAdUrl,
} from '../utils/adBannerStorage';
import {
  AdSenseConfig,
  buildAdsTxtContent,
  isValidAdSenseClientId,
  isValidAdSenseSlotId,
  normalizeAdSenseClientId,
  parseAdSenseSnippet,
} from '../utils/adsense';

interface AdPublisherModalProps {
  open: boolean;
  initialSlotId: AdBannerId;
  initialModeTab?: 'adsense' | 'custom';
  banners: AdBannerSlotData[];
  adsenseConfig: AdSenseConfig;
  onClose: () => void;
  onSaveBanner: (updated: AdBannerSlotData) => void;
  onSaveAllAdSense: (config: AdSenseConfig, slotIds: Record<AdBannerId, string>) => void;
  onResetBanner: (id: AdBannerId) => void;
}

const ACCENT_OPTIONS: { id: AdBannerAccent; label: string; swatch: string }[] = [
  { id: 'amber', label: 'Amber', swatch: '#F59E0B' },
  { id: 'teal', label: 'Teal', swatch: '#14B8A6' },
  { id: 'blue', label: 'Cobalt', swatch: '#0284C7' },
  { id: 'slate', label: 'Slate', swatch: '#52525B' },
];

export const AdPublisherModal: React.FC<AdPublisherModalProps> = ({
  open,
  initialSlotId,
  initialModeTab = 'adsense',
  banners,
  adsenseConfig,
  onClose,
  onSaveBanner,
  onSaveAllAdSense,
  onResetBanner,
}) => {
  const [modalTab, setModalTab] = useState<'adsense' | 'custom'>(initialModeTab);
  const [selectedId, setSelectedId] = useState<AdBannerId>(initialSlotId);
  const currentBanner = banners.find((b) => b.id === selectedId) || banners[0];

  // Google AdSense Quick Setup State (all 3 banners at once)
  const [clientIdInput, setClientIdInput] = useState(adsenseConfig.clientId);
  const [testMode, setTestMode] = useState(adsenseConfig.testMode);
  const [slot1Input, setSlot1Input] = useState(banners[0]?.adsenseSlotId || '');
  const [slot2Input, setSlot2Input] = useState(banners[1]?.adsenseSlotId || '');
  const [slot3Input, setSlot3Input] = useState(banners[2]?.adsenseSlotId || '');
  const [snippetInput, setSnippetInput] = useState('');
  const [snippetTargetSlot, setSnippetTargetSlot] = useState<1 | 2 | 3>(1);
  const [copiedEnv, setCopiedEnv] = useState(false);

  // Custom Banner Editor State
  const [published, setPublished] = useState(currentBanner.published);
  const [adMode, setAdMode] = useState<AdBannerMode>(currentBanner.adMode);
  const [sponsorName, setSponsorName] = useState(currentBanner.sponsorName);
  const [headline, setHeadline] = useState(currentBanner.headline);
  const [description, setDescription] = useState(currentBanner.description);
  const [ctaLabel, setCtaLabel] = useState(currentBanner.ctaLabel);
  const [targetUrl, setTargetUrl] = useState(currentBanner.targetUrl);
  const [accent, setAccent] = useState<AdBannerAccent>(currentBanner.accent);
  const [imageUrl, setImageUrl] = useState(currentBanner.imageUrl);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setSelectedId(initialSlotId);
      setModalTab(initialModeTab);
      setClientIdInput(adsenseConfig.clientId);
      setTestMode(adsenseConfig.testMode);
      setSlot1Input(banners[0]?.adsenseSlotId || '');
      setSlot2Input(banners[1]?.adsenseSlotId || '');
      setSlot3Input(banners[2]?.adsenseSlotId || '');
      setSnippetInput('');
      setErrorMsg(null);
      setCopiedEnv(false);
    }
  }, [open, initialSlotId, initialModeTab, adsenseConfig, banners]);

  useEffect(() => {
    const b = banners.find((item) => item.id === selectedId);
    if (!b) return;
    setPublished(b.published);
    setAdMode(b.adMode);
    setSponsorName(b.sponsorName);
    setHeadline(b.headline);
    setDescription(b.description);
    setCtaLabel(b.ctaLabel);
    setTargetUrl(b.targetUrl);
    setAccent(b.accent);
    setImageUrl(b.imageUrl);
    setErrorMsg(null);
  }, [selectedId, banners, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleParseSnippet = () => {
    const parsed = parseAdSenseSnippet(snippetInput);
    if (!parsed.clientId && !parsed.slotId) {
      setErrorMsg('No Google AdSense ca-pub ID or data-ad-slot number found in that snippet.');
      return;
    }
    if (parsed.clientId) setClientIdInput(parsed.clientId);
    if (parsed.slotId) {
      if (snippetTargetSlot === 1) setSlot1Input(parsed.slotId);
      else if (snippetTargetSlot === 2) setSlot2Input(parsed.slotId);
      else setSlot3Input(parsed.slotId);
    }
    setSnippetInput('');
    setErrorMsg(null);
  };

  const handleSaveAdSenseForm = (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedClient = normalizeAdSenseClientId(clientIdInput);
    if (!isValidAdSenseClientId(normalizedClient)) {
      setErrorMsg('Enter a valid Google AdSense Publisher ID (format: ca-pub-1234567890123456).');
      return;
    }

    const s1 = slot1Input.trim();
    const s2 = slot2Input.trim();
    const s3 = slot3Input.trim();
    if (!s1 && !s2 && !s3) {
      setErrorMsg('Enter at least one numeric Google AdSense Ad Slot ID (e.g. 1234567890).');
      return;
    }
    for (const [label, val] of [
      ['Banner 1', s1],
      ['Banner 2', s2],
      ['Banner 3', s3],
    ] as const) {
      if (val && !isValidAdSenseSlotId(val)) {
        setErrorMsg(`${label} Slot ID must be a 6 to 15 digit number from Google AdSense.`);
        return;
      }
    }

    onSaveAllAdSense(
      { clientId: normalizedClient, testMode },
      {
        'ad-banner-1': s1,
        'ad-banner-2': s2,
        'ad-banner-3': s3,
      }
    );
    onClose();
  };

  const handleDownloadAdsTxt = () => {
    const content = buildAdsTxtContent(clientIdInput || adsenseConfig.clientId);
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ads.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleCopyEnvConfig = async () => {
    const normalizedClient = normalizeAdSenseClientId(clientIdInput) || 'ca-pub-XXXXXXXXXXXXXXXX';
    const envBlock = [
      `VITE_ADSENSE_CLIENT_ID="${normalizedClient}"`,
      `VITE_ADSENSE_SLOT_1="${slot1Input.trim()}"`,
      `VITE_ADSENSE_SLOT_2="${slot2Input.trim()}"`,
      `VITE_ADSENSE_SLOT_3="${slot3Input.trim()}"`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(envBlock);
      setCopiedEnv(true);
      setTimeout(() => setCopiedEnv(false), 2000);
    } catch {
      setErrorMsg('Could not copy automatically. Copy the values manually.');
    }
  };

  const handleUploadImage = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please choose a PNG, JPG, or WebP banner image.');
      return;
    }
    if (file.size > 1_500_000) {
      setErrorMsg('Banner image must be under 1.5 MB so it saves reliably in browser storage.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setImageUrl(String(reader.result || ''));
      setErrorMsg(null);
    };
    reader.onerror = () => setErrorMsg('Could not read the selected image file.');
    reader.readAsDataURL(file);
  };

  const handleSaveCustomForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (published && adMode === 'custom' && !headline.trim()) {
      setErrorMsg('Enter an ad headline before publishing this custom banner.');
      return;
    }
    onSaveBanner({
      ...currentBanner,
      published,
      adMode: 'custom',
      sponsorName: sponsorName.trim() || 'Sponsored Partner',
      headline: headline.trim(),
      description: description.trim(),
      ctaLabel: ctaLabel.trim() || 'Learn More',
      targetUrl: sanitizeAdUrl(targetUrl),
      accent,
      imageUrl,
      updatedAt: new Date().toISOString(),
    });
    onClose();
  };

  const defaultForSlot = DEFAULT_AD_BANNERS.find((d) => d.id === selectedId);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ad-publisher-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/75 backdrop-blur-xs overflow-y-auto"
    >
      <div className="w-full max-w-2xl rounded-2xl bg-[#FAF9F6] dark:bg-[#11151D] border border-zinc-200 dark:border-[#242C3B] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-[#242C3B] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <Megaphone className="w-4 h-4 text-amber-500 shrink-0" />
            <div>
              <h2
                id="ad-publisher-title"
                className="font-display text-base font-bold text-zinc-900 dark:text-zinc-50"
              >
                Google AdSense &amp; Banner Publisher
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Publish Google AdSense display units or custom sponsors across all 3 banners.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close ad publisher"
            className="p-2 rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-200/70 dark:hover:bg-[#1D2432] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switcher: Google AdSense vs Custom Sponsor */}
        <div className="px-6 pt-4 pb-3 border-b border-zinc-200 dark:border-[#242C3B] shrink-0">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-zinc-200/70 dark:bg-[#0A0D12]" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={modalTab === 'adsense'}
              onClick={() => {
                setModalTab('adsense');
                setErrorMsg(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                modalTab === 'adsense'
                  ? 'bg-white dark:bg-[#1A212E] text-zinc-900 dark:text-amber-300 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <Globe className="w-3.5 h-3.5 shrink-0" />
              <span>Google AdSense (3 Banners)</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={modalTab === 'custom'}
              onClick={() => {
                setModalTab('custom');
                setErrorMsg(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                modalTab === 'custom'
                  ? 'bg-white dark:bg-[#1A212E] text-zinc-900 dark:text-amber-300 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <Megaphone className="w-3.5 h-3.5 shrink-0" />
              <span>Custom Sponsor Banner</span>
            </button>
          </div>
        </div>

        {modalTab === 'adsense' ? (
          /* TAB 1: GOOGLE ADSENSE LIVE SETUP */
          <form onSubmit={handleSaveAdSenseForm} className="p-6 space-y-4 overflow-y-auto flex-1">
            {errorMsg && (
              <div className="px-3.5 py-2.5 rounded-lg bg-red-500/10 border border-red-500/40 text-xs text-red-700 dark:text-red-300">
                {errorMsg}
              </div>
            )}

            {/* Quick Paste Snippet Extractor */}
            <div className="p-4 rounded-xl bg-zinc-100/80 dark:bg-[#0C1017] border border-zinc-200 dark:border-[#242C3B] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                  Quick Import from Google AdSense Code
                </span>
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-zinc-500 dark:text-zinc-400">Apply to:</span>
                  <select
                    value={snippetTargetSlot}
                    onChange={(e) => setSnippetTargetSlot(Number(e.target.value) as 1 | 2 | 3)}
                    className="px-2 py-1 rounded-md text-xs bg-white dark:bg-[#141A24] border border-zinc-300 dark:border-[#2A3346] text-zinc-800 dark:text-zinc-200"
                  >
                    <option value={1}>Banner 1 (Top)</option>
                    <option value={2}>Banner 2 (Mid-Page)</option>
                    <option value={3}>Banner 3 (Pre-Footer)</option>
                  </select>
                </div>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={snippetInput}
                  onChange={(e) => setSnippetInput(e.target.value)}
                  placeholder='Paste AdSense <ins ... data-ad-client="ca-pub-..." data-ad-slot="..."> snippet'
                  className="flex-1 min-w-0 px-3 py-2 rounded-lg text-xs font-mono bg-white dark:bg-[#111620] border border-zinc-300 dark:border-[#283142] text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-amber-500"
                />
                <button
                  type="button"
                  onClick={handleParseSnippet}
                  className="px-3 py-2 rounded-lg text-xs font-semibold bg-zinc-900 dark:bg-[#1F2736] hover:bg-amber-500 hover:text-zinc-950 text-zinc-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Extract IDs
                </button>
              </div>
            </div>

            {/* Publisher ID */}
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                Google AdSense Publisher ID
              </span>
              <input
                type="text"
                value={clientIdInput}
                onChange={(e) => setClientIdInput(e.target.value)}
                placeholder="ca-pub-1234567890123456"
                className="w-full px-3 py-2 rounded-lg text-xs font-mono bg-white dark:bg-[#0A0D12] border border-zinc-300 dark:border-[#283142] text-zinc-900 dark:text-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500"
              />
              <span className="block text-[11px] text-zinc-500 dark:text-zinc-400">
                Found in Google AdSense → Account → Settings → Account Information.
              </span>
            </label>

            {/* 3 Ad Unit Slot IDs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Banner 1 Slot ID (Top)
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={slot1Input}
                  onChange={(e) => setSlot1Input(e.target.value)}
                  placeholder="e.g. 1234567890"
                  className="w-full px-3 py-2 rounded-lg text-xs font-mono bg-white dark:bg-[#0A0D12] border border-zinc-300 dark:border-[#283142] text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Banner 2 Slot ID (Mid-Page)
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={slot2Input}
                  onChange={(e) => setSlot2Input(e.target.value)}
                  placeholder="e.g. 2345678901"
                  className="w-full px-3 py-2 rounded-lg text-xs font-mono bg-white dark:bg-[#0A0D12] border border-zinc-300 dark:border-[#283142] text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Banner 3 Slot ID (Footer)
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={slot3Input}
                  onChange={(e) => setSlot3Input(e.target.value)}
                  placeholder="e.g. 3456789012"
                  className="w-full px-3 py-2 rounded-lg text-xs font-mono bg-white dark:bg-[#0A0D12] border border-zinc-300 dark:border-[#283142] text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500"
                />
              </label>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={testMode}
                onChange={(e) => setTestMode(e.target.checked)}
                className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
              />
              <span>
                Enable Google AdSense Test Mode (<code className="font-mono text-[11px]">data-adtest="on"</code>) while testing
              </span>
            </label>

            {/* Deployment Helpers: ads.txt & Public .env variables */}
            <div className="p-4 rounded-xl bg-zinc-100/80 dark:bg-[#0C1017] border border-zinc-200 dark:border-[#242C3B] space-y-2.5">
              <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                Publish for All Public Visitors
              </p>
              <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Saving here activates Google AdSense immediately in your browser. To serve these 3 AdSense units to all public visitors on your deployed domain, copy the environment variables below into your deployment config and upload <code className="font-mono">ads.txt</code> to your site root.
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleCopyEnvConfig}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-[#171E2B] border border-zinc-300 dark:border-[#2B3548] text-zinc-800 dark:text-zinc-200 hover:border-amber-500 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {copiedEnv ? <Check className="w-3.5 h-3.5 text-teal-500" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedEnv ? 'Copied .env Config' : 'Copy .env Config'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadAdsTxt}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-[#171E2B] border border-zinc-300 dark:border-[#2B3548] text-zinc-800 dark:text-zinc-200 hover:border-amber-500 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download ads.txt</span>
                </button>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="pt-4 border-t border-zinc-200 dark:border-[#242C3B] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-[#1B222E] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Connect &amp; Publish AdSense Banners</span>
              </button>
            </div>
          </form>
        ) : (
          /* TAB 2: CUSTOM SPONSOR BANNER EDITOR */
          <form onSubmit={handleSaveCustomForm} className="p-6 space-y-4 overflow-y-auto flex-1">
            {/* 3-Slot Selector Tabs */}
            <div className="grid grid-cols-3 gap-2 p-1 rounded-lg bg-zinc-200/70 dark:bg-[#0A0D12]" role="tablist">
              {banners.map((b) => {
                const active = b.id === selectedId;
                return (
                  <button
                    key={b.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedId(b.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors text-center cursor-pointer whitespace-nowrap truncate ${
                      active
                        ? 'bg-white dark:bg-[#1A212E] text-zinc-900 dark:text-amber-300 shadow-xs'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                    }`}
                  >
                    Banner {b.slotNumber} · {b.adMode === 'adsense' ? 'AdSense' : b.published ? 'Custom' : 'Open'}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-zinc-200 dark:border-[#222936]">
              <div className="text-xs text-zinc-600 dark:text-zinc-400">
                <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                  {currentBanner.slotTitle}
                </span>
                <span aria-hidden="true" className="mx-1.5">·</span>
                <span className="font-mono">{currentBanner.dimensionsLabel}</span>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-800 dark:text-zinc-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={published}
                  onChange={(e) => setPublished(e.target.checked)}
                  className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                />
                <span>Publish Banner Live</span>
              </label>
            </div>

            {errorMsg && (
              <div className="px-3.5 py-2.5 rounded-lg bg-red-500/10 border border-red-500/40 text-xs text-red-700 dark:text-red-300">
                {errorMsg}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Sponsor / Advertiser Name</span>
                <input
                  type="text"
                  value={sponsorName}
                  onChange={(e) => setSponsorName(e.target.value)}
                  placeholder="e.g. CopperLine PCB Fabrication"
                  className="w-full px-3 py-2 rounded-lg text-xs bg-white dark:bg-[#0A0D12] border border-zinc-300 dark:border-[#283142] text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Destination URL (https://)</span>
                <input
                  type="text"
                  value={targetUrl}
                  onChange={(e) => setTargetUrl(e.target.value)}
                  placeholder="https://example.com"
                  className="w-full px-3 py-2 rounded-lg text-xs font-mono bg-white dark:bg-[#0A0D12] border border-zinc-300 dark:border-[#283142] text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500"
                />
              </label>
            </div>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Banner Headline</span>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="Write a clear, concise offer headline"
                className="w-full px-3 py-2 rounded-lg text-xs bg-white dark:bg-[#0A0D12] border border-zinc-300 dark:border-[#283142] text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Ad Copy / Description</span>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the promoted product or service"
                className="w-full px-3 py-2 rounded-lg text-xs bg-white dark:bg-[#0A0D12] border border-zinc-300 dark:border-[#283142] text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500 resize-none"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Action Button Text</span>
                <input
                  type="text"
                  value={ctaLabel}
                  onChange={(e) => setCtaLabel(e.target.value)}
                  placeholder="e.g. Shop Now"
                  className="w-full px-3 py-2 rounded-lg text-xs bg-white dark:bg-[#0A0D12] border border-zinc-300 dark:border-[#283142] text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500"
                />
              </label>

              <div className="space-y-1.5">
                <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Banner Artwork (Optional)</span>
                <div className="flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleUploadImage(file);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-200/80 dark:bg-[#1C2330] hover:bg-zinc-300 dark:hover:bg-[#273145] text-zinc-800 dark:text-zinc-200 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>{imageUrl ? 'Replace Image' : 'Upload Image'}</span>
                  </button>
                  {imageUrl && (
                    <button
                      type="button"
                      onClick={() => setImageUrl('')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Clear</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Banner Accent</span>
              <div className="flex flex-wrap items-center gap-2">
                {ACCENT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setAccent(opt.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs border transition-colors cursor-pointer ${
                      accent === opt.id
                        ? 'border-amber-500 bg-amber-500/10 text-zinc-900 dark:text-zinc-100 font-semibold'
                        : 'border-zinc-300 dark:border-[#283142] text-zinc-600 dark:text-zinc-400'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: opt.swatch }}
                    />
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Footer Actions */}
            <div className="pt-4 border-t border-zinc-200 dark:border-[#242C3B] flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  if (defaultForSlot) onResetBanner(defaultForSlot.id);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/70 dark:hover:bg-[#1B222E] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Slot {currentBanner.slotNumber}</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-[#1B222E] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Custom Banner {currentBanner.slotNumber}</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
