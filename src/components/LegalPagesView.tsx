import React, { useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bug,
  CheckCircle2,
  Cpu,
  ExternalLink,
  Lightbulb,
  MessageSquareHeart,
  ShieldCheck,
} from 'lucide-react';
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { GuideInteractiveWidget } from './GuideInteractiveWidgets';
import { EditorCursor, ScrollTypewriterLines } from './MotionPrimitives';
import { COMPONENTS_CATALOG } from '../data/componentsCatalog';
import {
  ADSENSE_PUBLISHER_ID,
  ELECTRONICS_GUIDES,
  ElectronicsGuide,
  POLICY_LAST_UPDATED,
  SUPPORT_BUG_URL,
  SUPPORT_FEATURE_URL,
  SUPPORT_ISSUES_URL,
} from '../data/educationalContent';
import { SIMULATOR_COMPARISON_ROWS } from '../data/seoSchema';

export type WebpageSubPage =
  | { type: 'home' }
  | { type: 'compare' }
  | { type: 'about' }
  | { type: 'privacy' }
  | { type: 'terms' }
  | { type: 'contact' }
  | { type: 'guide'; slug: string };

export const SimulatorComparisonTable: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 90%', 'end 40%'],
  });

  const smooth = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 26,
    mass: 0.48,
    restDelta: 0.0005,
  });

  const progressScaleX = useTransform(smooth, [0, 1], [0, 1]);

  // 3 collaborative cursors gliding across the comparison matrix on scroll
  const c1X = useTransform(smooth, [0, 0.35, 0.7, 1], ['8%', '32%', '26%', '34%']);
  const c1Y = useTransform(smooth, [0, 0.35, 0.7, 1], ['12%', '36%', '68%', '86%']);

  const c2X = useTransform(smooth, [0, 0.4, 0.75, 1], ['58%', '76%', '54%', '66%']);
  const c2Y = useTransform(smooth, [0, 0.4, 0.75, 1], ['22%', '54%', '40%', '74%']);

  const c3X = useTransform(smooth, [0, 0.3, 0.65, 1], ['84%', '36%', '42%', '31%']);
  const c3Y = useTransform(smooth, [0, 0.3, 0.65, 1], ['18%', '24%', '58%', '84%']);

  const cursorOpacity = useTransform(smooth, [0.02, 0.12, 0.94, 1], [0, 1, 1, 0.9]);

  return (
    <div
      ref={containerRef}
      className="relative rounded-2xl p-[1.5px] overflow-hidden shadow-xl shadow-black/5 dark:shadow-black/35"
    >
      {/* Subtle rotating amber → teal border beam around the table */}
      <div
        aria-hidden="true"
        className="kinetic-border-beam pointer-events-none absolute -inset-[65%] opacity-55 dark:opacity-75"
      />

      <div className="relative z-10 rounded-[14.5px] bg-[#FAF9F6] dark:bg-[#0D1119] overflow-hidden border border-zinc-200/80 dark:border-[#222936]">
        {/* Top scroll progress bar */}
        <div className="h-[2.5px] w-full bg-zinc-200/70 dark:bg-[#171E2B] overflow-hidden">
          <motion.div
            style={{
              scaleX: prefersReduced ? 1 : progressScaleX,
              transformOrigin: '0% 50%',
            }}
            className="h-full w-full bg-gradient-to-r from-amber-500 via-emerald-400 to-teal-400"
          />
        </div>

        {/* Window-style comparison header strip */}
        <div className="px-4 py-2.5 border-b border-zinc-200 dark:border-[#1E2636] bg-zinc-100/80 dark:bg-[#101520] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
          <div className="flex items-center gap-2 text-zinc-700 dark:text-zinc-300">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" aria-hidden="true" />
            <span>Live Simulator Matrix · {SIMULATOR_COMPARISON_ROWS.length} Criteria</span>
          </div>
          <span className="text-zinc-500 dark:text-zinc-400">
            Hover any row to inspect differences
          </span>
        </div>

        {/* Scrollable table canvas with 3 floating multiplayer cursors */}
        <div className="relative">
          <div className="overflow-x-auto h-scroll-bar">
            <table className="w-full min-w-[720px] text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-zinc-100/70 dark:bg-[#121824] border-b border-zinc-200 dark:border-[#222936]">
                  <th className="px-4 py-4 font-semibold text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                    Capability
                  </th>
                  <th className="relative px-4 py-4 font-bold text-amber-800 dark:text-amber-300 whitespace-nowrap bg-amber-500/10 dark:bg-amber-500/12 border-x border-amber-500/40">
                    {/* Corner drafting anchor ticks on highlighted column */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-0 -left-[1px] w-2 h-2 border-t-2 border-l-2 border-amber-500"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-0 -right-[1px] w-2 h-2 border-t-2 border-r-2 border-amber-500"
                    />
                    <div className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span>Sukartronics</span>
                    </div>
                  </th>
                  <th className="px-4 py-4 font-semibold text-zinc-700 dark:text-zinc-300 whitespace-nowrap">
                    Tinkercad Circuits
                  </th>
                  <th className="px-4 py-4 font-semibold text-zinc-700 dark:text-zinc-300 whitespace-nowrap">
                    Wokwi
                  </th>
                  <th className="px-4 py-4 font-semibold text-zinc-700 dark:text-zinc-300 whitespace-nowrap">
                    Falstad Circuit
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200/80 dark:divide-[#1D2534]">
                {SIMULATOR_COMPARISON_ROWS.map((row, idx) => (
                  <motion.tr
                    key={row.feature}
                    initial={prefersReduced ? false : { opacity: 0, x: -10 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{
                      duration: 0.42,
                      delay: Math.min(idx * 0.04, 0.28),
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="group transition-colors hover:bg-zinc-200/45 dark:hover:bg-[#161D2B]/90"
                  >
                    <td className="px-4 py-3.5 font-semibold text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                      <ScrollTypewriterLines
                        as="span"
                        text={row.feature}
                        accent="amber"
                        offsetStart="start 96%"
                        offsetEnd="center 55%"
                        ghostOpacity={0.22}
                      />
                    </td>
                    <td className="px-4 py-3.5 text-zinc-950 dark:text-amber-50 font-medium bg-amber-500/[0.06] dark:bg-amber-500/[0.08] border-x border-amber-500/35 group-hover:bg-amber-500/12 transition-colors">
                      <div className="flex items-start gap-1.5">
                        <span
                          aria-hidden="true"
                          className="mt-1.5 w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"
                        />
                        <ScrollTypewriterLines
                          as="span"
                          text={row.sukartronics}
                          accent="emerald"
                          offsetStart="start 96%"
                          offsetEnd="center 50%"
                          ghostOpacity={0.2}
                        />
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-zinc-600 dark:text-zinc-400">
                      <ScrollTypewriterLines
                        as="span"
                        text={row.tinkercad}
                        accent="teal"
                        offsetStart="start 96%"
                        offsetEnd="center 50%"
                        ghostOpacity={0.22}
                      />
                    </td>
                    <td className="px-4 py-3.5 text-zinc-600 dark:text-zinc-400">
                      <ScrollTypewriterLines
                        as="span"
                        text={row.wokwi}
                        accent="teal"
                        offsetStart="start 96%"
                        offsetEnd="center 50%"
                        ghostOpacity={0.22}
                      />
                    </td>
                    <td className="px-4 py-3.5 text-zinc-600 dark:text-zinc-400">
                      <ScrollTypewriterLines
                        as="span"
                        text={row.falstad}
                        accent="teal"
                        offsetStart="start 96%"
                        offsetEnd="center 50%"
                        ghostOpacity={0.22}
                      />
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 3 Live Collaborative Cursors gliding smoothly across the table on scroll */}
          {!prefersReduced && (
            <>
              <motion.div
                style={{ left: c1X, top: c1Y, opacity: cursorOpacity }}
                className="pointer-events-none hidden sm:block absolute z-20 -translate-x-[2px] -translate-y-[2px]"
              >
                <EditorCursor label="Draft" color="amber" />
              </motion.div>
              <motion.div
                style={{ left: c2X, top: c2Y, opacity: cursorOpacity }}
                className="pointer-events-none hidden sm:block absolute z-20 -translate-x-[2px] -translate-y-[2px]"
              >
                <EditorCursor label="Compare" color="teal" />
              </motion.div>
              <motion.div
                style={{ left: c3X, top: c3Y, opacity: cursorOpacity }}
                className="pointer-events-none hidden sm:block absolute z-20 -translate-x-[2px] -translate-y-[2px]"
              >
                <EditorCursor label="Verify" color="emerald" />
              </motion.div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

interface LegalPagesViewProps {
  page: Exclude<WebpageSubPage, { type: 'home' }>;
  onNavigate: (page: WebpageSubPage) => void;
  onLaunchWorkbench: () => void;
  onLaunchWithTemplate: (presetId: string) => void;
  onLaunchWithComponent: (componentType: string) => void;
  onOpenSupportModal?: () => void;
}

export const LegalPagesView: React.FC<LegalPagesViewProps> = ({
  page,
  onNavigate,
  onLaunchWorkbench,
  onLaunchWithTemplate,
  onLaunchWithComponent,
  onOpenSupportModal,
}) => {
  const renderBackLink = (trailLabel?: string, isGuide?: boolean) => (
    <div className="mb-8 flex flex-col gap-3">
      <button
        type="button"
        onClick={() => onNavigate({ type: 'home' })}
        className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:text-amber-700 dark:hover:text-amber-400 transition-colors cursor-pointer w-fit"
      >
        <ArrowLeft className="w-4 h-4 shrink-0" />
        <span>Back to Sukartronics Home</span>
      </button>
      {trailLabel && (
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400"
        >
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate({ type: 'home' });
            }}
            className="hover:text-amber-700 dark:hover:text-amber-400 transition-colors"
          >
            Home
          </a>
          <span aria-hidden="true">/</span>
          {isGuide && (
            <>
              <a
                href="/#guides"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate({ type: 'home' });
                }}
                className="hover:text-amber-700 dark:hover:text-amber-400 transition-colors"
              >
                Guides
              </a>
              <span aria-hidden="true">/</span>
            </>
          )}
          <span className="text-zinc-800 dark:text-zinc-200 font-medium">{trailLabel}</span>
        </nav>
      )}
    </div>
  );

  if (page.type === 'compare') {
    return (
      <article className="py-10 sm:py-14 max-w-5xl mx-auto space-y-10">
        {renderBackLink('Compare Simulators')}

        <header className="space-y-4 pb-8 border-b border-zinc-200 dark:border-[#222936]">
          <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
            Online Circuit Simulator Comparison
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 text-balance">
            Sukartronics vs. Tinkercad Circuits, Wokwi &amp; Falstad
          </h1>
          <p className="text-base text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-3xl">
            Sukartronics is a free, login-free online circuit simulator built for instant solderless breadboard prototyping, live Electrical Rule Checking (ERC), Arduino C++ simulation, Intel HEX/AVRDUDE output, and local-first privacy. Below is a factual side-by-side overview so you can pick the right tool for each build.
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={onLaunchWorkbench}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Cpu className="w-4 h-4 shrink-0" />
              <span>Try Sukartronics Free — No Login</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </header>

        <section className="space-y-4">
          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            Feature-by-Feature Comparison
          </h2>
          <SimulatorComparisonTable />
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Feature notes reflect typical free-tier capabilities as publicly documented. Slide the table sideways on smaller screens to view all columns.
          </p>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-xl border border-zinc-200 dark:border-[#222936] bg-[#FAF9F6] dark:bg-[#11151D] p-6 space-y-2.5">
            <h2 className="font-display text-lg font-bold text-zinc-950 dark:text-zinc-50">
              When to choose Sukartronics
            </h2>
            <ul className="space-y-2 pl-5 list-disc text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
              <li>You want instant prototyping without creating an account.</li>
              <li>You wire 170-, 400-, or 830-tie breadboards and want live copper strip tracing.</li>
              <li>You want ERC warnings for LED resistors, decoupling caps, polarity, and MOSFET gates.</li>
              <li>You export Intel HEX binaries, AVRDUDE commands, Web Serial uploads, or CSV BOMs.</li>
              <li>You want interactive circuit guidance directly beside the canvas.</li>
            </ul>
          </div>
          <div className="rounded-xl border border-zinc-200 dark:border-[#222936] bg-[#FAF9F6] dark:bg-[#11151D] p-6 space-y-2.5">
            <h2 className="font-display text-lg font-bold text-zinc-950 dark:text-zinc-50">
              Where other tools excel
            </h2>
            <ul className="space-y-2 pl-5 list-disc text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
              <li>
                <strong className="text-zinc-900 dark:text-zinc-100">Tinkercad Circuits:</strong>{' '}
                Autodesk classroom rosters and block-based coding for younger beginners.
              </li>
              <li>
                <strong className="text-zinc-900 dark:text-zinc-100">Wokwi:</strong>{' '}
                Cloud-compiled multi-architecture MCU firmware (ESP32, RP2040, STM32) and VS Code workflows.
              </li>
              <li>
                <strong className="text-zinc-900 dark:text-zinc-100">Falstad Circuit:</strong>{' '}
                Fast idealized analog waveform animations and schematic textbook demos.
              </li>
            </ul>
          </div>
        </section>
      </article>
    );
  }

  if (page.type === 'guide') {
    const guide: ElectronicsGuide =
      ELECTRONICS_GUIDES.find((g) => g.slug === page.slug) ?? ELECTRONICS_GUIDES[0];

    const otherGuides = ELECTRONICS_GUIDES.filter((g) => g.slug !== guide.slug).slice(0, 3);

    return (
      <article className="py-10 sm:py-14 max-w-3xl mx-auto">
        {renderBackLink(guide.title, true)}

        <header className="space-y-4 pb-8 border-b border-zinc-200 dark:border-[#222936]">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-zinc-500 dark:text-zinc-400">
            <span className="text-amber-700 dark:text-amber-400">Guide {guide.number}</span>
            <span aria-hidden="true">·</span>
            <span>{guide.category}</span>
            <span aria-hidden="true">·</span>
            <span>{guide.readingTime}</span>
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 leading-tight text-balance">
            {guide.title}
          </h1>
          <p className="text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
            {guide.summary}
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onLaunchWithTemplate(guide.relatedPresetId)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Cpu className="w-4 h-4 shrink-0" />
              <span>Open Live Circuit in Workbench</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </header>

        <section
          aria-label="Quick summary"
          className="mt-8 rounded-xl border border-zinc-200 dark:border-[#222936] bg-[#FAF9F6] dark:bg-[#11151D] p-5 space-y-2.5"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
            Quick Summary (BLUF)
          </p>
          <p className="text-sm sm:text-base font-medium text-zinc-900 dark:text-zinc-100 leading-relaxed">
            {guide.bluf}
          </p>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 pt-2 border-t border-zinc-200/70 dark:border-[#222936] leading-relaxed">
            <strong className="text-zinc-800 dark:text-zinc-200">Key takeaway:</strong> {guide.keyTakeaway}
          </p>
        </section>

        <div className="mt-10 space-y-10">
          {guide.sections.map((section, sectionIdx) => (
            <React.Fragment key={section.heading}>
              <section className="space-y-4">
                <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
                  {section.heading}
                </h2>

              {section.paragraphs.map((paragraph, idx) => (
                <p
                  key={idx}
                  className="text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed"
                >
                  {paragraph}
                </p>
              ))}

              {section.formula && (
                <div className="rounded-lg border border-zinc-200 dark:border-[#263042] bg-zinc-100/80 dark:bg-[#10151E] px-4 py-3 font-mono text-xs sm:text-sm text-zinc-900 dark:text-amber-300 overflow-x-auto">
                  {section.formula}
                </div>
              )}

              {section.bullets && (
                <ul className="space-y-2 pl-5 list-disc text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed">
                  {section.bullets.map((bullet, idx) => (
                    <li key={idx}>{bullet}</li>
                  ))}
                </ul>
              )}

              {section.table && (
                <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-[#222936]">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-zinc-100/80 dark:bg-[#131923] border-b border-zinc-200 dark:border-[#222936]">
                        {section.table.headers.map((header) => (
                          <th
                            key={header}
                            className="px-4 py-3 font-semibold text-zinc-900 dark:text-zinc-100 whitespace-nowrap"
                          >
                            {header}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200 dark:divide-[#222936] bg-[#FAF9F6] dark:bg-[#0E1218]">
                      {section.table.rows.map((row, rowIdx) => (
                        <tr key={rowIdx}>
                          {row.map((cell, cellIdx) => (
                            <td
                              key={cellIdx}
                              className={`px-4 py-2.5 text-zinc-700 dark:text-zinc-300 ${
                                cellIdx === 0 ? 'font-mono font-medium text-zinc-900 dark:text-zinc-100' : ''
                              }`}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              </section>
              {sectionIdx === 0 && (
                <GuideInteractiveWidget
                  widgetId={guide.widgetId}
                  onOpenLiveCircuit={() => onLaunchWithTemplate(guide.relatedPresetId)}
                />
              )}
            </React.Fragment>
          ))}
        </div>

        {/* Try It Directly in Sukartronics Workbench */}
        <div className="mt-12 rounded-xl border border-zinc-200 dark:border-[#222936] bg-[#FAF9F6] dark:bg-[#11151D] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="font-display text-base font-bold text-zinc-950 dark:text-zinc-50">
              Ready to wire &amp; test on the live breadboard?
            </h3>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
              Load the pre-wired companion circuit straight into the Sukartronics workbench to tweak values and observe live behavior.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onLaunchWithTemplate(guide.relatedPresetId)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Cpu className="w-4 h-4 shrink-0" />
              <span>Open Live Circuit in Workbench</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>

        {/* Continue Reading */}
        <div className="mt-12 pt-8 border-t border-zinc-200 dark:border-[#222936]">
          <h3 className="font-display text-lg font-bold text-zinc-950 dark:text-zinc-50 mb-4">
            More Electronics Guides
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {otherGuides.map((item) => (
              <button
                key={item.slug}
                type="button"
                onClick={() => onNavigate({ type: 'guide', slug: item.slug })}
                className="text-left rounded-xl border border-zinc-200 dark:border-[#222936] bg-[#FAF9F6] dark:bg-[#11151D] p-4 hover:border-amber-500/60 transition-colors cursor-pointer flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <span className="text-[11px] font-mono text-amber-700 dark:text-amber-400">
                    {item.category}
                  </span>
                  <p className="font-display text-sm font-bold text-zinc-950 dark:text-zinc-50 leading-snug">
                    {item.title}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>{item.readingTime}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </article>
    );
  }

  if (page.type === 'about') {
    return (
      <article className="py-10 sm:py-14 max-w-3xl mx-auto space-y-8">
        {renderBackLink('About')}

        <header className="space-y-3 pb-6 border-b border-zinc-200 dark:border-[#222936]">
          <p className="text-xs font-medium text-amber-700 dark:text-amber-400">About Us</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            About Sukartronics
          </h1>
          <p className="text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
            An accessible, browser-native electronics education hub, circuit drafting workspace, and microcontroller simulation workbench built for students, makers, and hardware engineers.
          </p>
        </header>

        <section className="space-y-4 text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <h2 className="font-display text-xl font-bold text-zinc-950 dark:text-zinc-50">
            Our Mission
          </h2>
          <p>
            Learning electronics and embedded firmware often stalls before the first LED blinks because desktop CAD tools are heavy to install, hardware kits can be expensive, and datasheets are scattered across dozens of PDFs. Sukartronics bridges that gap by pairing original, plain-language electronics reference guides with an interactive browser workbench that requires no sign-up or installation.
          </p>
          <p>
            Whether you are learning how solderless breadboard contact strips connect for the first time, calculating NE555 astable frequencies, expanding GPIO pins with a 74HC595 shift register, or compiling Arduino C++ into Intel HEX firmware, Sukartronics lets you read the theory and test the circuit in the same place.
          </p>
        </section>

        <section className="space-y-4 text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <h2 className="font-display text-xl font-bold text-zinc-950 dark:text-zinc-50">
            What Sukartronics Offers
          </h2>
          <ul className="space-y-2.5 pl-5 list-disc">
            <li>
              <strong className="text-zinc-950 dark:text-zinc-100">
                {COMPONENTS_CATALOG.length.toLocaleString()}+ Electronic Components &amp; ICs:
              </strong>{' '}
              Microcontroller development boards (Arduino, ESP32, STM32, RP2040), 74HC/CD4000 logic ICs, analog timers, op-amps, power MOSFETs, sensors, displays, and editable passive values.
            </li>
            <li>
              <strong className="text-zinc-950 dark:text-zinc-100">
                Interactive Solderless Breadboards &amp; Live ERC:
              </strong>{' '}
              170-tie, 400-tie, and 830-tie breadboards with automatic 2.54 mm socket snapping, live copper strip highlighting, and real-time bench-ready Electrical Rule Checking.
            </li>
            <li>
              <strong className="text-zinc-950 dark:text-zinc-100">
                Real-Time C++ Simulation &amp; Intel HEX Export:
              </strong>{' '}
              Write Arduino sketches, inspect Serial Monitor telemetry, verify syntax and memory budgets, and download portable JSON backups or standard Intel .hex firmware images.
            </li>
            <li>
              <strong className="text-zinc-950 dark:text-zinc-100">
                Original Technical Guides:
              </strong>{' '}
              Practical hardware tutorials featuring verified engineering formulas, pinout reference tables, and circuit safety habits.
            </li>
          </ul>
        </section>

        <section className="space-y-4 text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <h2 className="font-display text-xl font-bold text-zinc-950 dark:text-zinc-50">
            Editorial Standards &amp; Privacy-First Architecture
          </h2>
          <p>
            Every electronics guide published on Sukartronics is written to prioritize practical engineering accuracy, component safety, and clear mathematical derivations. All user circuit projects and sketches are stored locally inside your own web browser so you retain full ownership of your work without creating an account.
          </p>
          <p>
            Have feedback, a component request, or a bug report? Open our{' '}
            <button
              type="button"
              onClick={() => (onOpenSupportModal ? onOpenSupportModal() : onNavigate({ type: 'contact' }))}
              className="text-amber-700 dark:text-amber-400 underline underline-offset-4 cursor-pointer"
            >
              Feedback &amp; Support panel
            </button>{' '}
            or submit an issue directly on our{' '}
            <a
              href={SUPPORT_ISSUES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-amber-700 dark:text-amber-400 underline underline-offset-4"
            >
              public issue tracker
            </a>
            .
          </p>
        </section>
      </article>
    );
  }

  if (page.type === 'privacy') {
    return (
      <article className="py-10 sm:py-14 max-w-3xl mx-auto space-y-8">
        {renderBackLink('Privacy Policy')}

        <header className="space-y-3 pb-6 border-b border-zinc-200 dark:border-[#222936]">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-amber-700 dark:text-amber-400">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Last Updated: {POLICY_LAST_UPDATED}</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            Privacy Policy
          </h1>
          <p className="text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
            This Privacy Policy explains how Sukartronics handles information when you visit our website, read our electronics guides, or use the circuit simulation workbench.
          </p>
        </header>

        <section className="space-y-3 text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <h2 className="font-display text-xl font-bold text-zinc-950 dark:text-zinc-50">
            1. Information We Collect &amp; Local Browser Storage
          </h2>
          <p>
            Sukartronics does not require user registration, accounts, or logins. When you create schematics, write Arduino C++ code, choose light or dark mode, or dismiss our cookie notice, that data is saved strictly on your own device using your browser’s local storage (<code className="font-mono text-xs px-1.5 py-0.5 rounded bg-zinc-200/70 dark:bg-[#171D28]">localStorage</code>). We do not upload your saved circuits to a remote database.
          </p>
          <p>
            If you choose to submit a bug report or component request through our external issue tracker, only the information you voluntarily publish in that ticket is submitted.
          </p>
        </section>

        <section className="space-y-3 text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <h2 className="font-display text-xl font-bold text-zinc-950 dark:text-zinc-50">
            2. Google AdSense &amp; Third-Party Advertising Cookies
          </h2>
          <p>
            To keep Sukartronics free for students and makers, we display advertisements served by{' '}
            <strong className="text-zinc-950 dark:text-zinc-100">Google AdSense</strong> (Publisher ID:{' '}
            <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-zinc-200/70 dark:bg-[#171D28]">
              {ADSENSE_PUBLISHER_ID}
            </code>
            ).
          </p>
          <ul className="space-y-2 pl-5 list-disc">
            <li>
              Third-party vendors, including Google, use cookies to serve ads based on a visitor’s prior visits to Sukartronics or other websites on the internet.
            </li>
            <li>
              Google’s use of advertising cookies enables it and its partners to serve ads to our visitors based on their visit to this site and/or other sites on the internet.
            </li>
            <li>
              Visitors may opt out of personalized advertising at any time by visiting{' '}
              <a
                href="https://adssettings.google.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 underline underline-offset-4"
              >
                <span>Google Ads Settings</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              . You can also opt out of a third-party vendor’s use of cookies for personalized advertising by visiting{' '}
              <a
                href="https://www.aboutads.info/choices/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 underline underline-offset-4"
              >
                <span>www.aboutads.info</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              .
            </li>
            <li>
              To learn more about how Google uses data when you visit partner sites, please review{' '}
              <a
                href="https://policies.google.com/technologies/partner-sites"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 underline underline-offset-4"
              >
                <span>How Google uses information from sites or apps that use our services</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              .
            </li>
          </ul>
        </section>

        <section className="space-y-3 text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <h2 className="font-display text-xl font-bold text-zinc-950 dark:text-zinc-50">
            3. Server Logs &amp; Security
          </h2>
          <p>
            Like most standard websites, our hosting infrastructure automatically records basic technical request logs (such as anonymized IP address, browser type, referring page, and timestamps) to maintain uptime, prevent abuse, and diagnose technical errors. These logs are not linked to personally identifiable profiles.
          </p>
        </section>

        <section className="space-y-3 text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <h2 className="font-display text-xl font-bold text-zinc-950 dark:text-zinc-50">
            4. Managing Cookies &amp; Your Privacy Rights (GDPR / CCPA)
          </h2>
          <p>
            You can clear or block cookies and local storage at any time through your web browser settings. Clearing local storage will remove locally saved circuit projects unless you export them as JSON files first.
          </p>
          <p>
            Visitors in the European Economic Area (EEA), the United Kingdom, and California have the right to opt out of personalized advertising as described above and manage all browser storage locally.
          </p>
        </section>

        <section className="space-y-3 text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <h2 className="font-display text-xl font-bold text-zinc-950 dark:text-zinc-50">
            5. Children’s Privacy
          </h2>
          <p>
            Sukartronics is an educational electronics platform suitable for general audiences. We do not knowingly collect personal contact information from children under 13 years of age.
          </p>
        </section>

        <section className="space-y-3 text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <h2 className="font-display text-xl font-bold text-zinc-950 dark:text-zinc-50">
            6. Changes &amp; Support
          </h2>
          <p>
            We may update this Privacy Policy periodically to reflect regulatory updates or site improvements. Any revisions will be posted on this page with an updated revision date. For privacy or policy questions, visit our{' '}
            <button
              type="button"
              onClick={() => (onOpenSupportModal ? onOpenSupportModal() : onNavigate({ type: 'contact' }))}
              className="text-amber-700 dark:text-amber-400 underline underline-offset-4 cursor-pointer"
            >
              Feedback &amp; Support
            </button>{' '}
            page.
          </p>
        </section>
      </article>
    );
  }

  if (page.type === 'terms') {
    return (
      <article className="py-10 sm:py-14 max-w-3xl mx-auto space-y-8">
        {renderBackLink('Terms of Service')}

        <header className="space-y-3 pb-6 border-b border-zinc-200 dark:border-[#222936]">
          <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
            Last Updated: {POLICY_LAST_UPDATED}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            Terms of Service &amp; Engineering Disclaimer
          </h1>
          <p className="text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
            By accessing Sukartronics, its technical documentation, or its browser-based circuit workbench, you agree to the following terms and engineering safety notices.
          </p>
        </header>

        <section className="space-y-3 text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <h2 className="font-display text-xl font-bold text-zinc-950 dark:text-zinc-50">
            1. Educational &amp; Simulation-Only Engineering Disclaimer
          </h2>
          <p>
            Sukartronics is provided strictly as an educational learning aid and prototyping workspace. Simulated voltage levels, logic states, Electrical Rule Check (ERC) estimates, timing intervals, and memory figures are simplified software models and do not capture every real-world parasitic effect, thermal limit, or component tolerance.
          </p>
          <p>
            Before powering any physical electronic circuit or flashing compiled firmware to hardware, you are solely responsible for verifying pinouts, maximum voltage/current ratings, power dissipation, polarity, and safety compliance against the official manufacturer datasheets. Never use Sukartronics simulations to validate mains-voltage, medical, automotive, or life-safety equipment.
          </p>
        </section>

        <section className="space-y-3 text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <h2 className="font-display text-xl font-bold text-zinc-950 dark:text-zinc-50">
            2. Ownership of User Projects &amp; Site Content
          </h2>
          <p>
            You retain full ownership of all circuits, JSON exports, C++ code, and compiled HEX files you author inside Sukartronics. All original website design, educational guides, component artwork, and application code remain the intellectual property of Sukartronics and may not be scraped, republished wholesale, or redistributed as a competing service without prior written permission.
          </p>
        </section>

        <section className="space-y-3 text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <h2 className="font-display text-xl font-bold text-zinc-950 dark:text-zinc-50">
            3. Acceptable Use
          </h2>
          <p>
            You agree to use Sukartronics lawfully and not to attempt unauthorized automated scraping, denial-of-service traffic, malicious script injection, or interference with advertising or site infrastructure.
          </p>
        </section>

        <section className="space-y-3 text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <h2 className="font-display text-xl font-bold text-zinc-950 dark:text-zinc-50">
            4. Limitation of Liability
          </h2>
          <p>
            Sukartronics is provided on an “as is” and “as available” basis without warranties of any kind. Because user projects are stored in your local browser storage, we recommend exporting JSON backups of important work. Sukartronics is not liable for data loss, damaged physical hardware, or indirect damages arising from use of the site.
          </p>
        </section>

        <section className="space-y-3 text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed">
          <h2 className="font-display text-xl font-bold text-zinc-950 dark:text-zinc-50">
            5. Support
          </h2>
          <p>
            Questions regarding these Terms of Service can be submitted through our{' '}
            <button
              type="button"
              onClick={() => (onOpenSupportModal ? onOpenSupportModal() : onNavigate({ type: 'contact' }))}
              className="text-amber-700 dark:text-amber-400 underline underline-offset-4 cursor-pointer"
            >
              Feedback &amp; Support
            </button>{' '}
            channel.
          </p>
        </section>
      </article>
    );
  }

  // page.type === 'contact'
  return (
    <article className="py-10 sm:py-14 max-w-3xl mx-auto space-y-8">
      {renderBackLink('Contact')}

      <header className="space-y-3 pb-6 border-b border-zinc-200 dark:border-[#222936]">
        <p className="text-xs font-medium text-amber-700 dark:text-amber-400">Feedback &amp; Support</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
          Sukartronics Feedback &amp; Support
        </h1>
        <p className="text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
          Report a simulation bug, request a new microcontroller or IC for the catalog, or suggest improvements to our electronics guides.
        </p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <a
          href={SUPPORT_BUG_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="group rounded-xl border border-zinc-200 dark:border-[#222936] bg-[#FAF9F6] dark:bg-[#11151D] p-6 hover:border-amber-500/70 transition-colors flex flex-col justify-between gap-4"
        >
          <div className="flex items-center justify-between">
            <Bug className="w-5 h-5 text-red-500" />
            <ExternalLink className="w-4 h-4 text-zinc-400 group-hover:text-amber-500 transition-colors" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-display text-base font-bold text-zinc-950 dark:text-zinc-50">
              Submit a Bug Report
            </h2>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Found an issue with breadboard wiring, ERC warnings, C++ transpilation, or HEX compilation? Open an issue on our tracker.
            </p>
          </div>
        </a>

        <a
          href={SUPPORT_FEATURE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="group rounded-xl border border-zinc-200 dark:border-[#222936] bg-[#FAF9F6] dark:bg-[#11151D] p-6 hover:border-teal-500/70 transition-colors flex flex-col justify-between gap-4"
        >
          <div className="flex items-center justify-between">
            <Lightbulb className="w-5 h-5 text-teal-500" />
            <ExternalLink className="w-4 h-4 text-zinc-400 group-hover:text-teal-500 transition-colors" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-display text-base font-bold text-zinc-950 dark:text-zinc-50">
              Request a Component or Feature
            </h2>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Suggest new DIP ICs, power MOSFETs, sensors, starter templates, or ERC checks for upcoming Sukartronics releases.
            </p>
          </div>
        </a>
      </div>

      <div className="rounded-xl border border-zinc-200 dark:border-[#222936] bg-[#FAF9F6] dark:bg-[#11151D] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <MessageSquareHeart className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-display text-sm font-bold text-zinc-950 dark:text-zinc-50">
              Quick Support Modal &amp; Privacy Summary
            </p>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Copy your browser environment info for bug reports or review how Sukartronics protects your local circuit projects.
            </p>
          </div>
        </div>
        {onOpenSupportModal && (
          <button
            type="button"
            onClick={onOpenSupportModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Open Support Modal</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </article>
  );
};
