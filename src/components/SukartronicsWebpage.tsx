import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  Cpu,
  Moon,
  Sun,
} from 'lucide-react';
import capabilityIcImg from '../assets/images/capability_ic_macro_1796445248783.jpg';
import heroBenchImg from '../assets/images/hero_sukartronics_bench_1796445248494.jpg';
import { COMPONENTS_CATALOG } from '../data/componentsCatalog';
import {
  ELECTRONICS_GUIDES,
  SUKARTRONICS_FAQS,
} from '../data/educationalContent';
import { FEATURED_STARTER_CIRCUITS } from '../data/presets';
import {
  buildCompareSchemaGraph,
  buildGuideSchemaGraph,
  buildHomeSchemaGraph,
  buildInfoPageSchemaGraph,
  CANONICAL_ORIGIN,
  OG_IMAGE_URL,
} from '../data/seoSchema';
import { ComponentCategory } from '../types/circuit';
import { AdBannerSlotData } from '../utils/adBannerStorage';
import { AdSenseConfig } from '../utils/adsense';
import { AnimatePresence, motion } from 'motion/react';
import { AdBannerSlot } from './AdBannerSlot';
import {
  CartoonCharactersParade,
  CartoonWorkflowReel,
  LedSparkSvg,
  TimerBotSvg,
} from './CartoonMotionScenes';
import { LegalPagesView, SimulatorComparisonTable, WebpageSubPage } from './LegalPagesView';
import { LiveEditingScrollShow } from './LiveEditingScrollShow';
import {
  DraftingBoxReveal,
  HeroParallaxFrame,
  KineticCard,
  KineticCountUp,
  KineticMarqueeStrip,
  KineticWaveformDivider,
  LiveOscilloscopeGraphic,
  LiveRoutingGraphic,
  LiveTypedText,
  MOTION_EASE,
  MotionScrollProgress,
  RevealStage,
  SignalTraceBackdrop,
} from './MotionPrimitives';

interface SukartronicsWebpageProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onLaunchWorkbench: () => void;
  onLaunchWithTemplate: (presetId: string) => void;
  onLaunchWithComponent: (componentType: string) => void;
  savedProjectsCount: number;
  adBanners: AdBannerSlotData[];
  adsenseConfig: AdSenseConfig;
  onOpenSupportModal: () => void;
}

const COOKIE_NOTICE_STORAGE_KEY = 'sukartronics_cookie_notice_v1';

const CATALOG_TABS: { id: 'all' | ComponentCategory; label: string }[] = [
  { id: 'all', label: 'Featured' },
  { id: 'boards', label: 'MCUs' },
  { id: 'ics', label: 'Logic & ICs' },
  { id: 'power', label: 'Power' },
  { id: 'sensors', label: 'Sensors' },
  { id: 'displays', label: 'Displays' },
];

const QUICK_FORMULAS = [
  {
    label: 'LED Series Resistor',
    formula: 'R = (V_s − V_f) / I',
    note: '220 Ω for red LED on 5V (~13.6 mA)',
  },
  {
    label: 'NE555 Astable Freq',
    formula: 'f = 1.44 / ((R1 + 2R2) × C)',
    note: 'Add 10 nF cap on pin 5 (CTRL)',
  },
  {
    label: '10-Bit ADC Voltage',
    formula: 'V = (ADC / 1023) × V_ref',
    note: '~4.88 mV per step at 5.0 V Vref',
  },
  {
    label: 'RC Low-Pass Cutoff',
    formula: 'f_c = 1 / (2π × R × C)',
    note: '10 kΩ + 100 nF yields ~159 Hz',
  },
];

