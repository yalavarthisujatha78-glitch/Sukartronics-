import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Play } from 'lucide-react';
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { EditorCursor, ScrollTypewriterLines } from './MotionPrimitives';

const SKETCH_LINES = [
  'const int LED_PIN = 13;',
  '',
  'void setup() {',
  '  pinMode(LED_PIN, OUTPUT);',
  '  Serial.begin(9600);',
  '}',
  '',
  'void loop() {',
  '  digitalWrite(LED_PIN, HIGH);',
  '  Serial.println("PULSE ON");',
  '  delay(450);',
  '  digitalWrite(LED_PIN, LOW);',
  '  delay(450);',
  '}',
];

const FULL_SKETCH = SKETCH_LINES.join('\n');
const TOTAL_CHARS = FULL_SKETCH.length;

const HEADER_TAG = 'Live Editing Showcase · Schematic + Firmware';

const LINE_START_OFFSETS: number[] = (() => {
  const offsets: number[] = [];
  let cursor = 0;
  for (const line of SKETCH_LINES) {
    offsets.push(cursor);
    cursor += line.length + 1; // +1 for newline
  }
  return offsets;
})();

function getTokenClass(line: string): string[] {
  const classes = new Array(line.length).fill('text-zinc-100');
  const tokenRegex =
    /("(?:\\.|[^"\\])*"|\b(?:const|int|void)\b|\b(?:HIGH|OUTPUT|LOW)\b|\b(?:setup|loop|pinMode|digitalWrite|delay|Serial|begin|println)\b|\b\d+\b)/g;

  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(line)) !== null) {
    const tok = match[0];
    let cls = 'text-sky-300';
    if (tok.startsWith('"')) {
      cls = 'text-emerald-400';
    } else if (/^\d+$/.test(tok)) {
      cls = 'text-amber-300';
    } else if (/^(HIGH|LOW|OUTPUT)$/.test(tok)) {
      cls = 'text-teal-300 font-medium';
    } else if (/^(const|int|void)$/.test(tok)) {
      cls = 'text-amber-400 font-medium';
    }
    for (let i = match.index; i < match.index + tok.length; i++) {
      classes[i] = cls;
    }
  }
  return classes;
}

const LINE_TOKEN_CLASSES = SKETCH_LINES.map((l) => getTokenClass(l));

/**
 * Zero-layout-shift line-wise syntax-highlighted code renderer.
 * Every line stays in its exact row while characters smoothly type in
 * letter-by-letter with a soft feathered teal leading edge and blinking caret.
 */
function renderCodeSlice(floatChar: number, showCaret: boolean): React.ReactNode {
  const activeGlobal = Math.min(TOTAL_CHARS - 1, Math.max(0, Math.floor(floatChar)));
  const ghostOp = 0.1;

  return SKETCH_LINES.map((line, lineIdx) => {
    const lineStart = LINE_START_OFFSETS[lineIdx];
    const lineEnd = lineStart + line.length;
    const isActiveLine =
      showCaret && floatChar >= lineStart && floatChar <= lineEnd + 0.99;
    const classes = LINE_TOKEN_CLASSES[lineIdx];

    return (
      <div
        key={lineIdx}
        className={`flex items-start leading-[1.6] transition-colors duration-150 ${
          isActiveLine ? 'bg-teal-500/12 -mx-2 px-2 rounded' : ''
        }`}
      >
        <span
          className={`w-6 shrink-0 select-none text-right pr-2.5 tabular-nums transition-colors duration-150 ${
            isActiveLine ? 'text-teal-300' : 'text-zinc-600'
          }`}
        >
          {lineIdx + 1}
        </span>
        <span className="whitespace-pre relative">
          {line.length === 0 ? (
            <>
              {'\u00A0'}
              {isActiveLine && (
                <span
                  aria-hidden="true"
                  className="animate-caret-blink absolute left-0 top-[2px] bottom-[2px] w-[7px] bg-teal-400 shadow-[0_0_8px_rgba(20,184,166,0.85)]"
                />
              )}
            </>
          ) : (
            Array.from(line).map((ch, colIdx) => {
              const globalIdx = lineStart + colIdx;
              const delta = floatChar - globalIdx;
              let op = ghostOp;
              if (delta >= 2.1) {
                op = 1;
              } else if (delta > 0) {
                const t = delta / 2.1;
                op = ghostOp + (1 - ghostOp) * (1 - (1 - t) * (1 - t));
              }
              const isTip = delta > 0 && delta < 1.35;
              const caretHere =
                showCaret &&
                globalIdx === activeGlobal &&
                floatChar < TOTAL_CHARS + 0.8;

              return (
                <span
                  key={colIdx}
                  className={`relative inline-block ${
                    isTip ? 'text-teal-200' : classes[colIdx]
                  }`}
                  style={{ opacity: op }}
                >
                  {ch}
                  {caretHere && (
                    <span
                      aria-hidden="true"
                      className="animate-caret-blink pointer-events-none absolute -right-[2px] top-[1px] bottom-[1px] w-[6px] bg-teal-400/90 shadow-[0_0_8px_rgba(20,184,166,0.9)]"
                    />
                  )}
                </span>
              );
            })
          )}
        </span>
      </div>
    );
  });
}

