import React, { useEffect, useRef, useState } from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';

export const MOTION_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const MOTION_SPRING = {
  type: 'spring' as const,
  stiffness: 360,
  damping: 30,
  mass: 0.78,
};

/**
 * Hairline scroll-linked progress indicator pinned along the bottom edge of the header.
 */
export const MotionScrollProgress: React.FC = () => {
  const { scrollYProgress } = useScroll();
  const smooth = useSpring(scrollYProgress, {
    stiffness: 200,
    damping: 26,
    restDelta: 0.001,
  });
  const sparkLeft = useTransform(smooth, [0, 1], ['0%', '100%']);

  return (
    <div aria-hidden="true" className="relative h-[3px] w-full bg-[var(--sk-border)]/40">
      <motion.div
        style={{ scaleX: smooth, transformOrigin: '0% 50%' }}
        className="h-full w-full bg-gradient-to-r from-[#0E8AA8] via-[#E9AA4B] to-[#14C99A]"
      />
      <motion.span
        style={{ left: sparkLeft }}
        className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-[#14C99A] ring-2 ring-[#E9AA4B] shadow-[0_0_10px_rgba(20,201,154,0.8)]"
      />
    </div>
  );
};

/**
 * Smooth animated numeric counter for hero specification metrics.
 */
export const KineticCountUp: React.FC<{ value: number; suffix?: string }> = ({
  value,
  suffix = '',
}) => {
  const motionVal = useMotionValue(0);
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const controls = animate(motionVal, value, {
      duration: 1.1,
      ease: MOTION_EASE,
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });
    return () => controls.stop();
  }, [motionVal, value]);

  return (
    <>
      {display.toLocaleString()}
      {suffix}
    </>
  );
};

/**
 * Subtle ambient lighting & restrained copper trace backdrop for the hero band.
 */
export const SignalTraceBackdrop: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 -top-24 bottom-0 -z-10 overflow-hidden"
    >
      <div className="sk-hero-ambient absolute inset-0" />
      <svg
        viewBox="0 0 1200 560"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full opacity-40 dark:opacity-55"
      >
        <defs>
          <linearGradient id="sk-trace-gold" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#E9AA4B" stopOpacity="0" />
            <stop offset="50%" stopColor="#E9AA4B" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#E9AA4B" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="sk-trace-mint" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#14C99A" stopOpacity="0" />
            <stop offset="50%" stopColor="#14C99A" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#14C99A" stopOpacity="0" />
          </linearGradient>
        </defs>

        <path
          d="M 0 112 H 210 L 268 170 H 540 L 604 106 H 1200"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.9"
          className="text-black/[0.06] dark:text-white/[0.06]"
        />
        <path
          d="M 40 420 H 300 L 364 356 H 760 L 824 420 H 1200"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.9"
          className="text-black/[0.06] dark:text-white/[0.06]"
        />

        <path
          d="M 0 112 H 210 L 268 170 H 540 L 604 106 H 1200"
          fill="none"
          stroke="url(#sk-trace-gold)"
          strokeWidth="1.6"
          strokeLinecap="round"
          className="animate-trace-travel"
        />
        <path
          d="M 40 420 H 300 L 364 356 H 760 L 824 420 H 1200"
          fill="none"
          stroke="url(#sk-trace-mint)"
          strokeWidth="1.6"
          strokeLinecap="round"
          className="animate-trace-travel-alt"
          style={{ animationDelay: '-2s' }}
        />

        {[
          { cx: 268, cy: 170, color: '#E9AA4B' },
          { cx: 604, cy: 106, color: '#E9AA4B' },
          { cx: 364, cy: 356, color: '#14C99A' },
          { cx: 824, cy: 420, color: '#14C99A' },
        ].map((via) => (
          <circle
            key={`${via.cx}-${via.cy}`}
            cx={via.cx}
            cy={via.cy}
            r="2.2"
            fill={via.color}
            opacity="0.7"
          />
        ))}
      </svg>
    </div>
  );
};

/**
 * Seamless horizontal hardware capabilities marquee strip.
 */
const MARQUEE_ITEMS = [
  'Arduino Uno & Nano',
  'ESP32 DevKit V1',
  'STM32 BluePill',
  'Raspberry Pi Pico',
  'NE555 Timer IC',
  '74HC595 Shift Register',
  'IRLB8721 MOSFET',
  'SSD1306 OLED',
  '170 / 400 / 830 Breadboards',
  'Live Bench ERC',
  'A* Orthogonal Routing',
  'Intel HEX-86 Compiler',
  'AVRDUDE & Web Serial',
  'CSV BOM Export',
];

