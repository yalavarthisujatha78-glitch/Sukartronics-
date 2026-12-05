import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Cpu,
  Download,
  Megaphone,
  Moon,
  PenSquare,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import capabilityIcImg from '../assets/images/capability_ic_macro_1796445248783.jpg';
import heroBenchImg from '../assets/images/hero_sukartronics_bench_1796445248494.jpg';
import { COMPONENTS_CATALOG } from '../data/componentsCatalog';
import { CIRCUIT_PRESETS } from '../data/presets';
import { ComponentCategory } from '../types/circuit';
import { AdBannerId, AdBannerSlotData } from '../utils/adBannerStorage';
import { AdSenseConfig, isValidAdSenseClientId } from '../utils/adsense';
import { AdBannerSlot } from './AdBannerSlot';
import { AdPublisherModal } from './AdPublisherModal';

interface SukartronicsWebpageProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onLaunchWorkbench: () => void;
  onLaunchWithTemplate: (presetId: string) => void;
  onLaunchWithComponent: (componentType: string) => void;
  savedProjectsCount: number;
  adBanners: AdBannerSlotData[];
  adsenseConfig: AdSenseConfig;
  onSaveAdBanner: (updated: AdBannerSlotData) => void;
  onSaveAllAdSense: (config: AdSenseConfig, slotIds: Record<AdBannerId, string>) => void;
  onResetAdBanner: (id: AdBannerId) => void;
  onTrackAdClick: (id: AdBannerId) => void;
}

const CATALOG_TABS: { id: 'all' | ComponentCategory; label: string }[] = [
  { id: 'all', label: 'Featured' },
  { id: 'boards', label: 'MCUs & Boards' },
  { id: 'ics', label: 'Logic & Analog ICs' },
  { id: 'power', label: 'Power & MOSFETs' },
  { id: 'sensors', label: 'Sensors' },
  { id: 'displays', label: 'Displays' },
];

