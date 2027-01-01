import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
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
  ScrollTypewriterLines,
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
  { id: 'boards', label: 'MCUs & Boards' },
  { id: 'ics', label: 'Logic & Analog ICs' },
  { id: 'power', label: 'Power & MOSFETs' },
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
    <div className="min-h-dvh w-full overflow-x-clip bg-[#F4F3EF] dark:bg-[#0B0E13] text-zinc-900 dark:text-zinc-100 scroll-smooth">
      {/* Strict 3-Zone Top Bar Contract (Single line, slides sideways if ultra-narrow) */}
      <header className="sticky top-0 z-30 bg-[#FAF9F6]/95 dark:bg-[#0E1218]/95 backdrop-blur-sm border-b border-zinc-200 dark:border-[#222936]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-8 h-16 flex flex-nowrap items-center justify-between gap-3 sm:gap-6 h-scroll-bar">
          {/* Zone 1: Single clean wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              navigateToSubPage({ type: 'home' });
            }}
            className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-50 whitespace-nowrap shrink-0"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
              <rect
                x="1.5"
                y="1.5"
                width="21"
                height="21"
                rx="5"
                className="fill-zinc-900 dark:fill-[#171D27] stroke-amber-500/80"
                strokeWidth="1.5"
              />
              <path
                d="M6.5 16.5V11L11 6.5H17.5"
                stroke="#F59E0B"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M11.5 17.5H17.5V12.5"
                stroke="#14B8A6"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="6.5" cy="16.5" r="2" fill="#F59E0B" />
              <circle cx="17.5" cy="6.5" r="2" fill="#F59E0B" />
              <circle cx="17.5" cy="12.5" r="2" fill="#14B8A6" />
            </svg>
            <span>Sukartronics</span>
          </a>

          {/* Zone 2: 4 concise single-line text nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-600 dark:text-zinc-300"
          >
            <a
              href="#guides"
              onClick={(e) => {
                e.preventDefault();
                navigateToSubPage({ type: 'home' }, 'guides');
              }}
              className="hover:text-zinc-950 dark:hover:text-amber-300 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Guides
            </a>
            <a
              href="#catalog"
              onClick={(e) => {
                e.preventDefault();
                navigateToSubPage({ type: 'home' }, 'catalog');
              }}
              className="hover:text-zinc-950 dark:hover:text-amber-300 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Catalog
            </a>
            <a
              href="#templates"
              onClick={(e) => {
                e.preventDefault();
                navigateToSubPage({ type: 'home' }, 'templates');
              }}
              className="hover:text-zinc-950 dark:hover:text-amber-300 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Templates
            </a>
            <a
              href="/compare"
              onClick={(e) => {
                e.preventDefault();
                navigateToSubPage({ type: 'compare' });
              }}
              className={`hover:text-zinc-950 dark:hover:text-amber-300 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
                subPage.type === 'compare' ? 'text-zinc-950 dark:text-amber-300 font-semibold' : ''
              }`}
            >
              Compare
            </a>
            <a
              href="/about"
              onClick={(e) => {
                e.preventDefault();
                navigateToSubPage({ type: 'about' });
              }}
              className={`hover:text-zinc-950 dark:hover:text-amber-300 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
                subPage.type === 'about' ? 'text-zinc-950 dark:text-amber-300 font-semibold' : ''
              }`}
            >
              About
            </a>
          </nav>

          {/* Zone 3: 1 primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={onLaunchWorkbench}
              className="motion-btn-sheen inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Open Workbench</span>
              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            </button>
          </div>
        </div>
        <MotionScrollProgress />
      </header>

      <main id="top" className="max-w-[1200px] mx-auto px-5 sm:px-8">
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
            {/* TOP OF PAGE: Instant + Scroll-Driven Live Editing Animation (3 Cursors + Box Drawing + Line-Wise C++ Typing) */}
            <LiveEditingScrollShow onLaunchWorkbench={onLaunchWorkbench} />

            <KineticMarqueeStrip />

            {/* SECONDARY HERO BENCH SPLIT + Kinetic Signal Backdrop + Full-Width Specification Strip */}
            <section className="relative pt-10 sm:pt-14 pb-10 sm:pb-12">
              <SignalTraceBackdrop />
              <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
                {/* Hero Editorial Copy */}
                <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
                  <div className="space-y-4">
                    <motion.p
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.45, ease: MOTION_EASE }}
                      className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-amber-700 dark:text-amber-400"
                    >
                      <span>Browser-Native Microcontroller &amp; PCB Workbench</span>
                      <span
                        aria-hidden="true"
                        className="animate-caret-blink inline-block w-[6px] h-[0.95em] bg-amber-500 shrink-0"
                      />
                    </motion.p>
                    <motion.h2
                      initial={{ opacity: 0, y: 22 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.6, delay: 0.06, ease: MOTION_EASE }}
                      className="font-display font-bold tracking-tight text-zinc-950 dark:text-zinc-50 leading-[1.08] text-balance"
                      style={{ fontSize: 'clamp(1.85rem, 3.2vw, 2.75rem)' }}
                    >
                      Real breadboards, live ERC, and AVR firmware right in your browser.
                    </motion.h2>
                    <motion.p
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.55, delay: 0.14, ease: MOTION_EASE }}
                      className="text-base text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-[60ch]"
                    >
                      Sukartronics is a free, login-free browser circuit simulator and electronics engineering workbench. Wire 170-, 400-, and 830-tie solderless breadboards across {COMPONENTS_CATALOG.length.toLocaleString()}+ components, run live Electrical Rule Checks (ERC), simulate Arduino C++ firmware, and export Intel HEX files, AVRDUDE commands, and Bills of Materials (BOM).
                    </motion.p>
                  </div>

                  <motion.div
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.22, ease: MOTION_EASE }}
                    className="flex flex-wrap items-center gap-5 pt-1"
                  >
                    <motion.button
                      type="button"
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={onLaunchWorkbench}
                      className="motion-btn-sheen inline-flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 shadow-md shadow-amber-500/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Launch Circuit Workbench</span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </motion.button>
                    <a
                      href="#guides"
                      onClick={(e) => {
                        e.preventDefault();
                        navigateToSubPage({ type: 'home' }, 'guides');
                      }}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:text-amber-600 dark:hover:text-amber-400 underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>Read Electronics Guides</span>
                    </a>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.5, delay: 0.3, ease: MOTION_EASE }}
                    className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400 pt-1"
                  >
                    <span>No login required</span>
                    <span aria-hidden="true">·</span>
                    <span>Instant local project saves ({savedProjectsCount} stored)</span>
                    <span aria-hidden="true">·</span>
                    <span>JSON &amp; Intel .hex export</span>
                  </motion.div>
                </div>

                {/* Hero Single Dominant Visual Carrier with Scroll Parallax & Registration Reticles */}
                <div className="lg:col-span-6 flex">
                  <HeroParallaxFrame className="w-full aspect-16/9 lg:aspect-auto lg:h-full">
                    {!heroImgError ? (
                      <img
                        src={heroBenchImg}
                        alt="Sukartronics precision microcontroller board with gold ENIG traces and DIP ICs"
                        referrerPolicy="no-referrer"
                        onError={() => setHeroImgError(true)}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#121722] to-[#090C11]">
                        <Cpu className="w-10 h-10 text-amber-500 mb-3" />
                        <p className="font-display text-base font-semibold text-zinc-100">
                          Sukartronics Hardware Workbench
                        </p>
                      </div>
                    )}
                  </HeroParallaxFrame>
                </div>
              </div>

              {/* Full-Width 4-Column Specification Strip below Hero Split */}
              <div className="mt-10 pt-8 border-t border-zinc-200 dark:border-[#222936] grid grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                  {
                    value: String(COMPONENTS_CATALOG.length),
                    node: <KineticCountUp value={COMPONENTS_CATALOG.length} />,
                    label: 'Components, MCUs & JEDEC DIP ICs with live custom values',
                  },
                  {
                    value: 'A* PCB',
                    node: 'A* PCB',
                    label: 'Obstacle-avoiding orthogonal wiring layered cleanly under parts',
                  },
                  {
                    value: '.HEX',
                    node: '.HEX',
                    label: 'Dedicated C++ compiler and Intel HEX export ready for flashing',
                  },
                  {
                    value: '170–830',
                    node: '170–830',
                    label: 'Interactive solderless breadboards with live copper strip tracing',
                  },
                ].map((stat, idx) => (
                  <motion.div
                    key={stat.value}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.48, delay: 0.24 + idx * 0.06, ease: MOTION_EASE }}
                    className="space-y-1"
                  >
                    <p className="font-mono text-2xl font-bold text-zinc-950 dark:text-zinc-50 tabular-nums">
                      {stat.node}
                    </p>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400">
                      {stat.label}
                    </p>
                  </motion.div>
                ))}
              </div>
            </section>

            {/* Optional Verified Google AdSense Unit 1 */}
            {banner1 && <AdBannerSlot banner={banner1} adsenseConfig={adsenseConfig} />}

            <KineticWaveformDivider variant="pulse" />

            {/* SECTION 2: CORE CAPABILITIES (Asymmetric Bento Grid) */}
            <section id="capabilities" className="py-10 sm:py-14">
              <DraftingBoxReveal accent="amber" tag="Capabilities" className="max-w-2xl mb-10">
                <div className="space-y-2.5">
                  <p className="text-xs font-mono font-medium text-amber-700 dark:text-amber-400">
                    <LiveTypedText text="Platform Capabilities" />
                  </p>
                  <ScrollTypewriterLines
                    as="h2"
                    text="Engineered for circuit drafting, breadboard prototyping, and firmware verification."
                    accent="amber"
                    className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 text-balance"
                  />
                  <ScrollTypewriterLines
                    as="p"
                    text="Build and verify embedded hardware without desktop installs: place customizable parts, snap leads onto 170/400/830-tie breadboards, catch wiring hazards with live ERC, simulate Arduino C++ code, and export production Intel HEX and BOM files."
                    accent="amber"
                    offsetStart="start 94%"
                    offsetEnd="center 40%"
                    className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed"
                  />
                </div>
              </DraftingBoxReveal>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Marquee Capability 01 (col-span-7) */}
                <KineticCard
                  delay={0}
                  className="group lg:col-span-7 rounded-xl border border-zinc-200 dark:border-[#222936] hover:border-amber-500/50 bg-[#FAF9F6] dark:bg-[#11151D] flex flex-col"
                >
                  <div className="relative z-10 p-6 sm:p-7 space-y-2.5">
                    <ScrollTypewriterLines
                      as="h3"
                      text={`01. ${COMPONENTS_CATALOG.length.toLocaleString()}-Part Component Catalog & Live Custom Values`}
                      accent="amber"
                      offsetStart="start 95%"
                      offsetEnd="center 55%"
                      className="font-display text-lg font-bold text-zinc-950 dark:text-zinc-50"
                    />
                    <ScrollTypewriterLines
                      as="p"
                      text="Place Arduino, ESP32, STM32, RP2040, 74HC/CD4000 logic ICs, op-amps, power MOSFETs, sensors, and passives onto the canvas. Select any placed part to edit its exact resistance, capacitance, voltage, clock frequency, or board reference designator in real time."
                      accent="amber"
                      offsetStart="start 96%"
                      offsetEnd="center 46%"
                      className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed"
                    />
                  </div>
                  <div className="relative z-10 mt-auto aspect-16/9 max-h-[240px] w-full border-t border-zinc-200 dark:border-[#222936] bg-[#0B0E14] overflow-hidden">
                    {!icImgError ? (
                      <img
                        src={capabilityIcImg}
                        alt="Assorted electronic components, DIP integrated circuits, OLED screen, and resistors"
                        referrerPolicy="no-referrer"
                        onError={() => setIcImgError(true)}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-zinc-400 text-xs font-mono">
                        {COMPONENTS_CATALOG.length.toLocaleString()} Electronic Components &amp; ICs
                      </div>
                    )}
                  </div>
                </KineticCard>

                {/* Capability 02 (col-span-5) */}
                <KineticCard
                  delay={0.07}
                  className="lg:col-span-5 rounded-xl border border-zinc-200 dark:border-[#222936] hover:border-teal-500/50 bg-[#FAF9F6] dark:bg-[#11151D] p-6 sm:p-7 flex flex-col justify-between gap-6"
                >
                  <div className="relative z-10 space-y-3">
                    <ScrollTypewriterLines
                      as="h3"
                      text="02. Obstacle-Avoiding Wiring & Interactive Breadboards"
                      accent="teal"
                      offsetStart="start 95%"
                      offsetEnd="center 55%"
                      className="font-display text-lg font-bold text-zinc-950 dark:text-zinc-50"
                    />
                    <ScrollTypewriterLines
                      as="p"
                      text="Traces automatically route cleanly around component footprints on an under-board copper layer so wires never cut across ICs or obscure silkscreen labels. Drop components onto 170-, 400-, or 830-tie breadboards for automatic socket snapping and live copper rail highlighting."
                      accent="teal"
                      offsetStart="start 96%"
                      offsetEnd="center 46%"
                      className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed"
                    />
                  </div>

                  <div className="relative z-10">
                    <LiveRoutingGraphic />
                  </div>

                  <div className="relative z-10 pt-5 border-t border-zinc-200 dark:border-[#222936] space-y-2.5 text-xs font-mono text-zinc-600 dark:text-zinc-400">
                    <div className="flex items-center justify-between">
                      <span>Routing algorithm</span>
                      <span className="text-zinc-900 dark:text-zinc-200">Grid A* Orthogonal</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Breadboard grids</span>
                      <span className="text-zinc-900 dark:text-zinc-200">170 / 400 / 830 Tie</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Touch &amp; desktop</span>
                      <span className="text-zinc-900 dark:text-zinc-200">Pinch Zoom + Pan</span>
                    </div>
                  </div>
                </KineticCard>

                {/* Capability 03 (col-span-5) */}
                <KineticCard
                  delay={0.1}
                  className="lg:col-span-5 rounded-xl border border-zinc-200 dark:border-[#222936] hover:border-teal-500/50 bg-[#FAF9F6] dark:bg-[#11151D] p-6 sm:p-7 flex flex-col justify-between gap-6"
                >
                  <div className="relative z-10 space-y-3">
                    <ScrollTypewriterLines
                      as="h3"
                      text="03. Live C++ Simulation & Serial Monitor"
                      accent="teal"
                      offsetStart="start 95%"
                      offsetEnd="center 55%"
                      className="font-display text-lg font-bold text-zinc-950 dark:text-zinc-50"
                    />
                    <ScrollTypewriterLines
                      as="p"
                      text="Write Arduino C++ firmware alongside your schematic and watch LEDs, servos, OLED displays, 7-segment readouts, buzzers, and interactive sensors respond in real time with a live serial console."
                      accent="teal"
                      offsetStart="start 96%"
                      offsetEnd="center 46%"
                      className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed"
                    />
                  </div>
                  <div className="relative z-10">
                    <LiveOscilloscopeGraphic />
                  </div>
                  <div className="relative z-10 pt-5 border-t border-zinc-200 dark:border-[#222936] text-xs font-mono text-zinc-600 dark:text-zinc-400 space-y-2">
                    <div className="flex items-center justify-between">
                      <span>Supported syntax</span>
                      <span className="text-zinc-900 dark:text-zinc-200">Arduino C++ / AVR</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Interactive inputs</span>
                      <span className="text-zinc-900 dark:text-zinc-200">Pots, Switches, Sensors</span>
                    </div>
                  </div>
                </KineticCard>

                {/* Capability 04 (col-span-7) */}
                <KineticCard
                  delay={0.14}
                  className="lg:col-span-7 rounded-xl border border-zinc-200 dark:border-[#222936] hover:border-amber-500/50 bg-[#FAF9F6] dark:bg-[#11151D] p-6 sm:p-7 flex flex-col justify-between gap-6"
                >
                  <div className="relative z-10 space-y-3">
                    <ScrollTypewriterLines
                      as="h3"
                      text="04. Separate Compile, Intel HEX Flashing & Local Projects"
                      accent="amber"
                      offsetStart="start 95%"
                      offsetEnd="center 55%"
                      className="font-display text-lg font-bold text-zinc-950 dark:text-zinc-50"
                    />
                    <ScrollTypewriterLines
                      as="p"
                      text="Verify syntax and inspect flash/SRAM usage with the dedicated Compile button, then download a standard Intel .hex image ready for AVRDUDE or hardware programmers. Save unlimited workspaces locally in your browser or export portable JSON backups anytime."
                      accent="amber"
                      offsetStart="start 96%"
                      offsetEnd="center 46%"
                      className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed"
                    />
                  </div>

                  <div className="relative z-10 pt-5 border-t border-zinc-200 dark:border-[#222936] flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono text-zinc-600 dark:text-zinc-400">
                      <span>Intel HEX-86</span>
                      <span aria-hidden="true">·</span>
                      <span>Workspace JSON Export</span>
                      <span aria-hidden="true">·</span>
                      <span>Local Project Library</span>
                    </div>
                    <button
                      type="button"
                      onClick={onLaunchWorkbench}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>Try Compiler &amp; HEX Export</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </KineticCard>
              </div>
            </section>

            <KineticWaveformDivider variant="square" />

            {/* SECTION 3: ORIGINAL ELECTRONICS & MICROCONTROLLER LEARNING GUIDES */}
            <section id="guides" className="py-10 sm:py-14">
              <DraftingBoxReveal accent="teal" tag="Library" className="max-w-2xl mb-10">
                <div className="space-y-2.5">
                  <p className="text-xs font-mono font-medium text-teal-700 dark:text-teal-400">
                    <LiveTypedText text="Electronics Engineering Library" caretClassName="bg-teal-400" />
                  </p>
                  <ScrollTypewriterLines
                    as="h2"
                    text="Practical circuit design guides, pinout references, and firmware walkthroughs."
                    accent="teal"
                    className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 text-balance"
                  />
                  <ScrollTypewriterLines
                    as="p"
                    text="Every guide combines plain-language hardware theory, real component sizing equations, and step-by-step wiring habits you can test directly inside the Sukartronics circuit canvas."
                    accent="teal"
                    offsetStart="start 94%"
                    offsetEnd="center 40%"
                    className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed"
                  />
                </div>
              </DraftingBoxReveal>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {ELECTRONICS_GUIDES.map((guide, idx) => (
                  <KineticCard
                    as="article"
                    key={guide.slug}
                    delay={Math.min(idx * 0.05, 0.2)}
                    className="rounded-xl border border-zinc-200 dark:border-[#222936] bg-[#FAF9F6] dark:bg-[#11151D] p-6 flex flex-col justify-between gap-5 hover:border-amber-500/60"
                  >
                    <div className="relative z-10 space-y-3">
                      <div className="flex items-center gap-2 text-xs font-mono text-zinc-500 dark:text-zinc-400">
                        <span className="text-amber-700 dark:text-amber-400">{guide.number}</span>
                        <span aria-hidden="true">·</span>
                        <span>{guide.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{guide.readingTime}</span>
                      </div>
                      <h3 className="font-display text-lg font-bold text-zinc-950 dark:text-zinc-50 leading-snug">
                        <a
                          href={`/guide/${guide.slug}`}
                          onClick={(e) => {
                            e.preventDefault();
                            navigateToSubPage({ type: 'guide', slug: guide.slug });
                          }}
                          className="hover:text-amber-700 dark:hover:text-amber-400 transition-colors"
                        >
                          <ScrollTypewriterLines
                            as="span"
                            text={guide.title}
                            accent={idx % 2 === 0 ? 'amber' : 'teal'}
                            offsetStart="start 96%"
                            offsetEnd="center 56%"
                            ghostOpacity={0.2}
                          />
                        </a>
                      </h3>
                      <ScrollTypewriterLines
                        as="p"
                        text={guide.bluf}
                        accent={idx % 2 === 0 ? 'amber' : 'teal'}
                        offsetStart="start 96%"
                        offsetEnd="center 46%"
                        className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed"
                      />
                      <p className="text-xs text-zinc-700 dark:text-zinc-300 pt-2 border-t border-zinc-200/80 dark:border-[#222936] leading-relaxed">
                        <strong className="font-semibold text-zinc-900 dark:text-zinc-100">
                          Key takeaway:{' '}
                        </strong>
                        <ScrollTypewriterLines
                          as="span"
                          text={guide.keyTakeaway}
                          accent="emerald"
                          offsetStart="start 96%"
                          offsetEnd="center 48%"
                          ghostOpacity={0.2}
                        />
                      </p>
                    </div>

                    <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => navigateToSubPage({ type: 'guide', slug: guide.slug })}
                        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-amber-700 dark:text-amber-400 hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
                      >
                        <BookOpen className="w-3.5 h-3.5 shrink-0" />
                        <span>Read Full Guide</span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                      </button>

                      {guide.relatedPresetId && (
                        <button
                          type="button"
                          onClick={() => onLaunchWithTemplate(guide.relatedPresetId!)}
                          className="text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Open Circuit
                        </button>
                      )}
                    </div>
                  </KineticCard>
                ))}
              </div>

              {/* Essential Bench Formulas Strip */}
              <RevealStage delay={0.08} className="mt-8 rounded-xl border border-zinc-200 dark:border-[#222936] bg-[#FAF9F6] dark:bg-[#11151D] p-6">
                <div className="mb-4 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                  <ScrollTypewriterLines
                    as="h3"
                    text="Essential Bench Formulas Reference"
                    accent="amber"
                    offsetStart="start 96%"
                    offsetEnd="center 56%"
                    className="font-display text-base font-bold text-zinc-950 dark:text-zinc-50"
                  />
                  <ScrollTypewriterLines
                    as="span"
                    text="Standard sizing equations for breadboard and microcontroller circuits"
                    accent="teal"
                    offsetStart="start 96%"
                    offsetEnd="center 56%"
                    className="text-xs text-zinc-500 dark:text-zinc-400"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {QUICK_FORMULAS.map((item) => (
                    <motion.div
                      key={item.label}
                      whileHover={{ y: -2, transition: { duration: 0.16, ease: MOTION_EASE } }}
                      className="rounded-lg border border-zinc-200 dark:border-[#222936] hover:border-amber-500/50 bg-white/70 dark:bg-[#0B0E13] p-4 space-y-1.5 transition-colors"
                    >
                      <ScrollTypewriterLines
                        as="p"
                        text={item.label}
                        accent="amber"
                        offsetStart="start 96%"
                        offsetEnd="center 56%"
                        className="text-xs font-medium text-zinc-600 dark:text-zinc-400"
                      />
                      <ScrollTypewriterLines
                        as="p"
                        text={item.formula}
                        accent="emerald"
                        offsetStart="start 96%"
                        offsetEnd="center 54%"
                        className="font-mono text-xs sm:text-sm font-semibold text-zinc-950 dark:text-amber-300"
                      />
                      <ScrollTypewriterLines
                        as="p"
                        text={item.note}
                        accent="teal"
                        offsetStart="start 96%"
                        offsetEnd="center 48%"
                        className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-snug"
                      />
                    </motion.div>
                  ))}
                </div>
              </RevealStage>
            </section>

            {/* Optional Verified Google AdSense Unit 2 */}
            {banner2 && <AdBannerSlot banner={banner2} adsenseConfig={adsenseConfig} />}

            <KineticWaveformDivider variant="pulse" />

            {/* SECTION 4: INTERACTIVE COMPONENT CATALOG PREVIEW */}
            <section id="catalog" className="py-10 sm:py-14">
              <RevealStage className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
                <div className="space-y-2 max-w-xl">
                  <p className="text-xs font-mono font-medium text-amber-700 dark:text-amber-400">
                    <LiveTypedText text="Hardware Library" />
                  </p>
                  <ScrollTypewriterLines
                    as="h2"
                    text={`Explore ${COMPONENTS_CATALOG.length.toLocaleString()} ready-to-wire components and ICs.`}
                    accent="amber"
                    className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 text-balance"
                  />
                  <ScrollTypewriterLines
                    as="p"
                    text="Drop microcontrollers, DIP logic ICs, power MOSFETs, sensors, OLED/LCD displays, and passives onto the canvas, then edit exact ohms, farads, voltages, or custom designators directly in the inspector."
                    accent="amber"
                    offsetStart="start 94%"
                    offsetEnd="center 40%"
                    className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed"
                  />
                </div>

                {/* Interactive Category Filter Buttons with shared sliding layoutId indicator */}
                <div
                  role="tablist"
                  aria-label="Filter component preview by category"
                  className="max-w-full flex flex-nowrap items-center gap-1 p-1 rounded-lg bg-zinc-200/70 dark:bg-[#11151D] border border-zinc-200 dark:border-[#222936] h-scroll-bar"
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
                        className={`relative px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'text-zinc-950 dark:text-amber-300 font-semibold'
                            : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="catalog-active-pill"
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            className="absolute inset-0 rounded-md bg-white dark:bg-[#1D2432] shadow-xs"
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
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.24, ease: MOTION_EASE }}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
                >
                  {previewParts.map((part, idx) => (
                    <motion.div
                      key={part.type}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.28, delay: idx * 0.03, ease: MOTION_EASE }}
                      whileHover={{ y: -3, transition: { duration: 0.16, ease: MOTION_EASE } }}
                      className="rounded-xl border border-zinc-200 dark:border-[#222936] bg-[#FAF9F6] dark:bg-[#11151D] p-5 flex flex-col justify-between gap-4 hover:border-amber-500/60 transition-colors"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                          <span className="text-amber-700 dark:text-amber-400">
                            {part.partNumber || part.shortName}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{part.packageCode || `${part.pins.length}P`}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{part.pins.length} pins</span>
                        </div>
                        <ScrollTypewriterLines
                          as="h3"
                          text={part.name}
                          accent={idx % 2 === 0 ? 'amber' : 'teal'}
                          offsetStart="start 96%"
                          offsetEnd="center 58%"
                          ghostOpacity={0.22}
                          className="font-display text-sm font-bold text-zinc-950 dark:text-zinc-50"
                        />
                        <ScrollTypewriterLines
                          as="p"
                          text={part.description}
                          accent={idx % 2 === 0 ? 'amber' : 'teal'}
                          offsetStart="start 96%"
                          offsetEnd="center 50%"
                          ghostOpacity={0.2}
                          className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => onLaunchWithComponent(part.type)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:text-amber-600 dark:hover:text-amber-400 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <span>Place in Workbench</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </motion.div>
                  ))}
                </motion.div>
              </AnimatePresence>
            </section>

            <KineticWaveformDivider variant="square" />

            {/* SECTION 5: STARTER CIRCUIT TEMPLATES */}
            <section id="templates" className="py-10 sm:py-14">
              <RevealStage className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                <div className="space-y-2 max-w-xl">
                  <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                    Starter Schematics
                  </p>
                  <ScrollTypewriterLines
                    as="h2"
                    text="Open a pre-wired template and run the simulation immediately."
                    accent="amber"
                    className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 text-balance"
                  />
                  <ScrollTypewriterLines
                    as="p"
                    text="Every starter template loads verified net wiring, realistic passive values, and matching Arduino C++ telemetry—ready to simulate, tweak live component parameters, or inspect with ERC in one click."
                    accent="amber"
                    offsetStart="start 94%"
                    offsetEnd="center 40%"
                    className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed"
                  />
                </div>
                <button
                  type="button"
                  onClick={onLaunchWorkbench}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-700 dark:text-amber-400 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Start Blank Project</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </RevealStage>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {FEATURED_STARTER_CIRCUITS.map((preset, idx) => (
                  <KineticCard
                    key={preset.id}
                    delay={idx * 0.06}
                    className="rounded-xl border border-zinc-200 dark:border-[#222936] hover:border-amber-500/50 bg-[#FAF9F6] dark:bg-[#11151D] p-6 flex flex-col justify-between gap-5"
                  >
                    <div className="relative z-10 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-mono text-zinc-500 dark:text-zinc-400 tabular-nums">
                        {preset.categoryLabel && (
                          <>
                            <span className="text-amber-700 dark:text-amber-400">
                              {preset.categoryLabel}
                            </span>
                            <span aria-hidden="true">·</span>
                          </>
                        )}
                        <span>{preset.config.components.length} parts</span>
                        <span aria-hidden="true">·</span>
                        <span>{preset.config.wires.length} traces</span>
                      </div>
                      <ScrollTypewriterLines
                        as="h3"
                        text={preset.name}
                        accent={idx % 2 === 0 ? 'amber' : 'teal'}
                        offsetStart="start 96%"
                        offsetEnd="center 55%"
                        className="font-display text-base font-bold text-zinc-950 dark:text-zinc-50"
                      />
                      <ScrollTypewriterLines
                        as="p"
                        text={preset.summary}
                        accent={idx % 2 === 0 ? 'amber' : 'teal'}
                        offsetStart="start 96%"
                        offsetEnd="center 46%"
                        className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => onLaunchWithTemplate(preset.id)}
                      className="motion-btn-sheen relative z-10 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-zinc-900 dark:bg-[#1C2432] hover:bg-amber-500 hover:text-zinc-950 text-zinc-100 transition-colors whitespace-nowrap cursor-pointer"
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
            <section id="compare" className="py-10 sm:py-14">
              <RevealStage className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                <div className="space-y-2 max-w-2xl">
                  <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                    How Sukartronics Compares
                  </p>
                  <ScrollTypewriterLines
                    as="h2"
                    text="Built for instant, login-free breadboard prototyping and hardware export."
                    accent="teal"
                    className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 text-balance"
                  />
                  <ScrollTypewriterLines
                    as="p"
                    text="A factual look at how Sukartronics compares with Tinkercad Circuits, Wokwi, and Falstad across breadboards, live ERC checks, firmware output, and browser privacy."
                    accent="teal"
                    offsetStart="start 94%"
                    offsetEnd="center 40%"
                    className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed"
                  />
                </div>
                <a
                  href="/compare"
                  onClick={(e) => {
                    e.preventDefault();
                    navigateToSubPage({ type: 'compare' });
                  }}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-700 dark:text-amber-400 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                >
                  <span>Full Comparison</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              </RevealStage>

              <RevealStage delay={0.06}>
                <SimulatorComparisonTable />
              </RevealStage>
            </section>

            {/* SECTION 6: FREQUENTLY ASKED QUESTIONS */}
            <section id="faq" className="py-12 sm:py-16 border-t border-zinc-200 dark:border-[#222936]">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
                <RevealStage className="lg:col-span-4 space-y-3">
                  <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                    Questions &amp; Answers
                  </p>
                  <ScrollTypewriterLines
                    as="h2"
                    text="Frequently asked questions about Sukartronics."
                    accent="amber"
                    className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 text-balance"
                  />
                  <ScrollTypewriterLines
                    as="p"
                    text="Answers covering browser storage, component customization, breadboard simulation, Intel HEX firmware output, and visitor privacy."
                    accent="amber"
                    offsetStart="start 94%"
                    offsetEnd="center 40%"
                    className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed"
                  />
                </RevealStage>

                <RevealStage delay={0.06} className="lg:col-span-8 divide-y divide-zinc-200 dark:divide-[#222936] rounded-xl border border-zinc-200 dark:border-[#222936] bg-[#FAF9F6] dark:bg-[#11151D]">
                  {SUKARTRONICS_FAQS.map((faq, idx) => {
                    const isOpen = Boolean(openFaqIndices[idx]);
                    return (
                      <div key={faq.question} className="p-5 sm:p-6">
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() => toggleFaq(idx)}
                          className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
                        >
                          <span className="font-display text-sm sm:text-base font-semibold text-zinc-950 dark:text-zinc-50">
                            <ScrollTypewriterLines
                              as="span"
                              text={faq.question}
                              accent={idx % 2 === 0 ? 'amber' : 'teal'}
                              offsetStart="start 96%"
                              offsetEnd="center 56%"
                              ghostOpacity={0.22}
                            />
                          </span>
                          <ChevronDown
                            className={`w-4 h-4 text-zinc-500 shrink-0 transition-transform duration-200 ${
                              isOpen ? 'rotate-180 text-amber-600 dark:text-amber-400' : ''
                            }`}
                          />
                        </button>
                        <AnimatePresence initial={false}>
                          {isOpen && (
                            <motion.div
                              key="answer"
                              initial={{ opacity: 0, y: -6 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -6 }}
                              transition={{ duration: 0.22, ease: MOTION_EASE }}
                            >
                              <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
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

      {/* PUBLISHER-COMPLIANT QUIET FOOTER WITH FULL LEGAL & NAVIGATION LINKS */}
      <footer
        className={`mt-8 border-t border-zinc-200 dark:border-[#222936] bg-[#FAF9F6] dark:bg-[#0E1218] ${
          !cookieNoticeDismissed ? 'pb-20 sm:pb-16' : 'pb-[env(safe-area-inset-bottom)]'
        }`}
      >
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-10 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            <div className="md:col-span-5 space-y-3">
              <span className="font-display font-bold text-base text-zinc-950 dark:text-zinc-50">
                Sukartronics
              </span>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-sm">
                Free browser-based microcontroller simulator, interactive solderless breadboard workspace, and electronics engineering reference library.
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={onOpenSupportModal}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-zinc-300 dark:border-[#273040] bg-white dark:bg-[#131822] text-zinc-800 dark:text-zinc-200 hover:border-amber-500/70 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Feedback &amp; Support</span>
                  <ArrowRight className="w-3.5 h-3.5 text-amber-500" />
                </button>
              </div>
            </div>

            <div className="md:col-span-3 space-y-2.5 text-xs sm:text-sm">
              <p className="font-display font-semibold text-zinc-900 dark:text-zinc-100">
                Resources
              </p>
              <ul className="space-y-2 text-zinc-600 dark:text-zinc-400">
                <li>
                  <a
                    href="#guides"
                    onClick={(e) => {
                      e.preventDefault();
                      navigateToSubPage({ type: 'home' }, 'guides');
                    }}
                    className="hover:text-zinc-950 dark:hover:text-amber-300 transition-colors"
                  >
                    Electronics Guides
                  </a>
                </li>
                <li>
                  <a
                    href="#catalog"
                    onClick={(e) => {
                      e.preventDefault();
                      navigateToSubPage({ type: 'home' }, 'catalog');
                    }}
                    className="hover:text-zinc-950 dark:hover:text-amber-300 transition-colors"
                  >
                    Component Catalog
                  </a>
                </li>
                <li>
                  <a
                    href="#templates"
                    onClick={(e) => {
                      e.preventDefault();
                      navigateToSubPage({ type: 'home' }, 'templates');
                    }}
                    className="hover:text-zinc-950 dark:hover:text-amber-300 transition-colors"
                  >
                    Starter Templates
                  </a>
                </li>
                <li>
                  <a
                    href="/compare"
                    onClick={(e) => {
                      e.preventDefault();
                      navigateToSubPage({ type: 'compare' });
                    }}
                    className="hover:text-zinc-950 dark:hover:text-amber-300 transition-colors"
                  >
                    Compare Simulators
                  </a>
                </li>
                <li>
                  <a
                    href="#faq"
                    onClick={(e) => {
                      e.preventDefault();
                      navigateToSubPage({ type: 'home' }, 'faq');
                    }}
                    className="hover:text-zinc-950 dark:hover:text-amber-300 transition-colors"
                  >
                    FAQ
                  </a>
                </li>
              </ul>
            </div>

            <div className="md:col-span-4 space-y-2.5 text-xs sm:text-sm">
              <p className="font-display font-semibold text-zinc-900 dark:text-zinc-100">
                Company &amp; Policies
              </p>
              <ul className="space-y-2 text-zinc-600 dark:text-zinc-400">
                <li>
                  <a
                    href="/about"
                    onClick={(e) => {
                      e.preventDefault();
                      navigateToSubPage({ type: 'about' });
                    }}
                    className="hover:text-zinc-950 dark:hover:text-amber-300 transition-colors"
                  >
                    About Us
                  </a>
                </li>
                <li>
                  <a
                    href="/privacy-policy"
                    onClick={(e) => {
                      e.preventDefault();
                      navigateToSubPage({ type: 'privacy' });
                    }}
                    className="hover:text-zinc-950 dark:hover:text-amber-300 transition-colors"
                  >
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <a
                    href="/terms"
                    onClick={(e) => {
                      e.preventDefault();
                      navigateToSubPage({ type: 'terms' });
                    }}
                    className="hover:text-zinc-950 dark:hover:text-amber-300 transition-colors"
                  >
                    Terms of Service &amp; Disclaimer
                  </a>
                </li>
                <li>
                  <a
                    href="/contact"
                    onClick={(e) => {
                      e.preventDefault();
                      navigateToSubPage({ type: 'contact' });
                    }}
                    className="hover:text-zinc-950 dark:hover:text-amber-300 transition-colors"
                  >
                    Contact Us
                  </a>
                </li>
                <li>
                  <a
                    href="/sitemap.xml"
                    className="hover:text-zinc-950 dark:hover:text-amber-300 transition-colors"
                  >
                    Sitemap
                  </a>
                  <span className="mx-2 opacity-50" aria-hidden="true">·</span>
                  <a
                    href="/llms.txt"
                    className="hover:text-zinc-950 dark:hover:text-amber-300 transition-colors"
                  >
                    llms.txt
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 border-t border-zinc-200 dark:border-[#222936] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-zinc-500 dark:text-zinc-400">
            <p>© {new Date().getFullYear()} Sukartronics. All rights reserved.</p>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-zinc-300 dark:border-[#273040] text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-[#1B222E] transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
            </button>
          </div>
        </div>
      </footer>

      {/* COMPACT COOKIE & ADVERTISING TRANSPARENCY NOTICE */}
      {!cookieNoticeDismissed && (
        <div
          role="region"
          aria-label="Cookie and advertising notice"
          className="fixed bottom-0 inset-x-0 z-40 border-t border-zinc-200 dark:border-[#242C3B] bg-[#FAF9F6]/98 dark:bg-[#0E1218]/98 backdrop-blur-sm pb-[env(safe-area-inset-bottom)]"
        >
          <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 text-xs text-zinc-600 dark:text-zinc-300">
            <p className="leading-snug">
              Sukartronics stores your circuits locally in your browser and uses Google AdSense cookies to serve ads.{' '}
              <a
                href="/privacy-policy"
                onClick={(e) => {
                  e.preventDefault();
                  navigateToSubPage({ type: 'privacy' });
                }}
                className="font-medium text-amber-700 dark:text-amber-400 underline underline-offset-2"
              >
                Privacy Policy
              </a>
            </p>
            <button
              type="button"
              onClick={handleDismissCookieNotice}
              className="px-3 py-1.5 rounded-md text-xs font-semibold bg-zinc-900 dark:bg-amber-500 text-zinc-100 dark:text-zinc-950 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              Accept
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