export const KineticMarqueeStrip: React.FC = () => {
  const repeated = [...MARQUEE_ITEMS, ...MARQUEE_ITEMS];
  return (
    <div
      aria-label="Supported hardware and engineering features"
      className="marquee-wrapper relative my-2 w-full overflow-hidden border-y border-[var(--sk-border)] bg-[var(--sk-surface-muted)]/60 py-3 [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]"
    >
      <div className="animate-marquee flex w-max items-center gap-7 text-[11px] font-mono tracking-wide uppercase text-[var(--sk-ink-muted)]">
        {repeated.map((item, idx) => (
          <span key={`${item}-${idx}`} className="inline-flex items-center gap-7 whitespace-nowrap shrink-0">
            <span className="hover:text-[var(--sk-accent)] transition-colors">{item}</span>
            <span aria-hidden="true" className="w-1 h-1 rounded-full bg-[#E9AA4B]/60" />
          </span>
        ))}
      </div>
    </div>
  );
};

/**
 * Animated 2-channel SVG oscilloscope preview (PWM square wave + analog sine wave).
 */
export const LiveOscilloscopeGraphic: React.FC = () => {
  const pwmWave =
    'M0,40 H28 V14 H56 V40 H84 V14 H112 V40 H140 V14 H168 V40 H196 V14 H224 V40 H252 V14 H280 V40 H308 V14 H336 V40 H364 V14 H392 V40 H420 V14 H448 V40 H476 V14 H504 V40 H532 V14 H560 V40';
  const sineWave =
    'M0,50 Q14,24 28,50 T56,50 T84,50 T112,50 T140,50 T168,50 T196,50 T224,50 T252,50 T280,50 T308,50 T336,50 T364,50 T392,50 T420,50 T448,50 T476,50 T504,50 T532,50 T560,50';

  return (
    <div
      aria-hidden="true"
      className="relative w-full h-[92px] rounded-xl border border-white/[0.08] bg-[#07090E] overflow-hidden shadow-inner"
    >
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(148,163,184,0.32) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.32) 1px, transparent 1px)',
          backgroundSize: '30px 23px',
        }}
      />
      <div className="absolute top-2 left-3 z-10 flex items-center gap-3 text-[9.5px] font-mono text-zinc-400">
        <span className="inline-flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-[#E9AA4B]" />
          CH1 PWM 1.0kHz
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-[#14C99A]" />
          CH2 ADC 3.3V
        </span>
      </div>

      <svg
        viewBox="0 0 560 76"
        preserveAspectRatio="none"
        className="animate-scope-scroll absolute inset-y-0 left-0 w-[200%] h-full pt-3"
      >
        <path
          d={pwmWave}
          fill="none"
          stroke="#E9AA4B"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <svg
        viewBox="0 0 560 76"
        preserveAspectRatio="none"
        className="animate-scope-scroll-slow absolute inset-y-0 left-0 w-[200%] h-full pt-3 opacity-85"
      >
        <path
          d={sineWave}
          fill="none"
          stroke="#14C99A"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>

      <motion.div
        initial={{ x: '-10%' }}
        animate={{ x: '110%' }}
        transition={{ duration: 4.8, repeat: Infinity, ease: 'linear' }}
        className="pointer-events-none absolute inset-y-0 w-14 bg-gradient-to-r from-transparent via-[#E9AA4B]/12 to-transparent"
      />
    </div>
  );
};

/**
 * Animated orthogonal A* routing preview around a DIP IC footprint.
 */
export const LiveRoutingGraphic: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="relative w-full h-[92px] rounded-xl border border-white/[0.08] bg-[#07090E] overflow-hidden shadow-inner"
    >
      <svg viewBox="0 0 360 92" className="w-full h-full">
        <defs>
          <pattern id="sk-mini-grid" width="18" height="18" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="0.75" fill="rgba(148,163,184,0.22)" />
          </pattern>
        </defs>
        <rect width="360" height="92" fill="url(#sk-mini-grid)" />

        <rect
          x="136"
          y="27"
          width="88"
          height="38"
          rx="5"
          fill="#111622"
          stroke="#2A3447"
          strokeWidth="1.2"
        />
        <text
          x="180"
          y="50"
          textAnchor="middle"
          fill="#8E9AB0"
          fontSize="9"
          fontFamily="JetBrains Mono, monospace"
        >
          NE555P
        </text>
        {[148, 166, 184, 202].map((px) => (
          <React.Fragment key={px}>
            <rect x={px} y="20" width="5" height="7" rx="1" fill="#A0AEC0" />
            <rect x={px} y="65" width="5" height="7" rx="1" fill="#A0AEC0" />
          </React.Fragment>
        ))}

        <path
          d="M 16 44 H 108 V 12 H 256 V 40 H 344"
          fill="none"
          stroke="#243044"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M 16 62 H 94 V 80 H 270 V 58 H 344"
          fill="none"
          stroke="#243044"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        <path
          d="M 16 44 H 108 V 12 H 256 V 40 H 344"
          fill="none"
          stroke="#E9AA4B"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="animate-trace-travel"
        />
        <path
          d="M 16 62 H 94 V 80 H 270 V 58 H 344"
          fill="none"
          stroke="#14C99A"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="animate-trace-travel-alt"
          style={{ animationDelay: '-1.8s' }}
        />

        <circle cx="16" cy="44" r="3.6" fill="#E9AA4B" />
        <circle cx="344" cy="40" r="3.6" fill="#E9AA4B" />
        <circle cx="16" cy="62" r="3.6" fill="#14C99A" />
        <circle cx="344" cy="58" r="3.6" fill="#14C99A" />
      </svg>
    </div>
  );
};