interface LiveEditingScrollShowProps {
  onLaunchWorkbench: () => void;
}

/**
 * Scroll-choreographed live editing showcase:
 * Two animated cursors glide across the workspace as the user scrolls,
 * drawing component bounding boxes with resize handles, routing an
 * orthogonal copper wire trace, live-typing Arduino C++ code, and
 * igniting the simulated LED output.
 */
export const LiveEditingScrollShow: React.FC<LiveEditingScrollShowProps> = ({
  onLaunchWorkbench,
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ['start 64px', 'end 90%'],
  });

  const smoothScroll = useSpring(scrollYProgress, {
    stiffness: 118,
    damping: 26,
    mass: 0.45,
    restDelta: 0.0004,
  });

  // Gentle auto-play intro on load so the 3 cursors, box frame, and first letters
  // are already alive right at the top of the page before the user scrolls a pixel.
  const introMV = useMotionValue(prefersReduced ? 1 : 0);
  useEffect(() => {
    if (prefersReduced) return;
    const controls = animate(introMV, 0.28, {
      duration: 1.5,
      ease: [0.16, 1, 0.3, 1],
    });
    return () => controls.stop();
  }, [introMV, prefersReduced]);

  const smooth = useTransform(
    [smoothScroll, introMV],
    ([s, i]: number[]) => Math.max(s, i)
  );

  // Smooth float character index (quantized to 0.25 steps for silky feathering)
  const [typedFloat, setTypedFloat] = useState(prefersReduced ? TOTAL_CHARS + 2.5 : 0);
  const [typedHeaderChars, setTypedHeaderChars] = useState(
    prefersReduced ? HEADER_TAG.length : 0
  );
  const [simActive, setSimActive] = useState(Boolean(prefersReduced));
  const [phaseLabel, setPhaseLabel] = useState(
    prefersReduced ? 'Simulated & HEX Ready' : 'Waiting for edit…'
  );

  const typedChars = Math.min(TOTAL_CHARS, Math.max(0, Math.round(typedFloat)));

  const codeIndexMV = useTransform(smooth, [0.22, 0.82], [0, TOTAL_CHARS + 2.5]);
  const headerIndexMV = useTransform(smooth, [0.02, 0.2], [0, HEADER_TAG.length]);

  useMotionValueEvent(codeIndexMV, 'change', (latest) => {
    if (prefersReduced) return;
    const quantized = Math.max(0, Math.min(TOTAL_CHARS + 2.5, Math.round(latest * 4) / 4));
    setTypedFloat((prev) => (prev === quantized ? prev : quantized));
  });

  useMotionValueEvent(headerIndexMV, 'change', (latest) => {
    if (prefersReduced) return;
    const next = Math.max(0, Math.min(HEADER_TAG.length, Math.round(latest)));
    setTypedHeaderChars((prev) => (prev === next ? prev : next));
  });

  useMotionValueEvent(smooth, 'change', (p) => {
    if (prefersReduced) return;
    setSimActive(p >= 0.76);
    if (p < 0.14) {
      setPhaseLabel('Waiting for edit…');
    } else if (p < 0.36) {
      setPhaseLabel('Drawing MCU box');
    } else if (p < 0.56) {
      setPhaseLabel('Placing LED + 220Ω');
    } else if (p < 0.75) {
      setPhaseLabel('Routing trace & typing C++');
    } else {
      setPhaseLabel('Simulated & HEX Ready');
    }
  });

  // Outer workspace frame outline stroke draw
  const framePathLen = useTransform(smooth, [0.02, 0.2], [0, 1]);
  const box1PathLen = useTransform(smooth, [0.14, 0.35], [0, 1]);
  const box1ContentOpacity = useTransform(smooth, [0.28, 0.37], [0, 1]);
  const box1HandlesScale = useTransform(smooth, [0.3, 0.38], [0, 1]);
  const box1ScaleX = useTransform(smooth, [0.14, 0.34], [0.08, 1]);
  const box1ScaleY = useTransform(smooth, [0.14, 0.34], [0.12, 1]);

  const box2PathLen = useTransform(smooth, [0.37, 0.55], [0, 1]);
  const box2ContentOpacity = useTransform(smooth, [0.49, 0.57], [0, 1]);
  const box2HandlesScale = useTransform(smooth, [0.5, 0.58], [0, 1]);
  const box2ScaleX = useTransform(smooth, [0.37, 0.54], [0.08, 1]);
  const box2ScaleY = useTransform(smooth, [0.37, 0.54], [0.12, 1]);

  const wirePathLen = useTransform(smooth, [0.55, 0.72], [0, 1]);
  const wirePadScale = useTransform(smooth, [0.55, 0.62], [0, 1]);
  const statusBoxPathLen = useTransform(smooth, [0.74, 0.9], [0, 1]);
  const statusOpacity = useTransform(smooth, [0.76, 0.88], [0, 1]);

  // Cursor A (Amber — Schematic drafter) path across the left SVG canvas
  const cursorAX = useTransform(
    smooth,
    [0.08, 0.14, 0.34, 0.38, 0.54, 0.57, 0.72, 0.82, 0.92],
    ['6%', '10%', '49%', '63%', '89%', '49%', '63%', '82%', '86%']
  );
  const cursorAY = useTransform(
    smooth,
    [0.08, 0.14, 0.34, 0.38, 0.54, 0.57, 0.72, 0.82, 0.92],
    ['14%', '28%', '70%', '30%', '64%', '48%', '46%', '84%', '82%']
  );
  const cursorAOpacity = useTransform(smooth, [0.04, 0.1, 0.95, 1], [0, 1, 1, 0.85]);

  // Cursor B (Teal — Firmware typer) tracks down the code pane as lines type out
  const typedLineCount = useMemo(
    () => FULL_SKETCH.slice(0, typedChars).split('\n').length,
    [typedChars]
  );
  const cursorBX = useTransform(
    smooth,
    [0.2, 0.3, 0.45, 0.62, 0.78, 0.92],
    ['72%', '56%', '68%', '74%', '52%', '84%']
  );
  const cursorBY = useTransform(
    smooth,
    [0.2, 0.8, 0.92],
    ['16%', `${Math.min(82, 16 + (typedLineCount / SKETCH_LINES.length) * 60)}%`, '86%']
  );
  const cursorBOpacity = useTransform(smooth, [0.18, 0.25, 0.95, 1], [0, 1, 1, 0.85]);

  // Cursor C (Emerald — ERC Verify) inspects the MCU, trace junction, and sweeps the HEX status bar
  const cursorCX = useTransform(
    smooth,
    [0.18, 0.36, 0.56, 0.72, 0.84, 0.95],
    ['28%', '46%', '56%', '18%', '64%', '74%']
  );
  const cursorCY = useTransform(
    smooth,
    [0.18, 0.36, 0.56, 0.72, 0.84, 0.95],
    ['16%', '36%', '54%', '76%', '80%', '78%']
  );
  const cursorCOpacity = useTransform(smooth, [0.16, 0.24, 0.96, 1], [0, 1, 1, 0.9]);

  const progressBarScaleX = useTransform(smooth, [0, 1], [0, 1]);

  const displayedHeader = prefersReduced
    ? HEADER_TAG
    : HEADER_TAG.slice(0, typedHeaderChars);

  return (
    <section
      ref={trackRef}
      aria-label="Sukartronics Live Editing Circuit and Firmware Showcase"
      className="relative pt-4 sm:pt-6 pb-8 lg:pb-0 lg:h-[195vh]"
    >
      <div className="lg:sticky lg:top-16 space-y-4">
        {/* Top Hero Editorial Row with Live-Typed Eyebrow, Primary H1 & CTA */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-mono font-medium text-amber-700 dark:text-amber-400 min-h-[1.2rem]">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" aria-hidden="true" />
              <span>{displayedHeader}</span>
              {!prefersReduced && typedHeaderChars < HEADER_TAG.length && (
                <span
                  aria-hidden="true"
                  className="animate-caret-blink inline-block w-[6px] h-[13px] bg-amber-500"
                />
              )}
            </p>
            <h1
              className="font-display font-bold tracking-tight text-zinc-950 dark:text-zinc-50 leading-[1.08] text-balance"
              style={{ fontSize: 'clamp(1.65rem, 3.2vw, 2.75rem)' }}
            >
              Design, wire, and compile embedded hardware in one workspace.
            </h1>
            <ScrollTypewriterLines
              as="p"
              text="Scroll down to watch three cursors draft, wire, and type Arduino C++ live."
              accent="amber"
              offsetStart="start 100%"
              offsetEnd="start 40%"
              ghostOpacity={0.28}
              className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400"
            />
          </div>

          <motion.button
            type="button"
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.98 }}
            onClick={onLaunchWorkbench}
            className="motion-btn-sheen inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 shadow-md shadow-amber-500/15 transition-colors whitespace-nowrap shrink-0 self-start md:self-end cursor-pointer"
          >
            <span>Launch Circuit Workbench</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </motion.button>
        </div>

        {/* Main Interactive-Looking Live Editing Stage */}
        <div className="relative rounded-2xl bg-[#0B0E14] border border-zinc-300/80 dark:border-[#242D3E] shadow-2xl overflow-hidden">
          {/* Self-drawing SVG outer frame border */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1000 500"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 w-full h-full z-20"
          >
            <motion.rect
              x="1"
              y="1"
              width="998"
              height="498"
              rx="15"
              fill="none"
              stroke="url(#sk-live-frame)"
              strokeWidth="2"
              style={prefersReduced ? undefined : { pathLength: framePathLen }}
            />
            <defs>
              <linearGradient id="sk-live-frame" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.9" />
                <stop offset="50%" stopColor="#14B8A6" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.9" />
              </linearGradient>
            </defs>
          </svg>

          {/* Subtle scroll-scrub progress hairline along the very top of the editor */}
          <div className="h-[2.5px] w-full bg-zinc-900 overflow-hidden">
            <motion.div
              style={{ scaleX: prefersReduced ? 1 : progressBarScaleX, transformOrigin: '0% 50%' }}
              className="h-full w-full bg-gradient-to-r from-amber-500 via-amber-400 to-teal-400"
            />
          </div>

          {/* Editor Window Chrome Bar */}
          <div className="px-4 py-2.5 bg-[#0F141E] border-b border-[#1E2636] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
                <span className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
                <span className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
                <span className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
              </div>
              <span className="ml-2 text-xs font-mono text-zinc-300 truncate">
                pulse_demo.ino — Sukartronics Studio
              </span>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span className="hidden sm:inline font-mono text-[11px] text-zinc-400">
                {phaseLabel}
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono font-semibold border transition-colors ${
                  simActive
                    ? 'bg-teal-500/20 border-teal-400/60 text-teal-300'
                    : 'bg-zinc-800/80 border-zinc-700 text-zinc-400'
                }`}
              >
                {simActive ? (
                  <CheckCircle2 className="w-3 h-3" />
                ) : (
                  <Play className="w-2.5 h-2.5" />
                )}
                <span>{simActive ? 'Running' : 'Draft'}</span>
              </span>
            </div>
          </div>

          {/* Split Canvas + Code Pane */}
          <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[370px] sm:min-h-[410px]">
            {/* Left 7 cols: Live Schematic Box-Drawing & Routing Canvas */}
            <div className="relative lg:col-span-7 p-4 sm:p-5 border-b lg:border-b-0 lg:border-r border-[#1E2636] overflow-hidden min-h-[260px] sm:min-h-[310px]">
              {/* Blueprint dot grid background */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-40"
                style={{
                  backgroundImage:
                    'radial-gradient(circle, rgba(148,163,184,0.32) 1px, transparent 1px)',
                  backgroundSize: '20px 20px',
                }}
              />

              {/* Subtle axis coordinate rulers */}
              <div
                aria-hidden="true"
                className="pointer-events-none relative z-10 flex items-center justify-between text-[10px] font-mono text-zinc-500 mb-1"
              >
                <span>X: 000</span>
                <span>GRID: 20px · SNAP ON</span>
                <span>Y: 280</span>
              </div>

              {/* Scroll-Driven Schematic Drawing SVG */}
              <svg
                viewBox="0 0 560 300"
                className="relative z-10 w-full h-full max-h-[330px]"
                aria-label="Animated schematic diagram being drawn and wired"
              >
                {/* Crosshair alignment guides */}
                <line
                  x1="0"
                  y1="145"
                  x2="560"
                  y2="145"
                  stroke="#334155"
                  strokeWidth="0.7"
                  strokeDasharray="4 6"
                  opacity="0.45"
                />
                <line
                  x1="280"
                  y1="0"
                  x2="280"
                  y2="300"
                  stroke="#334155"
                  strokeWidth="0.7"
                  strokeDasharray="4 6"
                  opacity="0.45"
                />

                {/* BOX 1: ATMEGA328P MCU drawn live by Cursor A */}
                <motion.g
                  style={{
                    originX: '54px',
                    originY: '82px',
                    scaleX: prefersReduced ? 1 : box1ScaleX,
                    scaleY: prefersReduced ? 1 : box1ScaleY,
                  }}
                >
                  <rect
                    x="54"
                    y="82"
                    width="216"
                    height="128"
                    rx="8"
                    fill="rgba(245,158,11,0.06)"
                  />
                </motion.g>

                <motion.rect
                  x="54"
                  y="82"
                  width="216"
                  height="128"
                  rx="8"
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth="1.8"
                  strokeDasharray="6 4"
                  style={prefersReduced ? undefined : { pathLength: box1PathLen }}
                />

                {/* Box 1 internal DIP pins & label fade in once box draws */}
                <motion.g style={{ opacity: prefersReduced ? 1 : box1ContentOpacity }}>
                  <rect
                    x="74"
                    y="102"
                    width="176"
                    height="88"
                    rx="5"
                    fill="#141923"
                    stroke="#334155"
                    strokeWidth="1.2"
                  />
                  {/* DIP Notch */}
                  <path
                    d="M 74 138 A 8 8 0 0 1 74 154"
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth="1.2"
                  />
                  <text
                    x="162"
                    y="142"
                    textAnchor="middle"
                    fill="#F8FAFC"
                    fontSize="13"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="700"
                  >
                    ATmega328P
                  </text>
                  <text
                    x="162"
                    y="160"
                    textAnchor="middle"
                    fill="#94A3B8"
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    16 MHz · 5V AVR
                  </text>
                  <text
                    x="244"
                    y="142"
                    textAnchor="end"
                    fill="#FBBF24"
                    fontSize="9"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    D13
                  </text>
                  {/* Top & Bottom chip legs */}
                  {[92, 118, 144, 170, 196, 222].map((lx) => (
                    <React.Fragment key={lx}>
                      <rect x={lx} y="92" width="7" height="10" rx="1" fill="#94A3B8" />
                      <rect x={lx} y="190" width="7" height="10" rx="1" fill="#94A3B8" />
                    </React.Fragment>
                  ))}
                  {/* Dimension readout */}
                  <text
                    x="54"
                    y="74"
                    fill="#F59E0B"
                    fontSize="9.5"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    U1 · 216×128
                  </text>
                </motion.g>

                {/* Box 1 corner resize handles */}
                {[
                  [50, 78],
                  [266, 78],
                  [50, 206],
                  [266, 206],
                ].map(([hx, hy]) => (
                  <motion.rect
                    key={`${hx}-${hy}`}
                    x={hx}
                    y={hy}
                    width="8"
                    height="8"
                    rx="1.5"
                    fill="#0B0E14"
                    stroke="#F59E0B"
                    strokeWidth="1.6"
                    style={{
                      transformOrigin: `${hx + 4}px ${hy + 4}px`,
                      scale: prefersReduced ? 1 : box1HandlesScale,
                    }}
                  />
                ))}

                {/* BOX 2: LED + 220Ω resistor drawn live by Cursor A */}
                <motion.g
                  style={{
                    originX: '356px',
                    originY: '92px',
                    scaleX: prefersReduced ? 1 : box2ScaleX,
                    scaleY: prefersReduced ? 1 : box2ScaleY,
                  }}
                >
                  <rect
                    x="356"
                    y="92"
                    width="148"
                    height="108"
                    rx="8"
                    fill="rgba(20,184,166,0.06)"
                  />
                </motion.g>

                <motion.rect
                  x="356"
                  y="92"
                  width="148"
                  height="108"
                  rx="8"
                  fill="none"
                  stroke="#14B8A6"
                  strokeWidth="1.8"
                  strokeDasharray="6 4"
                  style={prefersReduced ? undefined : { pathLength: box2PathLen }}
                />

                <motion.g style={{ opacity: prefersReduced ? 1 : box2ContentOpacity }}>
                  <text
                    x="356"
                    y="84"
                    fill="#2DD4BF"
                    fontSize="9.5"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    D1 + R1 · 148×108
                  </text>
                  {/* Resistor body */}
                  <line x1="364" y1="146" x2="386" y2="146" stroke="#94A3B8" strokeWidth="2" />
                  <rect
                    x="386"
                    y="137"
                    width="34"
                    height="18"
                    rx="4"
                    fill="#C9A26B"
                    stroke="#7C5C2E"
                    strokeWidth="1"
                  />
                  <rect x="394" y="137" width="4" height="18" fill="#DC2626" />
                  <rect x="402" y="137" width="4" height="18" fill="#DC2626" />
                  <rect x="410" y="137" width="4" height="18" fill="#92400E" />
                  <line x1="420" y1="146" x2="438" y2="146" stroke="#94A3B8" strokeWidth="2" />
                  {/* LED halo when simulated */}
                  <circle
                    cx="460"
                    cy="146"
                    r={simActive ? 28 : 16}
                    fill="#F59E0B"
                    opacity={simActive ? 0.28 : 0}
                    className="transition-all duration-300"
                  />
                  <circle
                    cx="460"
                    cy="146"
                    r="16"
                    fill={simActive ? '#F59E0B' : '#1E293B'}
                    stroke={simActive ? '#FDE68A' : '#475569'}
                    strokeWidth="1.8"
                    className="transition-colors duration-300"
                  />
                  <text
                    x="430"
                    y="182"
                    textAnchor="middle"
                    fill="#94A3B8"
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    220Ω → LED
                  </text>
                </motion.g>

                {/* Box 2 corner resize handles */}
                {[
                  [352, 88],
                  [500, 88],
                  [352, 196],
                  [500, 196],
                ].map(([hx, hy]) => (
                  <motion.rect
                    key={`${hx}-${hy}`}
                    x={hx}
                    y={hy}
                    width="8"
                    height="8"
                    rx="1.5"
                    fill="#0B0E14"
                    stroke="#14B8A6"
                    strokeWidth="1.6"
                    style={{
                      transformOrigin: `${hx + 4}px ${hy + 4}px`,
                      scale: prefersReduced ? 1 : box2HandlesScale,
                    }}
                  />
                ))}

                {/* Orthogonal copper trace drawn from D13 → Resistor/LED */}
                <motion.path
                  d="M 270 146 H 314 V 146 H 356"
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={prefersReduced ? undefined : { pathLength: wirePathLen }}
                />
                {simActive && (
                  <path
                    d="M 270 146 H 356"
                    fill="none"
                    stroke="#FEF3C7"
                    strokeWidth="2"
                    strokeDasharray="8 12"
                    className="animate-wire-flow"
                  />
                )}
                {/* Trace pads */}
                <motion.circle
                  cx="270"
                  cy="146"
                  r="4.5"
                  fill="#F59E0B"
                  style={{
                    transformOrigin: '270px 146px',
                    scale: prefersReduced ? 1 : wirePadScale,
                  }}
                />
                <motion.circle
                  cx="356"
                  cy="146"
                  r="4.5"
                  fill="#14B8A6"
                  style={{
                    transformOrigin: '356px 146px',
                    scale: prefersReduced ? 1 : wirePadScale,
                  }}
                />

                {/* Bottom drawn verification status badge inside canvas */}
                <motion.rect
                  x="54"
                  y="236"
                  width="450"
                  height="38"
                  rx="7"
                  fill="none"
                  stroke="#14B8A6"
                  strokeWidth="1.4"
                  style={prefersReduced ? undefined : { pathLength: statusBoxPathLen }}
                />
                <motion.g style={{ opacity: prefersReduced ? 1 : statusOpacity }}>
                  <rect x="54" y="236" width="450" height="38" rx="7" fill="rgba(20,184,166,0.09)" />
                  <circle cx="76" cy="255" r="4.5" fill="#14B8A6" />
                  <text
                    x="90"
                    y="259"
                    fill="#CCFBF1"
                    fontSize="11"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="600"
                  >
                    ERC CLEAN · 0 SHORTS · INTEL .HEX READY
                  </text>
                  <text
                    x="488"
                    y="259"
                    textAnchor="end"
                    fill="#5EEAD4"
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    924 B flash
                  </text>
                </motion.g>
              </svg>

              {/* Floating Scroll-Driven Schematic Cursor A */}
              <motion.div
                style={{
                  left: prefersReduced ? '84%' : cursorAX,
                  top: prefersReduced ? '82%' : cursorAY,
                  opacity: prefersReduced ? 0.9 : cursorAOpacity,
                }}
                className="pointer-events-none absolute z-30 -translate-x-[2px] -translate-y-[2px]"
              >
                <EditorCursor label="Schematic" color="amber" />
              </motion.div>

              {/* Floating Scroll-Driven ERC Verify Cursor C */}
              <motion.div
                style={{
                  left: prefersReduced ? '68%' : cursorCX,
                  top: prefersReduced ? '78%' : cursorCY,
                  opacity: prefersReduced ? 0.9 : cursorCOpacity,
                }}
                className="pointer-events-none absolute z-30 -translate-x-[2px] -translate-y-[2px]"
              >
                <EditorCursor label="ERC Verify" color="emerald" />
              </motion.div>
            </div>

            {/* Right 5 cols: Live-Typed Arduino C++ Editor */}
            <div className="relative lg:col-span-5 bg-[#090C12] p-4 sm:p-5 flex flex-col justify-between gap-4 overflow-hidden">
              <div className="space-y-3">
                <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400 border-b border-[#1E2636] pb-2">
                  <span className="text-teal-300">main.cpp</span>
                  <span className="tabular-nums">
                    {typedChars}/{TOTAL_CHARS} chars
                  </span>
                </div>

                <div className="font-mono text-[11.5px] sm:text-xs min-h-[260px] overflow-x-auto">
                  {renderCodeSlice(
                    prefersReduced ? TOTAL_CHARS + 2.5 : typedFloat,
                    !prefersReduced && typedFloat > 0.2
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-[#1E2636] flex items-center justify-between text-[11px] font-mono text-zinc-400">
                <span>AVR C++17</span>
                <span className={simActive ? 'text-teal-300' : 'text-zinc-500'}>
                  {simActive ? 'Compiled · Verified' : 'Typing sketch…'}
                </span>
              </div>

              {/* Floating Scroll-Driven Firmware Cursor B */}
              <motion.div
                style={{
                  left: prefersReduced ? '80%' : cursorBX,
                  top: prefersReduced ? '82%' : cursorBY,
                  opacity: prefersReduced ? 0.9 : cursorBOpacity,
                }}
                className="pointer-events-none absolute z-30 -translate-x-[2px] -translate-y-[2px]"
              >
                <EditorCursor label="Firmware" color="teal" />
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