function parseRouteToSubPage(hash: string, pathname = ''): WebpageSubPage {
  const fromHash = (hash || '').replace(/^#\/?/, '').trim().toLowerCase();
  const fromPath = (pathname || '').replace(/^\/+|\/+$/g, '').trim().toLowerCase();
  const cleaned = fromHash || fromPath;
  if (cleaned === 'compare' || cleaned === 'alternatives') return { type: 'compare' };
  if (cleaned === 'about') return { type: 'about' };
  if (cleaned === 'privacy' || cleaned === 'privacy-policy') return { type: 'privacy' };
  if (cleaned === 'terms' || cleaned === 'terms-of-service' || cleaned === 'disclaimer') {
    return { type: 'terms' };
  }
  if (cleaned === 'contact' || cleaned === 'contact-us') return { type: 'contact' };
  if (cleaned.startsWith('guide/')) {
    const slug = cleaned.slice('guide/'.length);
    if (ELECTRONICS_GUIDES.some((g) => g.slug === slug)) {
      return { type: 'guide', slug };
    }
  }
  return { type: 'home' };
}

function subPageToPath(page: WebpageSubPage): string {
  switch (page.type) {
    case 'compare':
      return '/compare';
    case 'about':
      return '/about';
    case 'privacy':
      return '/privacy-policy';
    case 'terms':
      return '/terms';
    case 'contact':
      return '/contact';
    case 'guide':
      return `/guide/${page.slug}`;
    default:
      return '/';
  }
}

function getSubPageTitle(page: WebpageSubPage): string {
  switch (page.type) {
    case 'compare':
      return 'Sukartronics vs Tinkercad, Wokwi & Falstad — Compare';
    case 'about':
      return 'About Sukartronics — Online Circuit Simulator';
    case 'privacy':
      return 'Privacy Policy & Local Storage — Sukartronics';
    case 'terms':
      return 'Terms of Service & Disclaimer — Sukartronics';
    case 'contact':
      return 'Contact & Support — Sukartronics';
    case 'guide': {
      const guide = ELECTRONICS_GUIDES.find((g) => g.slug === page.slug);
      return guide
        ? `${guide.title} — Sukartronics`
        : 'Electronics Engineering Guide — Sukartronics';
    }
    default:
      return 'Sukartronics — Free Online Circuit & Arduino Simulator';
  }
}

function getSubPageDescription(page: WebpageSubPage): string {
  switch (page.type) {
    case 'compare':
      return 'Compare Sukartronics vs Tinkercad Circuits, Wokwi, and Falstad across breadboards, live ERC, Arduino C++, Intel HEX export, BOM, and no-login privacy.';
    case 'about':
      return 'Learn about Sukartronics, a free browser-native Arduino C++ circuit simulator with 1,100+ electronic parts, live ERC, and practical engineering guides.';
    case 'privacy':
      return 'Read how Sukartronics stores your circuits and Arduino C++ code locally in your browser without user accounts, plus ad cookie controls.';
    case 'terms':
      return 'Review the Terms of Service and hardware safety disclaimer for the Sukartronics online circuit simulator, ERC checker, and Intel HEX firmware builder.';
    case 'contact':
      return 'Report circuit simulator bugs, request new microcontrollers or ICs for the catalog, and reach the Sukartronics support tracker anytime.';
    case 'guide': {
      const guide = ELECTRONICS_GUIDES.find((g) => g.slug === page.slug);
      return guide
        ? guide.bluf
        : 'Practical electronics engineering reference guide on Sukartronics.';
    }
    default:
      return 'Simulate Arduino C++, wire 170–830 tie breadboards, check ERC, and export Intel HEX or BOM across 1,100+ parts—free in your browser with no login required.';
  }
}

export const SukartronicsWebpage: React.FC<SukartronicsWebpageProps> = ({
  isDark,
  onToggleTheme,
  onLaunchWorkbench,
  onLaunchWithTemplate,
  onLaunchWithComponent,
  savedProjectsCount,
  adBanners,
  adsenseConfig,
  onOpenSupportModal,
}) => {
  const [subPage, setSubPage] = useState<WebpageSubPage>(() =>
    typeof window !== 'undefined'
      ? parseRouteToSubPage(window.location.hash, window.location.pathname)
      : { type: 'home' }
  );
  const [activeCatalogTab, setActiveCatalogTab] = useState<'all' | ComponentCategory>('all');
  const [heroImgError, setHeroImgError] = useState(false);
  const [icImgError, setIcImgError] = useState(false);
  const [openFaqIndices, setOpenFaqIndices] = useState<Record<number, boolean>>({
    0: true,
    1: true,
  });
  const [cookieNoticeDismissed, setCookieNoticeDismissed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(COOKIE_NOTICE_STORAGE_KEY) === 'accepted';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const handleLocationChange = () => {
      const next = parseRouteToSubPage(window.location.hash, window.location.pathname);
      setSubPage(next);
      if (next.type !== 'home') {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    };
    window.addEventListener('hashchange', handleLocationChange);
    window.addEventListener('popstate', handleLocationChange);
    return () => {
      window.removeEventListener('hashchange', handleLocationChange);
      window.removeEventListener('popstate', handleLocationChange);
    };
  }, []);

  useEffect(() => {
    try {
      const routePath = subPageToPath(subPage);
      const canonicalUrl = `${CANONICAL_ORIGIN}${routePath}`;
      const nextTitle = getSubPageTitle(subPage);
      const nextDesc = getSubPageDescription(subPage);
      document.title = nextTitle;

      let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.rel = 'canonical';
        document.head.appendChild(canonical);
      }
      canonical.href = canonicalUrl;

      let ogUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
      if (!ogUrl) {
        ogUrl = document.createElement('meta');
        ogUrl.setAttribute('property', 'og:url');
        document.head.appendChild(ogUrl);
      }
      ogUrl.content = canonicalUrl;

      const metaDesc = document.querySelector<HTMLMetaElement>('meta[name="description"]');
      if (metaDesc) metaDesc.content = nextDesc;

      const ogTitle = document.querySelector<HTMLMetaElement>('meta[property="og:title"]');
      if (ogTitle) ogTitle.content = nextTitle;

      const ogDesc = document.querySelector<HTMLMetaElement>('meta[property="og:description"]');
      if (ogDesc) ogDesc.content = nextDesc;

      const ogImage = document.querySelector<HTMLMetaElement>('meta[property="og:image"]');
      if (ogImage) ogImage.content = OG_IMAGE_URL;

      const twTitle = document.querySelector<HTMLMetaElement>('meta[name="twitter:title"]');
      if (twTitle) twTitle.content = nextTitle;

      const twDesc = document.querySelector<HTMLMetaElement>('meta[name="twitter:description"]');
      if (twDesc) twDesc.content = nextDesc;

      const twImage = document.querySelector<HTMLMetaElement>('meta[name="twitter:image"]');
      if (twImage) twImage.content = OG_IMAGE_URL;

      let jsonLdEl = document.getElementById('sukartronics-jsonld') as HTMLScriptElement | null;
      if (!jsonLdEl) {
        jsonLdEl =
          document.querySelector<HTMLScriptElement>('script[type="application/ld+json"]') ??
          document.createElement('script');
        jsonLdEl.id = 'sukartronics-jsonld';
        jsonLdEl.type = 'application/ld+json';
        if (!jsonLdEl.parentNode) {
          document.head.appendChild(jsonLdEl);
        }
      }

      let schemaGraph: Record<string, unknown>;
      if (subPage.type === 'guide') {
        const guide =
          ELECTRONICS_GUIDES.find((g) => g.slug === subPage.slug) ?? ELECTRONICS_GUIDES[0];
        schemaGraph = buildGuideSchemaGraph(guide);
      } else if (subPage.type === 'compare') {
        schemaGraph = buildCompareSchemaGraph(nextTitle, nextDesc);
      } else if (
        subPage.type === 'about' ||
        subPage.type === 'contact' ||
        subPage.type === 'privacy' ||
        subPage.type === 'terms'
      ) {
        schemaGraph = buildInfoPageSchemaGraph(subPage.type, nextTitle, nextDesc, routePath);
      } else {
        schemaGraph = buildHomeSchemaGraph();
      }
      jsonLdEl.textContent = JSON.stringify(schemaGraph);
    } catch {
      // Ignore restricted DOM environments
    }
  }, [subPage]);

  const navigateToSubPage = useCallback((nextPage: WebpageSubPage, sectionAnchor?: string) => {
    setSubPage(nextPage);
    if (typeof window !== 'undefined') {
      const targetUrl =
        nextPage.type === 'home' && sectionAnchor
          ? `/#${sectionAnchor}`
          : subPageToPath(nextPage);
      try {
        window.history.pushState(null, '', targetUrl);
      } catch {
        // Ignore history restrictions in sandboxed environments
      }
    }

    if (nextPage.type === 'home' && sectionAnchor) {
      window.setTimeout(() => {
        const el = document.getElementById(sectionAnchor);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 30);
    } else if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleDismissCookieNotice = useCallback(() => {
    setCookieNoticeDismissed(true);
    try {
      window.localStorage.setItem(COOKIE_NOTICE_STORAGE_KEY, 'accepted');
    } catch {
      // Ignore storage failures in private browsing modes
    }
  }, []);

  const toggleFaq = useCallback((index: number) => {
    setOpenFaqIndices((prev) => ({ ...prev, [index]: !prev[index] }));
  }, []);

  const previewParts = useMemo(() => {
    const list =
      activeCatalogTab === 'all'
        ? COMPONENTS_CATALOG.filter((c) =>
            [
              'arduino-uno',
              'esp32-devkit',
              'stm32-bluepill',
              'ic-ne555',
              'ic-74hc595',
              'ic-lm358',
              'ic-l293d',
              'oled-ssd1306',
              'bme680-sensor',
              'resistor',
              'mosfet-irfz44n',
              'reg-lm2596',
            ].includes(c.type)
          )
        : COMPONENTS_CATALOG.filter((c) => c.category === activeCatalogTab);

    return list.slice(0, 8);
  }, [activeCatalogTab]);

  const banner1 = adBanners[0];
  const banner2 = adBanners[1];
  const banner3 = adBanners[2];

  return (
    <div className="min-h-dvh w-full overflow-x-clip bg-[var(--sk-bg)] text-[var(--sk-ink)] scroll-smooth transition-colors duration-300">
      {/* Frosted Architectural Header */}
      <header className="sk-header sticky top-0 z-30">
        <div className="max-w-[1220px] mx-auto px-5 sm:px-8 h-16 flex flex-nowrap items-center justify-between gap-4">
          {/* Brand Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              navigateToSubPage({ type: 'home' });
            }}
            className="inline-flex items-center gap-2.5 font-display text-[17px] font-bold tracking-[-0.02em] text-[var(--sk-ink)] whitespace-nowrap shrink-0 hover:opacity-90 transition-opacity"
          >
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
              <rect
                x="1.5"
                y="1.5"
                width="21"
                height="21"
                rx="6"
                className="fill-[#111318] dark:fill-[#121722] stroke-[#E9AA4B]/70"
                strokeWidth="1.4"
              />
              <path
                d="M6.5 16.5V11L11 6.5H17.5"
                stroke="#E9AA4B"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M11.5 17.5H17.5V12.5"
                stroke="#14C99A"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="6.5" cy="16.5" r="2" fill="#E9AA4B" />
              <circle cx="17.5" cy="6.5" r="2" fill="#E9AA4B" />
              <circle cx="17.5" cy="12.5" r="2" fill="#14C99A" />
            </svg>
            <span>Sukartronics</span>
          </a>

          {/* Primary Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-1 rounded-full border border-[var(--sk-border)] bg-[var(--sk-surface)]/70 px-1.5 py-1 text-[13px] font-medium text-[var(--sk-ink-muted)]"
          >
            {(
              [
                { label: 'Guides', href: '#guides', action: () => navigateToSubPage({ type: 'home' }, 'guides'), active: false },
                { label: 'Catalog', href: '#catalog', action: () => navigateToSubPage({ type: 'home' }, 'catalog'), active: false },
                { label: 'Templates', href: '#templates', action: () => navigateToSubPage({ type: 'home' }, 'templates'), active: false },
                { label: 'Compare', href: '/compare', action: () => navigateToSubPage({ type: 'compare' }), active: subPage.type === 'compare' },
                { label: 'About', href: '/about', action: () => navigateToSubPage({ type: 'about' }), active: subPage.type === 'about' },
              ] as const
            ).map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={(e) => {
                  e.preventDefault();
                  item.action();
                }}
                className={`px-3.5 py-1.5 rounded-full transition-colors whitespace-nowrap shrink-0 ${
                  item.active
                    ? 'bg-[var(--sk-accent-soft)] text-[var(--sk-accent)] font-semibold'
                    : 'hover:text-[var(--sk-ink)] hover:bg-[var(--sk-surface-inset)]'
                }`}
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Right Controls: Theme Toggle + Primary Launch CTA */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              title={isDark ? 'Switch to light drafting theme' : 'Switch to dark obsidian theme'}
              aria-label={isDark ? 'Switch to light drafting theme' : 'Switch to dark obsidian theme'}
              className="p-2 rounded-xl border border-[var(--sk-border)] bg-[var(--sk-surface)]/80 text-[var(--sk-ink-muted)] hover:text-[var(--sk-ink)] hover:border-[var(--sk-border-strong)] transition-colors cursor-pointer shrink-0"
            >
              {isDark ? <Sun className="w-4 h-4 text-[#E9AA4B]" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onLaunchWorkbench}
              className="sk-btn-primary motion-btn-sheen inline-flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-4.5 py-2 rounded-xl text-xs sm:text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Open Workbench</span>
              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            </button>
          </div>
        </div>
        <MotionScrollProgress />
      </header>

      <main id="top" className="max-w-[1220px] mx-auto px-5 sm:px-8">
        {subPage.type !== 'home' ? (
          <LegalPagesView
            page={subPage}
            onNavigate={(next) => navigateToSubPage(next)}
            onLaunchWorkbench={onLaunchWorkbench}
            onLaunchWithTemplate={onLaunchWithTemplate}
            onLaunchWithComponent={onLaunchWithComponent}
            onOpenSupportModal={onOpenSupportModal}
          />
        ) : (
          <>
            {/* SECTION 1: FLAGSHIP HERO ABOVE THE FOLD */}
            <section className="relative pt-12 sm:pt-16 lg:pt-20 pb-12 sm:pb-16">
              <SignalTraceBackdrop />
              <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
                {/* Editorial Copy Column */}
                <div className="lg:col-span-6 space-y-7">
                  <div className="space-y-5">
                    <motion.p
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.42, ease: MOTION_EASE }}
                      className="text-[11px] font-mono font-semibold uppercase tracking-[0.16em] text-[#B86B11] dark:text-[#E9AA4B]"
                    >
                      Browser-Native Microcontroller &amp; PCB Studio
                    </motion.p>
                    <motion.h1
                      initial={{ opacity: 0, y: 18 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.56, delay: 0.05, ease: MOTION_EASE }}
                      className="font-display font-bold tracking-[-0.035em] text-[var(--sk-ink)] leading-[1.03] text-balance"
                      style={{ fontSize: 'clamp(2.35rem, 4.4vw, 3.65rem)' }}
                    >
                      Design, wire, and compile embedded hardware in one studio.
                    </motion.h1>
                    <motion.p
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.52, delay: 0.12, ease: MOTION_EASE }}
                      className="text-[15.5px] sm:text-base text-[var(--sk-ink-muted)] leading-[1.68] max-w-[54ch]"
                    >
                      Wire 170-, 400-, and 830-tie solderless breadboards across {COMPONENTS_CATALOG.length.toLocaleString()}+ components, catch hazards with live Electrical Rule Checks, simulate Arduino C++ firmware, and export Intel HEX or BOM—free with no login.
                    </motion.p>
                  </div>

                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.48, delay: 0.18, ease: MOTION_EASE }}
                    className="flex flex-wrap items-center gap-3.5"
                  >
                    <button
                      type="button"
                      onClick={onLaunchWorkbench}
                      className="sk-btn-primary motion-btn-sheen inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Launch Circuit Workbench</span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </button>
                    <a
                      href="#guides"
                      onClick={(e) => {
                        e.preventDefault();
                        navigateToSubPage({ type: 'home' }, 'guides');
                      }}
                      className="sk-btn-ghost inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0"
                    >
                      <span>Read Engineering Guides</span>
                    </a>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.45, delay: 0.25, ease: MOTION_EASE }}
                    className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-mono text-[var(--sk-ink-subtle)]"
                  >
                    <span>No account required</span>
                    <span aria-hidden="true" className="opacity-40">/</span>
                    <span>{savedProjectsCount} local saves</span>
                    <span aria-hidden="true" className="opacity-40">/</span>
                    <span>JSON, BOM &amp; Intel .hex</span>
                  </motion.div>
                </div>

                {/* Dominant Obsidian PCB Macro Showcase with Playful Animated Buddies */}
                <div className="lg:col-span-6 relative">
                  <motion.div
                    aria-hidden="true"
                    animate={{ y: [0, -10, 0], rotate: [-4, 3, -4] }}
                    transition={{ duration: 3.1, repeat: Infinity, ease: 'easeInOut' }}
                    className="pointer-events-none hidden sm:flex absolute -top-8 -right-4 z-20 flex-col items-center"
                  >
                    <span className="px-2 py-0.5 rounded-full bg-[#14C99A] text-[#04130F] font-mono text-[10px] font-bold shadow-md mb-1">
                      5V ON!
                    </span>
                    <LedSparkSvg className="w-14 h-18 drop-shadow-[0_10px_18px_rgba(20,201,154,0.4)]" />
                  </motion.div>

                  <motion.div
                    aria-hidden="true"
                    animate={{ y: [0, -7, 0], rotate: [3, -3, 3] }}
                    transition={{ duration: 3.7, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
                    className="pointer-events-none hidden sm:flex absolute -top-9 -left-5 z-20 flex-col items-center"
                  >
                    <TimerBotSvg className="w-16 h-16 drop-shadow-[0_12px_20px_rgba(0,0,0,0.45)]" />
                  </motion.div>

                  <HeroParallaxFrame className="w-full aspect-[16/11]">
                    {!heroImgError ? (
                      <img
                        src={heroBenchImg}
                        alt="Sukartronics precision microcontroller board with gold ENIG traces and DIP ICs"
                        referrerPolicy="no-referrer"
                        onError={() => setHeroImgError(true)}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.025]"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-[#090C11]">
                        <Cpu className="w-10 h-10 text-[#E9AA4B] mb-3" />
                        <p className="font-display text-base font-semibold text-zinc-100">
                          Sukartronics Hardware Workbench
                        </p>
                      </div>
                    )}
                  </HeroParallaxFrame>
                </div>
              </div>

              {/* Crisp 4-Column Hardware Specification Strip */}
              <div className="mt-14 pt-8 border-t border-[var(--sk-border)] grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
                {[
                  {
                    value: String(COMPONENTS_CATALOG.length),
                    node: <KineticCountUp value={COMPONENTS_CATALOG.length} suffix="+" />,
                    label: 'Components, MCUs & DIP ICs with live custom values',
                  },
                  {
                    value: 'A* PCB',
                    node: 'A* PCB',
                    label: 'Obstacle-avoiding orthogonal copper trace routing',
                  },
                  {
                    value: '.HEX',
                    node: 'Intel .HEX',
                    label: 'Built-in C++ compiler, AVRDUDE & Web Serial upload',
                  },
                  {
                    value: '170–830',
                    node: '170–830',
                    label: 'Solderless breadboard grids with live strip tracing',
                  },
                ].map((stat, idx) => (
                  <motion.div
                    key={stat.value}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, delay: 0.22 + idx * 0.05, ease: MOTION_EASE }}
                    className={`space-y-1.5 ${idx > 0 ? 'lg:border-l lg:border-[var(--sk-border)] lg:pl-7' : ''}`}
                  >
                    <p className="font-display text-2xl sm:text-[28px] font-bold tracking-[-0.025em] text-[var(--sk-ink)] tabular-nums">
                      {stat.node}
                    </p>
                    <p className="text-xs leading-relaxed text-[var(--sk-ink-muted)]">
                      {stat.label}
                    </p>
                  </motion.div>
                ))}
              </div>
            </section>

            <KineticMarqueeStrip />

            {/* INTERACTIVE CARTOON ELECTRONICS SQUAD */}
            <CartoonCharactersParade />

            {/* SCROLL-CHOREOGRAPHED CARTOON STORYBOARD REEL */}
            <CartoonWorkflowReel onLaunchWorkbench={onLaunchWorkbench} />

            {/* LIVE INTERACTIVE EDITING SHOWCASE */}
            <LiveEditingScrollShow onLaunchWorkbench={onLaunchWorkbench} />

            {/* Optional Verified Google AdSense Unit 1 */}
            {banner1 && <AdBannerSlot banner={banner1} adsenseConfig={adsenseConfig} />}

            <KineticWaveformDivider variant="pulse" />

            {/* SECTION 2: CORE CAPABILITIES (Refined Editorial Bento) */}
            <section id="capabilities" className="py-12 sm:py-16">
              <DraftingBoxReveal accent="amber" className="max-w-2xl mb-12">
                <div className="space-y-3">
                  <p className="text-[11px] font-mono font-semibold text-[#B86B11] dark:text-[#E9AA4B]">
                    <LiveTypedText text="Platform Capabilities" />
                  </p>
                  <h2 className="font-display text-2xl sm:text-[34px] font-bold tracking-[-0.028em] text-[var(--sk-ink)] leading-[1.12] text-balance">
                    Engineered for circuit drafting, breadboard prototyping, and firmware verification.
                  </h2>
                  <p className="text-[15px] text-[var(--sk-ink-muted)] leading-relaxed">
                    Build and verify embedded hardware without desktop installs: place customizable parts, snap leads onto 170/400/830-tie breadboards, catch wiring hazards with live ERC, simulate Arduino C++, and export Intel HEX and BOM files.
                  </p>
                </div>
              </DraftingBoxReveal>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Capability 01 */}
                <KineticCard delay={0} className="group lg:col-span-7 rounded-2xl flex flex-col">
                  <div className="relative z-10 p-6 sm:p-8 space-y-3">
                    <span className="font-mono text-[11px] font-semibold tracking-wider text-[#B86B11] dark:text-[#E9AA4B]">
                      01 / COMPONENT LIBRARY
                    </span>
                    <h3 className="font-display text-xl font-bold tracking-[-0.02em] text-[var(--sk-ink)]">
                      {COMPONENTS_CATALOG.length.toLocaleString()}-Part Catalog &amp; Live Custom Values
                    </h3>
                    <p className="text-sm text-[var(--sk-ink-muted)] leading-relaxed max-w-[58ch]">
                      Place Arduino, ESP32, STM32, RP2040, 74HC/CD4000 logic ICs, op-amps, power MOSFETs, sensors, and passives onto the canvas. Edit exact resistance, capacitance, voltage, clock frequency, or designators live in the inspector.
                    </p>
                  </div>
                  <div className="relative z-10 mt-auto aspect-[16/9] max-h-[250px] w-full border-t border-[var(--sk-border)] bg-[#07090E] overflow-hidden">
                    {!icImgError ? (
                      <img
                        src={capabilityIcImg}
                        alt="Assorted electronic components, DIP integrated circuits, OLED screen, and resistors"
                        referrerPolicy="no-referrer"
                        onError={() => setIcImgError(true)}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.035]"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-zinc-400 text-xs font-mono">
                        {COMPONENTS_CATALOG.length.toLocaleString()} Electronic Components &amp; ICs
                      </div>
                    )}
                  </div>
                </KineticCard>

                {/* Capability 02 */}
                <KineticCard delay={0.06} className="lg:col-span-5 rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
                  <div className="relative z-10 space-y-3">
                    <span className="font-mono text-[11px] font-semibold tracking-wider text-[#0A8A68] dark:text-[#14C99A]">
                      02 / AUTOROUTING
                    </span>
                    <h3 className="font-display text-xl font-bold tracking-[-0.02em] text-[var(--sk-ink)]">
                      Obstacle-Avoiding Wiring &amp; Breadboards
                    </h3>
                    <p className="text-sm text-[var(--sk-ink-muted)] leading-relaxed">
                      Traces route cleanly around IC footprints on an under-board copper layer so wires never obscure silkscreen labels. Snap leads onto 170-, 400-, or 830-tie breadboards with live copper strip tracing.
                    </p>
                  </div>

                  <div className="relative z-10">
                    <LiveRoutingGraphic />
                  </div>

                  <div className="relative z-10 pt-5 border-t border-[var(--sk-border)] space-y-2.5 text-xs font-mono">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[var(--sk-ink-subtle)]">Routing</span>
                      <span className="text-[var(--sk-ink)] font-medium">Grid A* Orthogonal</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[var(--sk-ink-subtle)]">Breadboards</span>
                      <span className="text-[var(--sk-ink)] font-medium">170 / 400 / 830 Tie</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[var(--sk-ink-subtle)]">Navigation</span>
                      <span className="text-[var(--sk-ink)] font-medium">Pinch Zoom + Pan</span>
                    </div>
                  </div>
                </KineticCard>

                {/* Capability 03 */}
                <KineticCard delay={0.09} className="lg:col-span-5 rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
                  <div className="relative z-10 space-y-3">
                    <span className="font-mono text-[11px] font-semibold tracking-wider text-[#0A8A68] dark:text-[#14C99A]">
                      03 / LIVE SIMULATION
                    </span>
                    <h3 className="font-display text-xl font-bold tracking-[-0.02em] text-[var(--sk-ink)]">
                      C++ Runtime &amp; Serial Monitor
                    </h3>
                    <p className="text-sm text-[var(--sk-ink-muted)] leading-relaxed">
                      Write Arduino C++ alongside your schematic and watch LEDs, servos, OLED displays, 7-segment readouts, buzzers, and interactive sensors respond in real time.
                    </p>
                  </div>
                  <div className="relative z-10">
                    <LiveOscilloscopeGraphic />
                  </div>
                  <div className="relative z-10 pt-5 border-t border-[var(--sk-border)] text-xs font-mono space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[var(--sk-ink-subtle)]">Syntax</span>
                      <span className="text-[var(--sk-ink)] font-medium">Arduino C++ / AVR</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[var(--sk-ink-subtle)]">Inputs</span>
                      <span className="text-[var(--sk-ink)] font-medium">Pots, Switches, Sensors</span>
                    </div>
                  </div>
                </KineticCard>

                {/* Capability 04 */}
                <KineticCard delay={0.12} className="lg:col-span-7 rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
                  <div className="relative z-10 space-y-3">
                    <span className="font-mono text-[11px] font-semibold tracking-wider text-[#B86B11] dark:text-[#E9AA4B]">
                      04 / HARDWARE BRIDGE
                    </span>
                    <h3 className="font-display text-xl font-bold tracking-[-0.02em] text-[var(--sk-ink)]">
                      Compile, Intel HEX Flashing &amp; Local Projects
                    </h3>
                    <p className="text-sm text-[var(--sk-ink-muted)] leading-relaxed max-w-[58ch]">
                      Verify syntax and inspect Flash/SRAM usage with the dedicated Compile deck, then download a standard Intel .hex image ready for AVRDUDE or Web Serial flashing. Save unlimited workspaces locally or export portable JSON backups anytime.
                    </p>
                  </div>

                  <div className="relative z-10 grid grid-cols-3 gap-3">
                    {[
                      { k: 'BINARY', v: 'Intel HEX-86' },
                      { k: 'UPLOAD', v: 'Web Serial USB' },
                      { k: 'EXPORT', v: 'CSV BOM & JSON' },
                    ].map((chip) => (
                      <div
                        key={chip.k}
                        className="rounded-xl border border-[var(--sk-border)] bg-[var(--sk-surface-inset)] px-4 py-3"
                      >
                        <div className="font-mono text-[10px] tracking-wider text-[var(--sk-ink-subtle)]">
                          {chip.k}
                        </div>
                        <div className="font-display text-sm font-semibold text-[var(--sk-ink)] mt-0.5">
                          {chip.v}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="relative z-10 pt-5 border-t border-[var(--sk-border)] flex flex-wrap items-center justify-between gap-4">
                    <span className="text-xs font-mono text-[var(--sk-ink-subtle)]">
                      Zero cloud lock-in · 100% browser storage
                    </span>
                    <button
                      type="button"
                      onClick={onLaunchWorkbench}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B86B11] dark:text-[#E9AA4B] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>Try Compiler &amp; HEX Export</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </KineticCard>
              </div>
            </section>

            <KineticWaveformDivider variant="square" />

            {/* SECTION 3: ENGINEERING GUIDES */}
            <section id="guides" className="py-12 sm:py-16">
              <DraftingBoxReveal accent="teal" className="max-w-2xl mb-12">
                <div className="space-y-3">
                  <p className="text-[11px] font-mono font-semibold text-[#0A8A68] dark:text-[#14C99A]">
                    <LiveTypedText text="Electronics Engineering Library" />
                  </p>
                  <h2 className="font-display text-2xl sm:text-[34px] font-bold tracking-[-0.028em] text-[var(--sk-ink)] leading-[1.12] text-balance">
                    Practical circuit design guides, pinout references, and firmware walkthroughs.
                  </h2>
                  <p className="text-[15px] text-[var(--sk-ink-muted)] leading-relaxed">
                    Every guide combines plain-language hardware theory, component sizing equations, and wiring habits you can test straight inside the Sukartronics canvas.
                  </p>
                </div>
              </DraftingBoxReveal>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {ELECTRONICS_GUIDES.map((guide, idx) => (
                  <KineticCard
                    as="article"
                    key={guide.slug}
                    delay={Math.min(idx * 0.04, 0.16)}
                    className="rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-5"
                  >
                    <div className="relative z-10 space-y-3.5">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[var(--sk-ink-subtle)]">
                        <span className="inline-flex items-center gap-2">
                          <span className="text-[#B86B11] dark:text-[#E9AA4B] font-semibold">
                            {guide.number}
                          </span>
                          <span aria-hidden="true">/</span>
                          <span>{guide.category}</span>
                        </span>
                        <span className="tabular-nums">{guide.readingTime}</span>
                      </div>
                      <h3 className="font-display text-[19px] font-bold tracking-[-0.015em] text-[var(--sk-ink)] leading-snug">
                        <a
                          href={`/guide/${guide.slug}`}
                          onClick={(e) => {
                            e.preventDefault();
                            navigateToSubPage({ type: 'guide', slug: guide.slug });
                          }}
                          className="hover:text-[#B86B11] dark:hover:text-[#E9AA4B] transition-colors"
                        >
                          {guide.title}
                        </a>
                      </h3>
                      <p className="text-sm text-[var(--sk-ink-muted)] leading-relaxed">
                        {guide.bluf}
                      </p>
                      <p className="text-xs text-[var(--sk-ink-muted)] pt-3 border-t border-[var(--sk-border)] leading-relaxed">
                        <strong className="font-semibold text-[var(--sk-ink)]">Key takeaway: </strong>
                        {guide.keyTakeaway}
                      </p>
                    </div>

                    <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => navigateToSubPage({ type: 'guide', slug: guide.slug })}
                        className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-semibold text-[#B86B11] dark:text-[#E9AA4B] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
                      >
                        <BookOpen className="w-3.5 h-3.5 shrink-0" />
                        <span>Read Full Guide</span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                      </button>

                      {guide.relatedPresetId && (
                        <button
                          type="button"
                          onClick={() => onLaunchWithTemplate(guide.relatedPresetId!)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[var(--sk-ink-muted)] hover:text-[var(--sk-ink)] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <span>Open Circuit</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </KineticCard>
                ))}
              </div>

              {/* Essential Bench Formulas Reference Strip */}
              <RevealStage delay={0.06} className="sk-surface mt-8 rounded-2xl p-6 sm:p-7">
                <div className="mb-5 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-[var(--sk-ink)]">
                    Essential Bench Formulas Reference
                  </h3>
                  <span className="text-xs text-[var(--sk-ink-subtle)] font-mono">
                    Standard sizing equations for breadboard &amp; MCU circuits
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  {QUICK_FORMULAS.map((item) => (
                    <div
                      key={item.label}
                      className="rounded-xl border border-[var(--sk-border)] bg-[var(--sk-surface-inset)] p-4 space-y-2 transition-colors hover:border-[var(--sk-accent)]/40"
                    >
                      <p className="text-[11px] font-medium text-[var(--sk-ink-subtle)] uppercase tracking-wider">
                        {item.label}
                      </p>
                      <p className="font-mono text-[13px] font-semibold text-[#B86B11] dark:text-[#E9AA4B]">
                        {item.formula}
                      </p>
                      <p className="text-[11px] text-[var(--sk-ink-muted)] leading-snug">
                        {item.note}
                      </p>
                    </div>
                  ))}
                </div>
              </RevealStage>
            </section>

            {/* Optional Verified Google AdSense Unit 2 */}
            {banner2 && <AdBannerSlot banner={banner2} adsenseConfig={adsenseConfig} />}

            <KineticWaveformDivider variant="pulse" />

            {/* SECTION 4: INTERACTIVE COMPONENT CATALOG PREVIEW */}
            <section id="catalog" className="py-12 sm:py-16">
              <RevealStage className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
                <div className="space-y-3 max-w-xl">
                  <p className="text-[11px] font-mono font-semibold text-[#B86B11] dark:text-[#E9AA4B]">
                    <LiveTypedText text="Hardware Library" />
                  </p>
                  <h2 className="font-display text-2xl sm:text-[34px] font-bold tracking-[-0.028em] text-[var(--sk-ink)] leading-[1.12] text-balance">
                    Explore {COMPONENTS_CATALOG.length.toLocaleString()} ready-to-wire components and ICs.
                  </h2>
                  <p className="text-sm sm:text-[15px] text-[var(--sk-ink-muted)] leading-relaxed">
                    Drop microcontrollers, DIP logic ICs, power MOSFETs, sensors, OLED displays, and passives onto the canvas, then edit exact values live.
                  </p>
                </div>

                {/* Segmented Filter Control */}
                <div
                  role="tablist"
                  aria-label="Filter component preview by category"
                  className="max-w-full flex flex-nowrap items-center gap-1 p-1 rounded-xl bg-[var(--sk-surface-inset)] border border-[var(--sk-border)] h-scroll-bar"
                >
                  {CATALOG_TABS.map((tab) => {
                    const active = activeCatalogTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setActiveCatalogTab(tab.id)}
                        className={`relative px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'text-[var(--sk-ink)] font-semibold'
                            : 'text-[var(--sk-ink-muted)] hover:text-[var(--sk-ink)]'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="catalog-active-pill"
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            className="absolute inset-0 rounded-lg bg-[var(--sk-surface)] border border-[var(--sk-border-strong)] shadow-xs"
                          />
                        )}
                        <span className="relative z-10">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </RevealStage>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeCatalogTab}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: MOTION_EASE }}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
                >
                  {previewParts.map((part, idx) => (
                    <motion.div
                      key={part.type}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.26, delay: idx * 0.025, ease: MOTION_EASE }}
                      className="sk-card-interactive rounded-2xl p-5 flex flex-col justify-between gap-4 hover:-translate-y-0.5"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2 text-[10.5px] font-mono text-[var(--sk-ink-subtle)]">
                          <span className="text-[#B86B11] dark:text-[#E9AA4B] font-semibold truncate">
                            {part.partNumber || part.shortName}
                          </span>
                          <span className="shrink-0 tabular-nums px-1.5 py-0.5 rounded bg-[var(--sk-surface-inset)] border border-[var(--sk-border)]">
                            {part.pins.length}P
                          </span>
                        </div>
                        <h3 className="font-display text-[15px] font-bold text-[var(--sk-ink)] leading-snug">
                          {part.name}
                        </h3>
                        <p className="text-xs text-[var(--sk-ink-muted)] line-clamp-2 leading-relaxed">
                          {part.description}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => onLaunchWithComponent(part.type)}
                        className="inline-flex items-center justify-between w-full pt-3 border-t border-[var(--sk-border)] text-xs font-semibold text-[var(--sk-ink)] hover:text-[#B86B11] dark:hover:text-[#E9AA4B] transition-colors cursor-pointer"
                      >
                        <span>Place in Workbench</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </motion.div>
                  ))}
                </motion.div>
              </AnimatePresence>
            </section>

            <KineticWaveformDivider variant="square" />

            {/* SECTION 5: STARTER CIRCUIT TEMPLATES */}
            <section id="templates" className="py-12 sm:py-16">
              <RevealStage className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
                <div className="space-y-3 max-w-xl">
                  <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.14em] text-[#B86B11] dark:text-[#E9AA4B]">
                    Starter Schematics
                  </p>
                  <h2 className="font-display text-2xl sm:text-[34px] font-bold tracking-[-0.028em] text-[var(--sk-ink)] leading-[1.12] text-balance">
                    Open a pre-wired template and simulate immediately.
                  </h2>
                  <p className="text-sm sm:text-[15px] text-[var(--sk-ink-muted)] leading-relaxed">
                    Verified net wiring, realistic passive values, and matching Arduino C++ sketches ready to inspect with ERC in one click.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onLaunchWorkbench}
                  className="sk-btn-ghost inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Start Blank Project</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </RevealStage>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {FEATURED_STARTER_CIRCUITS.map((preset, idx) => (
                  <KineticCard
                    key={preset.id}
                    delay={idx * 0.05}
                    className="rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6"
                  >
                    <div className="relative z-10 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[var(--sk-ink-subtle)] tabular-nums">
                        <span className="text-[#0A8A68] dark:text-[#14C99A] font-semibold">
                          {preset.categoryLabel || 'Starter'}
                        </span>
                        <span>
                          {preset.config.components.length} parts · {preset.config.wires.length} traces
                        </span>
                      </div>
                      <h3 className="font-display text-lg font-bold tracking-[-0.015em] text-[var(--sk-ink)]">
                        {preset.name}
                      </h3>
                      <p className="text-sm text-[var(--sk-ink-muted)] leading-relaxed">
                        {preset.summary}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onLaunchWithTemplate(preset.id)}
                      className="sk-btn-ghost relative z-10 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold hover:bg-[#E9AA4B] hover:border-[#E9AA4B] hover:text-[#0B0D12] dark:hover:bg-[#E9AA4B] dark:hover:border-[#E9AA4B] dark:hover:text-[#0B0D12] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <span>Open Starter Circuit</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </KineticCard>
                ))}
              </div>
            </section>

            <KineticWaveformDivider variant="pulse" />

            {/* SECTION 5B: SIMULATOR COMPARISON MATRIX */}
            <section id="compare" className="py-12 sm:py-16">
              <RevealStage className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
                <div className="space-y-3 max-w-2xl">
                  <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.14em] text-[#0A8A68] dark:text-[#14C99A]">
                    How Sukartronics Compares
                  </p>
                  <h2 className="font-display text-2xl sm:text-[34px] font-bold tracking-[-0.028em] text-[var(--sk-ink)] leading-[1.12] text-balance">
                    Built for instant, login-free breadboard prototyping and hardware export.
                  </h2>
                  <p className="text-sm sm:text-[15px] text-[var(--sk-ink-muted)] leading-relaxed">
                    A factual comparison against Tinkercad Circuits, Wokwi, and Falstad across breadboards, live ERC checks, firmware output, and privacy.
                  </p>
                </div>
                <a
                  href="/compare"
                  onClick={(e) => {
                    e.preventDefault();
                    navigateToSubPage({ type: 'compare' });
                  }}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#B86B11] dark:text-[#E9AA4B] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                >
                  <span>Full Comparison</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              </RevealStage>

              <RevealStage delay={0.05}>
                <SimulatorComparisonTable />
              </RevealStage>
            </section>

            {/* SECTION 6: FREQUENTLY ASKED QUESTIONS */}
            <section id="faq" className="py-14 sm:py-18 border-t border-[var(--sk-border)]">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
                <RevealStage className="lg:col-span-4 space-y-3">
                  <p className="text-[11px] font-mono font-semibold uppercase tracking-[0.14em] text-[#B86B11] dark:text-[#E9AA4B]">
                    Questions &amp; Answers
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[var(--sk-ink)] leading-[1.15] text-balance">
                    Frequently asked questions.
                  </h2>
                  <p className="text-sm text-[var(--sk-ink-muted)] leading-relaxed">
                    Answers covering browser storage, component customization, breadboard simulation, Intel HEX firmware output, and visitor privacy.
                  </p>
                </RevealStage>

                <RevealStage delay={0.05} className="sk-surface lg:col-span-8 divide-y divide-[var(--sk-border)] rounded-2xl overflow-hidden">
                  {SUKARTRONICS_FAQS.map((faq, idx) => {
                    const isOpen = Boolean(openFaqIndices[idx]);
                    return (
                      <div key={faq.question} className="px-6 py-5 transition-colors hover:bg-[var(--sk-surface-inset)]/50">
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() => toggleFaq(idx)}
                          className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
                        >
                          <span className="font-display text-[15.5px] font-semibold text-[var(--sk-ink)]">
                            {faq.question}
                          </span>
                          <ChevronDown
                            className={`w-4 h-4 text-[var(--sk-ink-subtle)] shrink-0 transition-transform duration-200 ${
                              isOpen ? 'rotate-180 text-[#B86B11] dark:text-[#E9AA4B]' : ''
                            }`}
                          />
                        </button>
                        <AnimatePresence initial={false}>
                          {isOpen && (
                            <motion.div
                              key="answer"
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.22, ease: MOTION_EASE }}
                              className="overflow-hidden"
                            >
                              <p className="pt-3 text-sm text-[var(--sk-ink-muted)] leading-relaxed">
                                {faq.answer}
                              </p>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </RevealStage>
              </div>
            </section>

            {/* Optional Verified Google AdSense Unit 3 */}
            {banner3 && <AdBannerSlot banner={banner3} adsenseConfig={adsenseConfig} />}
          </>
        )}
      </main>

      {/* EDITORIAL FOOTER */}
      <footer
        className={`mt-10 border-t border-[var(--sk-border)] bg-[var(--sk-bg-subtle)] ${
          !cookieNoticeDismissed ? 'pb-20 sm:pb-16' : 'pb-[env(safe-area-inset-bottom)]'
        }`}
      >
        <div className="max-w-[1220px] mx-auto px-5 sm:px-8 py-12 space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            <div className="md:col-span-5 space-y-3.5">
              <div className="inline-flex items-center gap-2 font-display font-bold text-base text-[var(--sk-ink)]">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <rect x="1.5" y="1.5" width="21" height="21" rx="6" className="fill-[#111318] stroke-[#E9AA4B]/70" strokeWidth="1.5" />
                  <path d="M6.5 16.5V11L11 6.5H17.5" stroke="#E9AA4B" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M11.5 17.5H17.5V12.5" stroke="#14C99A" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span>Sukartronics</span>
              </div>
              <p className="text-xs sm:text-sm text-[var(--sk-ink-muted)] leading-relaxed max-w-sm">
                Free browser-based microcontroller simulator, interactive solderless breadboard workspace, and electronics engineering reference library.
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={onOpenSupportModal}
                  className="sk-btn-ghost inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  <span>Feedback &amp; Support</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#B86B11] dark:text-[#E9AA4B]" />
                </button>
              </div>
            </div>

            <div className="md:col-span-3 space-y-3 text-xs sm:text-sm">
              <p className="font-display font-semibold text-[var(--sk-ink)]">Resources</p>
              <ul className="space-y-2 text-[var(--sk-ink-muted)]">
                <li>
                  <a href="#guides" onClick={(e) => { e.preventDefault(); navigateToSubPage({ type: 'home' }, 'guides'); }} className="hover:text-[var(--sk-ink)] transition-colors">
                    Electronics Guides
                  </a>
                </li>
                <li>
                  <a href="#catalog" onClick={(e) => { e.preventDefault(); navigateToSubPage({ type: 'home' }, 'catalog'); }} className="hover:text-[var(--sk-ink)] transition-colors">
                    Component Catalog
                  </a>
                </li>
                <li>
                  <a href="#templates" onClick={(e) => { e.preventDefault(); navigateToSubPage({ type: 'home' }, 'templates'); }} className="hover:text-[var(--sk-ink)] transition-colors">
                    Starter Templates
                  </a>
                </li>
                <li>
                  <a href="/compare" onClick={(e) => { e.preventDefault(); navigateToSubPage({ type: 'compare' }); }} className="hover:text-[var(--sk-ink)] transition-colors">
                    Compare Simulators
                  </a>
                </li>
                <li>
                  <a href="#faq" onClick={(e) => { e.preventDefault(); navigateToSubPage({ type: 'home' }, 'faq'); }} className="hover:text-[var(--sk-ink)] transition-colors">
                    FAQ
                  </a>
                </li>
              </ul>
            </div>

            <div className="md:col-span-4 space-y-3 text-xs sm:text-sm">
              <p className="font-display font-semibold text-[var(--sk-ink)]">Company &amp; Policies</p>
              <ul className="space-y-2 text-[var(--sk-ink-muted)]">
                <li>
                  <a href="/about" onClick={(e) => { e.preventDefault(); navigateToSubPage({ type: 'about' }); }} className="hover:text-[var(--sk-ink)] transition-colors">
                    About Us
                  </a>
                </li>
                <li>
                  <a href="/privacy-policy" onClick={(e) => { e.preventDefault(); navigateToSubPage({ type: 'privacy' }); }} className="hover:text-[var(--sk-ink)] transition-colors">
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <a href="/terms" onClick={(e) => { e.preventDefault(); navigateToSubPage({ type: 'terms' }); }} className="hover:text-[var(--sk-ink)] transition-colors">
                    Terms of Service &amp; Disclaimer
                  </a>
                </li>
                <li>
                  <a href="/contact" onClick={(e) => { e.preventDefault(); navigateToSubPage({ type: 'contact' }); }} className="hover:text-[var(--sk-ink)] transition-colors">
                    Contact Us
                  </a>
                </li>
                <li>
                  <a href="/sitemap.xml" className="hover:text-[var(--sk-ink)] transition-colors">
                    Sitemap
                  </a>
                  <span className="mx-2 opacity-40" aria-hidden="true">·</span>
                  <a href="/llms.txt" className="hover:text-[var(--sk-ink)] transition-colors">
                    llms.txt
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 border-t border-[var(--sk-border)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[var(--sk-ink-subtle)]">
            <p>© {new Date().getFullYear()} Sukartronics. All rights reserved.</p>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="sk-btn-ghost inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs cursor-pointer"
            >
              {isDark ? <Sun className="w-3.5 h-3.5 text-[#E9AA4B]" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{isDark ? 'Drafting Light Mode' : 'Obsidian Dark Mode'}</span>
            </button>
          </div>
        </div>
      </footer>

      {/* COMPACT FROSTED COOKIE NOTICE */}
      {!cookieNoticeDismissed && (
        <div
          role="region"
          aria-label="Cookie and advertising notice"
          className="sk-header fixed bottom-0 inset-x-0 z-40 border-t border-[var(--sk-border-strong)] border-b-0 pb-[env(safe-area-inset-bottom)]"
        >
          <div className="max-w-[1220px] mx-auto px-5 sm:px-8 py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 text-xs text-[var(--sk-ink-muted)]">
            <p className="leading-snug">
              Sukartronics stores your circuits locally in your browser and uses Google AdSense cookies to serve ads.{' '}
              <a
                href="/privacy-policy"
                onClick={(e) => {
                  e.preventDefault();
                  navigateToSubPage({ type: 'privacy' });
                }}
                className="font-semibold text-[#B86B11] dark:text-[#E9AA4B] underline underline-offset-2"
              >
                Privacy Policy
              </a>
            </p>
            <button
              type="button"
              onClick={handleDismissCookieNotice}
              className="sk-btn-primary px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              Accept
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