interface RevealStageProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}

/**
 * Scroll-choreographed reveal stage using compositor-only transform + opacity.
 */
export const RevealStage: React.FC<RevealStageProps> = ({
  children,
  className = '',
  delay = 0,
  y = 26,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y, scale: 0.96 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ type: 'spring', stiffness: 250, damping: 20, delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

interface HeroParallaxFrameProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Machined obsidian hardware frame with subtle depth bezel and calm scroll parallax.
 */
export const HeroParallaxFrame: React.FC<HeroParallaxFrameProps> = ({
  children,
  className = '',
}) => {
  const frameRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: frameRef,
    offset: ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], [-16, 20]);
  const scale = useTransform(scrollYProgress, [0, 0.5, 1], [1.06, 1.01, 1.07]);

  return (
    <motion.div
      ref={frameRef}
      initial={{ opacity: 0, y: 26, scale: 0.94, rotate: -1.2 }}
      animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
      transition={{ type: 'spring', stiffness: 220, damping: 20, delay: 0.1 }}
      className={`group sk-bezel relative rounded-[22px] p-[1.5px] overflow-hidden ${className}`}
    >
      <div className="relative z-10 w-full h-full min-h-[280px] rounded-[20.5px] overflow-hidden bg-[#090C11]">
        <motion.div style={{ y, scale }} className="w-full h-full will-change-transform">
          {children}
        </motion.div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06080C]/70 via-transparent to-[#06080C]/15"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3.5 left-4 right-4 flex items-center justify-between gap-3 text-[11px] font-mono text-zinc-200/90"
        >
          <span className="px-2.5 py-1 rounded-md bg-black/55 backdrop-blur-md border border-white/10">
            ATmega328P · ENIG 2-Layer · Live ERC
          </span>
          <span className="hidden sm:inline px-2 py-1 rounded-md bg-black/55 backdrop-blur-md border border-white/10 text-[#14C99A]">
            60 Hz Sim
          </span>
        </div>
      </div>
    </motion.div>
  );
};

interface KineticCardProps {
  children: React.ReactNode;
  className?: string;
  as?: 'div' | 'article';
  delay?: number;
}

/**
 * Bouncy cartoon-kinetic elevated card with spring entrance, tilt lift, and pointer sheen.
 */