export const SukartronicsWebpage: React.FC<SukartronicsWebpageProps> = ({
  isDark,
  onToggleTheme,
  onLaunchWorkbench,
  onLaunchWithTemplate,
  onLaunchWithComponent,
  savedProjectsCount,
  adBanners,
  adsenseConfig,
  onSaveAdBanner,
  onSaveAllAdSense,
  onResetAdBanner,
  onTrackAdClick,
}) => {
  const [activeCatalogTab, setActiveCatalogTab] = useState<'all' | ComponentCategory>('all');
  const [publisherModalOpen, setPublisherModalOpen] = useState(false);
  const [editingSlotId, setEditingSlotId] = useState<AdBannerId>('ad-banner-1');
  const [publisherInitialTab, setPublisherInitialTab] = useState<'adsense' | 'custom'>('adsense');
  const [heroImgError, setHeroImgError] = useState(false);
  const [icImgError, setIcImgError] = useState(false);

  const openAdPublisher = (slotId: AdBannerId, openAdSenseTab = true) => {
    setEditingSlotId(slotId);
    setPublisherInitialTab(openAdSenseTab ? 'adsense' : 'custom');
    setPublisherModalOpen(true);
  };

  const adsenseConnected = isValidAdSenseClientId(adsenseConfig.clientId);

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
    <div className="h-screen w-screen overflow-y-auto bg-[#F4F3EF] dark:bg-[#0B0E13] text-zinc-900 dark:text-zinc-100 scroll-smooth">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#FAF9F6]/95 dark:bg-[#0E1218]/95 backdrop-blur-sm border-b border-zinc-200 dark:border-[#222936]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single clean wordmark */}
          <a
            href="#top"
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
              href="#capabilities"
              className="hover:text-zinc-950 dark:hover:text-amber-300 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#catalog"
              className="hover:text-zinc-950 dark:hover:text-amber-300 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Catalog
            </a>
            <a
              href="#templates"
              className="hover:text-zinc-950 dark:hover:text-amber-300 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Templates
            </a>
            <a
              href="#ad-publisher"
              className="hover:text-zinc-950 dark:hover:text-amber-300 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Ad Banners
            </a>
          </nav>

          {/* Zone 3: 1 primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={onLaunchWorkbench}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Open Workbench</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="max-w-[1200px] mx-auto px-5 sm:px-8">
        {/* HERO SECTION: Asymmetric 2-Column Split + Full-Width Specification Strip */}
        <section className="pt-12 sm:pt-16 pb-10 sm:pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            {/* Hero Editorial Copy */}
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="space-y-4">
                <p className="text-xs sm:text-sm font-medium text-amber-700 dark:text-amber-400">
                  Browser-Native Microcontroller &amp; PCB Workbench
                </p>
                <h1
                  className="font-display font-bold tracking-tight text-zinc-950 dark:text-zinc-50 leading-[1.08] text-balance"
                  style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)' }}
                >
                  Design, wire, and compile embedded hardware in one workspace.
                </h1>
                <p className="text-base text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-[60ch]">
                  Sukartronics pairs a {COMPONENTS_CATALOG.length.toLocaleString()}-part component and IC catalog with interactive solderless breadboards, obstacle-avoiding orthogonal trace routing, live C++ simulation, custom component values, and direct Intel HEX firmware export.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-1">
                <button
                  type="button"
                  onClick={onLaunchWorkbench}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Launch Circuit Workbench</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={() => openAdPublisher('ad-banner-1')}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:text-amber-600 dark:hover:text-amber-400 underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Manage 3 Ad Banners</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400 pt-1">
                <span>No login required</span>
                <span aria-hidden="true">·</span>
                <span>Instant local project saves ({savedProjectsCount} stored)</span>
                <span aria-hidden="true">·</span>
                <span>JSON &amp; Intel .hex export</span>
              </div>
            </div>

            {/* Hero Single Dominant Visual Carrier */}
            <div className="lg:col-span-6">
              <div className="relative w-full aspect-16/9 lg:aspect-auto lg:h-full min-h-[260px] rounded-xl overflow-hidden border border-zinc-200 dark:border-[#242C3B] bg-[#12161F]">
                {!heroImgError ? (
                  <img
                    src={heroBenchImg}
                    alt="Sukartronics precision microcontroller board with gold ENIG traces and DIP ICs"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#121722] to-[#090C11]">
                    <Cpu className="w-10 h-10 text-amber-500 mb-3" />
                    <p className="font-display text-base font-semibold text-zinc-100">
                      Sukartronics Hardware Workbench
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Full-Width 4-Column Specification Strip below Hero Split */}
          <div className="mt-10 pt-8 border-t border-zinc-200 dark:border-[#222936] grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="space-y-1">
              <p className="font-mono text-2xl font-bold text-zinc-950 dark:text-zinc-50 tabular-nums">
                {COMPONENTS_CATALOG.length}
              </p>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">
                Components, MCUs &amp; JEDEC DIP ICs with live custom values
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-mono text-2xl font-bold text-zinc-950 dark:text-zinc-50 tabular-nums">
                A* PCB
              </p>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">
                Obstacle-avoiding orthogonal wiring layered cleanly under parts
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-mono text-2xl font-bold text-zinc-950 dark:text-zinc-50 tabular-nums">
                .HEX
              </p>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">
                Separate C++ compiler and Intel HEX export ready for flashing
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-mono text-2xl font-bold text-zinc-950 dark:text-zinc-50 tabular-nums">
                3 Slots
              </p>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">
                Publishable ad banners integrated for sponsors or ad networks
              </p>
            </div>
          </div>
        </section>

        {/* AD BANNER 1: TOP LEADERBOARD (728 x 90) */}
        <section aria-label="Advertisement Slot 1" className="py-6">
          {banner1 && (
            <AdBannerSlot
              banner={banner1}
              adsenseConfig={adsenseConfig}
              onEditBanner={openAdPublisher}
              onTrackClick={onTrackAdClick}
            />
          )}
        </section>

        {/* SECTION 2: CORE CAPABILITIES (Asymmetric Bento Grid) */}
        <section id="capabilities" className="py-12 sm:py-16 border-t border-zinc-200 dark:border-[#222936]">
          <div className="max-w-2xl mb-10 space-y-2.5">
            <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
              Platform Capabilities
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 text-balance">
              Engineered for real circuit drafting, firmware testing, and board layout.
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Marquee Capability 01 (col-span-7) */}
            <div className="lg:col-span-7 rounded-xl border border-zinc-200 dark:border-[#222936] bg-[#FAF9F6] dark:bg-[#11151D] overflow-hidden flex flex-col">
              <div className="p-6 sm:p-7 space-y-2.5">
                <h3 className="font-display text-lg font-bold text-zinc-950 dark:text-zinc-50">
                  01. 200-Part Component Catalog &amp; Live Custom Values
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  Drop Arduino, ESP32, STM32, RP2040, 74HC/CD4000 logic ICs, op-amps, power MOSFETs, sensors, and passives onto the canvas. Select any placed part to edit its exact resistance, capacitance, voltage, clock frequency, or custom board reference tag in real time.
                </p>
              </div>
              <div className="mt-auto aspect-16/9 max-h-[240px] w-full border-t border-zinc-200 dark:border-[#222936] bg-[#0B0E14] overflow-hidden">
                {!icImgError ? (
                  <img
                    src={capabilityIcImg}
                    alt="Assorted electronic components, DIP integrated circuits, OLED screen, and resistors"
                    referrerPolicy="no-referrer"
                    onError={() => setIcImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-zinc-400 text-xs font-mono">
                    200 Electronic Components &amp; ICs
                  </div>
                )}
              </div>
            </div>

            {/* Capability 02 (col-span-5) */}
            <div className="lg:col-span-5 rounded-xl border border-zinc-200 dark:border-[#222936] bg-[#FAF9F6] dark:bg-[#11151D] p-6 sm:p-7 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <h3 className="font-display text-lg font-bold text-zinc-950 dark:text-zinc-50">
                  02. Obstacle-Avoiding Wiring &amp; Long-Press Move
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  Traces automatically route cleanly around component footprints on an under-board copper layer so wires never cut across ICs or obscure silkscreen labels. Long-press any component or drag its Move handle to reposition while every terminal stays connected.
                </p>
              </div>

              <div className="pt-5 border-t border-zinc-200 dark:border-[#222936] space-y-2.5 text-xs font-mono text-zinc-600 dark:text-zinc-400">
                <div className="flex items-center justify-between">
                  <span>Routing algorithm</span>
                  <span className="text-zinc-900 dark:text-zinc-200">Grid A* Orthogonal</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Layer stack</span>
                  <span className="text-zinc-900 dark:text-zinc-200">Traces Under Parts</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Touch &amp; desktop</span>
                  <span className="text-zinc-900 dark:text-zinc-200">Pinch Zoom + Pan</span>
                </div>
              </div>
            </div>

            {/* Capability 03 (col-span-5) */}
            <div className="lg:col-span-5 rounded-xl border border-zinc-200 dark:border-[#222936] bg-[#FAF9F6] dark:bg-[#11151D] p-6 sm:p-7 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <h3 className="font-display text-lg font-bold text-zinc-950 dark:text-zinc-50">
                  03. Live C++ Simulation &amp; Serial Monitor
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  Write Arduino C++ firmware alongside your schematic and watch LEDs, servos, OLED displays, 7-segment readouts, buzzers, and interactive sensors respond in real time with a live serial console.
                </p>
              </div>
              <div className="pt-5 border-t border-zinc-200 dark:border-[#222936] text-xs font-mono text-zinc-600 dark:text-zinc-400 space-y-2">
                <div className="flex items-center justify-between">
                  <span>Supported syntax</span>
                  <span className="text-zinc-900 dark:text-zinc-200">Arduino C++ / AVR</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Interactive inputs</span>
                  <span className="text-zinc-900 dark:text-zinc-200">Pots, Switches, Sensors</span>
                </div>
              </div>
            </div>

            {/* Capability 04 (col-span-7) */}
            <div className="lg:col-span-7 rounded-xl border border-zinc-200 dark:border-[#222936] bg-[#FAF9F6] dark:bg-[#11151D] p-6 sm:p-7 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <h3 className="font-display text-lg font-bold text-zinc-950 dark:text-zinc-50">
                  04. Separate Compile, Intel HEX Flashing &amp; Local Projects
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  Verify syntax and inspect flash/SRAM usage with the dedicated Compile button, then download a standard Intel .hex image ready for avrdude or hardware programmers. Save unlimited workspaces locally in your browser or export portable JSON backups anytime.
                </p>
              </div>

              <div className="pt-5 border-t border-zinc-200 dark:border-[#222936] flex flex-wrap items-center justify-between gap-4">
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
            </div>
          </div>
        </section>

        {/* AD BANNER 2: MID-PAGE FEATURE BANNER (970 x 250 EDITORIAL BILLBOARD) */}
        <section aria-label="Advertisement Slot 2" className="py-6">
          {banner2 && (
            <AdBannerSlot
              banner={banner2}
              adsenseConfig={adsenseConfig}
              onEditBanner={openAdPublisher}
              onTrackClick={onTrackAdClick}
            />
          )}
        </section>

        {/* SECTION 3: INTERACTIVE COMPONENT CATALOG PREVIEW */}
        <section id="catalog" className="py-12 sm:py-16 border-t border-zinc-200 dark:border-[#222936]">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
            <div className="space-y-2 max-w-xl">
              <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                Hardware Library
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 text-balance">
                Explore {COMPONENTS_CATALOG.length} ready-to-wire components and ICs.
              </h2>
            </div>

            {/* Interactive Category Filter Buttons */}
            <div
              role="tablist"
              aria-label="Filter component preview by category"
              className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-zinc-200/70 dark:bg-[#11151D] border border-zinc-200 dark:border-[#222936]"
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
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-white dark:bg-[#1D2432] text-zinc-950 dark:text-amber-300 font-semibold shadow-xs'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {previewParts.map((part) => (
              <div
                key={part.type}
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
                  <h3 className="font-display text-sm font-bold text-zinc-950 dark:text-zinc-50">
                    {part.name}
                  </h3>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                    {part.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onLaunchWithComponent(part.type)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:text-amber-600 dark:hover:text-amber-400 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Place in Workbench</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 4: STARTER CIRCUIT TEMPLATES */}
        <section id="templates" className="py-12 sm:py-16 border-t border-zinc-200 dark:border-[#222936]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div className="space-y-2 max-w-xl">
              <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                Starter Schematics
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 text-balance">
                Open a pre-wired template and run the simulation immediately.
              </h2>
            </div>
            <button
              type="button"
              onClick={onLaunchWorkbench}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-700 dark:text-amber-400 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Start Blank Project</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {CIRCUIT_PRESETS.slice(0, 3).map((preset) => (
              <div
                key={preset.id}
                className="rounded-xl border border-zinc-200 dark:border-[#222936] bg-[#FAF9F6] dark:bg-[#11151D] p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-mono text-zinc-500 dark:text-zinc-400 tabular-nums">
                    <span>{preset.config.components.length} parts</span>
                    <span aria-hidden="true">·</span>
                    <span>{preset.config.wires.length} traces</span>
                  </div>
                  <h3 className="font-display text-base font-bold text-zinc-950 dark:text-zinc-50">
                    {preset.name}
                  </h3>
                  <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    {preset.summary}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onLaunchWithTemplate(preset.id)}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-zinc-900 dark:bg-[#1C2432] hover:bg-amber-500 hover:text-zinc-950 text-zinc-100 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <span>Open Template</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 5: AD BANNER PUBLISHER CONSOLE (Overview of all 3 Ad Slots) */}
        <section id="ad-publisher" className="py-12 sm:py-16 border-t border-zinc-200 dark:border-[#222936]">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                Google AdSense &amp; Banner Manager
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 text-balance">
                Publish Google AdSense ads across all 3 webpage banners.
              </h2>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                {adsenseConnected
                  ? `Connected to Google AdSense publisher ${adsenseConfig.clientId}. Configure slot IDs, download ads.txt, or switch individual banners to custom sponsors anytime.`
                  : 'Connect your Google AdSense Publisher ID (ca-pub-...) and 3 display ad unit Slot IDs, or paste your AdSense snippet to activate live responsive banners.'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => openAdPublisher('ad-banner-1', true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{adsenseConnected ? 'Manage Google AdSense' : 'Connect Google AdSense'}</span>
            </button>
          </div>

          <div className="rounded-xl border border-zinc-200 dark:border-[#222936] bg-[#FAF9F6] dark:bg-[#11151D] divide-y divide-zinc-200 dark:divide-[#222936]">
            {adBanners.map((banner) => (
              <div
                key={banner.id}
                className="p-5 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-zinc-500 dark:text-zinc-400 tabular-nums">
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                      Banner {banner.slotNumber}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{banner.slotTitle}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        banner.adMode === 'adsense'
                          ? 'text-teal-600 dark:text-teal-400 font-semibold'
                          : banner.published
                          ? 'text-amber-600 dark:text-amber-400 font-semibold'
                          : 'text-zinc-500 dark:text-zinc-400'
                      }
                    >
                      {banner.adMode === 'adsense'
                        ? 'Google AdSense'
                        : banner.published
                        ? 'Custom Sponsor'
                        : 'Open Slot'}
                    </span>
                    {banner.adMode === 'adsense' && banner.adsenseSlotId && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Slot {banner.adsenseSlotId}</span>
                      </>
                    )}
                  </div>
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                    {banner.adMode === 'adsense'
                      ? adsenseConnected && banner.adsenseSlotId
                        ? `Serving Google AdSense responsive unit (${adsenseConfig.clientId} / ${banner.adsenseSlotId})`
                        : 'Waiting for Google AdSense Publisher ID & Slot ID'
                      : banner.published
                      ? `${banner.sponsorName} — ${banner.headline}`
                      : 'No active ad published in this banner slot'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => openAdPublisher(banner.id, banner.adMode === 'adsense')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-zinc-300 dark:border-[#2B3548] bg-white dark:bg-[#171D28] hover:border-amber-500 text-zinc-800 dark:text-zinc-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start md:self-center"
                >
                  <PenSquare className="w-3.5 h-3.5 text-amber-500" />
                  <span>{banner.adMode === 'adsense' ? 'Configure AdSense' : 'Edit Banner'}</span>
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* AD BANNER 3: PRE-FOOTER PARTNER BANNER (728 x 90) */}
        <section aria-label="Advertisement Slot 3" className="py-6 pb-12">
          {banner3 && (
            <AdBannerSlot
              banner={banner3}
              adsenseConfig={adsenseConfig}
              onEditBanner={openAdPublisher}
              onTrackClick={onTrackAdClick}
            />
          )}
        </section>
      </main>

      {/* QUIET FOOTER */}
      <footer className="border-t border-zinc-200 dark:border-[#222936] bg-[#FAF9F6] dark:bg-[#0E1218]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-zinc-500 dark:text-zinc-400">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-display font-bold text-sm text-zinc-900 dark:text-zinc-100">
              Sukartronics
            </span>
            <span aria-hidden="true">·</span>
            <span>Microcontroller &amp; Circuit Workbench</span>
            <span aria-hidden="true">·</span>
            <span>© {new Date().getFullYear()} Sukartronics</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <a href="#capabilities" className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors">
              Capabilities
            </a>
            <a href="#catalog" className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors">
              Catalog
            </a>
            <button
              type="button"
              onClick={() => openAdPublisher('ad-banner-1')}
              className="inline-flex items-center gap-1 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
            >
              <Megaphone className="w-3.5 h-3.5" />
              <span>Publish Ads</span>
            </button>
            <a
              href="/sukartronics-app.zip"
              download="sukartronics-app.zip"
              className="inline-flex items-center gap-1 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-amber-500" />
              <span>Download App (.zip)</span>
            </a>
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

      {/* Ad Banner Publisher Modal */}
      <AdPublisherModal
        open={publisherModalOpen}
        initialSlotId={editingSlotId}
        initialModeTab={publisherInitialTab}
        banners={adBanners}
        adsenseConfig={adsenseConfig}
        onClose={() => setPublisherModalOpen(false)}
        onSaveBanner={onSaveAdBanner}
        onSaveAllAdSense={onSaveAllAdSense}
        onResetBanner={onResetAdBanner}
      />
    </div>
  );
};