export const KineticCard: React.FC<KineticCardProps> = ({
  children,
  className = '',
  as = 'div',
  delay = 0,
}) => {
  const [spot, setSpot] = useState<{ x: number; y: number; active: boolean }>({
    x: 50,
    y: 50,
    active: false,
  });

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setSpot({ x: px * 100, y: py * 100, active: true });
  };

  const handleMouseLeave = () => {
    setSpot((s) => ({ ...s, active: false }));
  };

  const Component = as === 'article' ? motion.article : motion.div;

  return (
    <Component
      initial={{ opacity: 0, y: 28, scale: 0.94 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ type: 'spring', stiffness: 260, damping: 19, delay }}
      whileHover={{ y: -6, scale: 1.012, transition: { type: 'spring', stiffness: 380, damping: 18 } }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`sk-card-interactive relative overflow-hidden ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-300"
        style={{
          opacity: spot.active ? 1 : 0,
          background: `radial-gradient(420px circle at ${spot.x}% ${spot.y}%, rgba(233, 170, 75, 0.11), rgba(20, 201, 154, 0.045) 45%, transparent 72%)`,
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px z-20 transition-opacity duration-300"
        style={{
          opacity: spot.active ? 1 : 0.45,
          background: spot.active
            ? `radial-gradient(220px circle at ${spot.x}% 0%, rgba(233, 170, 75, 0.78), transparent 80%)`
            : 'linear-gradient(90deg, transparent, rgba(255,255,255,0.08), transparent)',
        }}
      />
      {children}
    </Component>
  );
};

interface KineticWaveformDividerProps {
  variant?: 'square' | 'pulse';
  className?: string;
}

/**
 * Animated waveform divider with a playful zipping electron bead.
 */
export const KineticWaveformDivider: React.FC<KineticWaveformDividerProps> = ({
  variant = 'pulse',
  className = '',
}) => {
  const wavePath =
    variant === 'square'
      ? 'M 0 16 H 520 V 8 H 548 V 24 H 576 V 8 H 604 V 16 H 1200'
      : 'M 0 16 H 540 L 558 16 L 569 6 L 582 26 L 594 11 L 604 16 H 1200';
  const color = variant === 'square' ? '#14C99A' : '#E9AA4B';

  return (
    <div
      aria-hidden="true"
      className={`relative w-full h-11 flex items-center overflow-hidden select-none ${className}`}
    >
      <div className="w-full h-px bg-[var(--sk-border)]" />
      <svg
        viewBox="0 0 1200 32"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full pointer-events-none"
      >
        <path
          d={wavePath}
          fill="none"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="animate-wave-scan opacity-65 dark:opacity-80"
        />
      </svg>
      <motion.span
        initial={{ x: '-2%' }}
        animate={{ x: '102%' }}
        transition={{
          duration: variant === 'square' ? 4.2 : 3.4,
          repeat: Infinity,
          ease: 'linear',
        }}
        className="pointer-events-none absolute top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full shadow-lg"
        style={{
          left: 0,
          backgroundColor: color,
          boxShadow: `0 0 12px ${color}`,
        }}
      />
    </div>
  );
};

interface DraftingBoxRevealProps {
  children: React.ReactNode;
  className?: string;
  accent?: 'amber' | 'teal';
  tag?: string;
}

/**
 * Clean editorial section header block with restrained hairline accent (no dashed box clutter).
 */
export const DraftingBoxReveal: React.FC<DraftingBoxRevealProps> = ({
  children,
  className = '',
  accent = 'amber',
}) => {
  const barColor = accent === 'teal' ? 'bg-[#14C99A]' : 'bg-[#E9AA4B]';

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.5, ease: MOTION_EASE }}
      className={`relative pl-5 ${className}`}
    >
      <span
        aria-hidden="true"
        className={`absolute left-0 top-1 bottom-1 w-[2px] rounded-full opacity-75 ${barColor}`}
      />
      {children}
    </motion.div>
  );
};

interface LiveTypedTextProps {
  text: string;
  className?: string;
  caretClassName?: string;
}

/**
 * Crisp eyebrow label — always immediately legible with clean tracking.
 */
export const LiveTypedText: React.FC<LiveTypedTextProps> = ({
  text,
  className = '',
}) => {
  return (
    <span className={`inline-flex items-center tracking-[0.12em] uppercase ${className}`}>
      {text}
    </span>
  );
};

interface ScrollTypewriterLinesProps {
  text: string;
  as?: 'h2' | 'h3' | 'p' | 'div' | 'span';
  className?: string;
  accent?: 'amber' | 'teal' | 'emerald';
  offsetStart?: string;
  offsetEnd?: string;
  ghostOpacity?: number;
}

/**
 * Clean, immediately legible text renderer — eliminates dim ghosted character spans
 * so every heading, description, and reference cell stays crisp and fast.
 */
export const ScrollTypewriterLines: React.FC<ScrollTypewriterLinesProps> = ({
  text,
  as = 'p',
  className = '',
}) => {
  const Tag = as;
  return <Tag className={className}>{text}</Tag>;
};

/**
 * Reusable CAD/IDE pointer cursor with floating tool tag.
 */
export const EditorCursor: React.FC<{
  label: string;
  color: 'amber' | 'teal' | 'emerald';
  className?: string;
}> = ({ label, color, className = '' }) => {
  const fill =
    color === 'amber' ? '#E9AA4B' : color === 'emerald' ? '#14C99A' : '#2DD4BF';
  const badgeBg =
    color === 'amber'
      ? 'bg-[#E9AA4B] text-[#0B0D12] shadow-black/30'
      : color === 'emerald'
      ? 'bg-[#14C99A] text-[#04130F] shadow-black/30'
      : 'bg-[#2DD4BF] text-[#04130F] shadow-black/30';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none flex items-start ${className}`}
    >
      <svg
        width="17"
        height="19"
        viewBox="0 0 18 20"
        fill="none"
        className="shrink-0 drop-shadow-[0_2px_6px_rgba(0,0,0,0.5)]"
      >
        <path
          d="M2.2 1.8L15.6 10.2L9.4 11.4L6.3 17.8L2.2 1.8Z"
          fill={fill}
          stroke="#06080C"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className={`mt-3 -ml-1 px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold leading-none shadow-lg whitespace-nowrap ${badgeBg}`}
      >
        {label}
      </span>
    </div>
  );
};
