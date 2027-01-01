import React, { useEffect, useRef, useState } from 'react';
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

export const MOTION_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const MOTION_SPRING = {
  type: 'spring' as const,
  stiffness: 360,
  damping: 30,
  mass: 0.78,
};

/**
 * Thin scroll-linked signal progress bar pinned along the bottom edge of the top bar.
 */
export const MotionScrollProgress: React.FC = () => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX, transformOrigin: '0% 50%' }}
      className="h-[2.5px] w-full bg-gradient-to-r from-amber-500 via-amber-400 to-teal-400"
    />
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
      duration: 1.15,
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
 * Rich multi-layer copper-trace motion graphics backdrop for the hero band:
 * drifting blueprint matrix, orbital geometry ring, travelling signal pulses, and pulsing vias.
 */
export const SignalTraceBackdrop: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 -top-8 bottom-0 -z-10 overflow-hidden"
    >
      {/* Slowly drifting blueprint matrix */}
      <div className="motion-blueprint-grid animate-grid-drift absolute -inset-10 opacity-85 [mask-image:radial-gradient(ellipse_at_60%_40%,black_24%,transparent_80%)]" />

      {/* Warm & cool ambient light sweeps (subtle, non-neon) */}
      <motion.div
        animate={{
          x: [0, 32, -18, 0],
          y: [0, -18, 12, 0],
          opacity: [0.22, 0.34, 0.22],
        }}
        transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -top-24 right-[10%] w-[420px] h-[420px] rounded-full bg-amber-500/15 dark:bg-amber-500/12 blur-[96px]"
      />
      <motion.div
        animate={{
          x: [0, -28, 20, 0],
          y: [0, 16, -14, 0],
          opacity: [0.16, 0.28, 0.16],
        }}
        transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
        className="absolute bottom-[-80px] left-[4%] w-[360px] h-[360px] rounded-full bg-teal-500/15 dark:bg-teal-500/10 blur-[92px]"
      />

      {/* Travelling amber & teal PCB signal traces + orbital compass rings */}
      <svg
        viewBox="0 0 1200 560"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full opacity-75 dark:opacity-85"
      >
        <defs>
          <linearGradient id="sk-trace-amber" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#F59E0B" stopOpacity="0" />
            <stop offset="50%" stopColor="#F59E0B" stopOpacity="1" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="sk-trace-teal" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#14B8A6" stopOpacity="0" />
            <stop offset="50%" stopColor="#14B8A6" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#14B8A6" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Orbital drafting reticle rings anchored subtly behind the hero split */}
        <g transform="translate(880, 260)" className="opacity-35 dark:opacity-45">
          <circle
            r="170"
            fill="none"
            stroke="#F59E0B"
            strokeWidth="1"
            strokeDasharray="6 10"
            className="animate-orbit-slow"
          />
          <circle
            r="212"
            fill="none"
            stroke="#14B8A6"
            strokeWidth="0.9"
            strokeDasharray="2 14"
            className="animate-orbit-reverse"
          />
          <circle
            r="128"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.7"
            className="text-zinc-400 dark:text-zinc-700"
          />
        </g>

        {/* Static hairline routing rails */}
        <path
          d="M 20 96 H 240 L 296 152 H 560 L 616 96 H 1180"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          className="text-zinc-300/80 dark:text-zinc-800"
        />
        <path
          d="M 60 390 H 320 L 380 330 H 720 L 780 390 H 1140"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          className="text-zinc-300/80 dark:text-zinc-800"
        />
        <path
          d="M 180 510 V 350 L 230 300 H 470 L 520 250 H 1020"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          className="text-zinc-300/60 dark:text-zinc-800/75"
        />
        <path
          d="M 40 230 H 165 L 210 275 H 410"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          className="text-zinc-300/60 dark:text-zinc-800/75"
        />

        {/* Animated travelling signal pulses */}
        <path
          d="M 20 96 H 240 L 296 152 H 560 L 616 96 H 1180"
          fill="none"
          stroke="url(#sk-trace-amber)"
          strokeWidth="2.4"
          strokeLinecap="round"
          className="animate-trace-travel"
        />
        <path
          d="M 60 390 H 320 L 380 330 H 720 L 780 390 H 1140"
          fill="none"
          stroke="url(#sk-trace-teal)"
          strokeWidth="2.4"
          strokeLinecap="round"
          className="animate-trace-travel-alt"
          style={{ animationDelay: '-1.8s' }}
        />
        <path
          d="M 180 510 V 350 L 230 300 H 470 L 520 250 H 1020"
          fill="none"
          stroke="url(#sk-trace-amber)"
          strokeWidth="1.8"
          strokeLinecap="round"
          className="animate-trace-travel-alt"
          style={{ animationDelay: '-3.8s' }}
        />
        <path
          d="M 40 230 H 165 L 210 275 H 410"
          fill="none"
          stroke="url(#sk-trace-teal)"
          strokeWidth="1.8"
          strokeLinecap="round"
          className="animate-trace-travel"
          style={{ animationDelay: '-2.5s' }}
        />

        {/* Pulsing PCB copper vias at trace bends */}
        {[
          { cx: 296, cy: 152, color: '#F59E0B', delay: '0s' },
          { cx: 616, cy: 96, color: '#F59E0B', delay: '1.1s' },
          { cx: 380, cy: 330, color: '#14B8A6', delay: '0.6s' },
          { cx: 780, cy: 390, color: '#14B8A6', delay: '1.8s' },
          { cx: 520, cy: 250, color: '#F59E0B', delay: '2.2s' },
        ].map((via) => (
          <g key={`${via.cx}-${via.cy}`}>
            <circle
              cx={via.cx}
              cy={via.cy}
              r="5.5"
              fill={via.color}
              opacity="0.25"
              className="animate-via-pulse"
              style={{ animationDelay: via.delay }}
            />
            <circle cx={via.cx} cy={via.cy} r="2.5" fill={via.color} />
          </g>
        ))}
      </svg>
    </div>
  );
};

/**
 * Seamless infinite horizontal hardware capabilities marquee strip.
 */
const MARQUEE_ITEMS = [
  'Arduino Uno & Nano',
  'ESP32 DevKit',
  'STM32 BluePill',
  'RP2040 Pico',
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
      className="marquee-wrapper relative my-4 w-full overflow-hidden border-y border-zinc-200 dark:border-[#222936] bg-[#FAF9F6]/70 dark:bg-[#0D1118]/70 py-2.5 [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]"
    >
      <div className="animate-marquee flex w-max items-center gap-8 text-xs font-mono text-zinc-600 dark:text-zinc-300">
        {repeated.map((item, idx) => (
          <span key={`${item}-${idx}`} className="inline-flex items-center gap-8 whitespace-nowrap shrink-0">
            <span className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">
              {item}
            </span>
            <span aria-hidden="true" className="text-amber-500/70 dark:text-teal-400/70">
              /
            </span>
          </span>
        ))}
      </div>
    </div>
  );
};

/**
 * Animated 2-channel SVG oscilloscope motion graphic (PWM square wave + sine wave).
 */
export const LiveOscilloscopeGraphic: React.FC = () => {
  // Repeatable 2x wave widths so translateX(-50%) loops seamlessly
  const pwmWave =
    'M0,38 H28 V14 H56 V38 H84 V14 H112 V38 H140 V14 H168 V38 H196 V14 H224 V38 H252 V14 H280 V38 H308 V14 H336 V38 H364 V14 H392 V38 H420 V14 H448 V38 H476 V14 H504 V38 H532 V14 H560 V38';
  const sineWave =
    'M0,48 Q14,22 28,48 T56,48 T84,48 T112,48 T140,48 T168,48 T196,48 T224,48 T252,48 T280,48 T308,48 T336,48 T364,48 T392,48 T420,48 T448,48 T476,48 T504,48 T532,48 T560,48';

  return (
    <div
      aria-hidden="true"
      className="relative w-full h-[78px] rounded-lg border border-zinc-200 dark:border-[#242C3B] bg-[#0B0E14] overflow-hidden"
    >
      {/* Subtle oscilloscope graticule */}
      <div
        className="absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(148,163,184,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.35) 1px, transparent 1px)',
          backgroundSize: '28px 20px',
        }}
      />

      {/* Channel 1: Scrolling PWM square wave */}
      <svg
        viewBox="0 0 560 72"
        preserveAspectRatio="none"
        className="animate-scope-scroll absolute inset-y-0 left-0 w-[200%] h-full"
      >
        <path
          d={pwmWave}
          fill="none"
          stroke="#F59E0B"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {/* Channel 2: Scrolling analog sine wave */}
      <svg
        viewBox="0 0 560 72"
        preserveAspectRatio="none"
        className="animate-scope-scroll-slow absolute inset-y-0 left-0 w-[200%] h-full opacity-85"
      >
        <path
          d={sineWave}
          fill="none"
          stroke="#14B8A6"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>

      {/* Vertical phosphor scan hairline */}
      <motion.div
        initial={{ x: '-10%' }}
        animate={{ x: '110%' }}
        transition={{ duration: 4.5, repeat: Infinity, ease: 'linear' }}
        className="pointer-events-none absolute inset-y-0 w-10 bg-gradient-to-r from-transparent via-amber-400/20 to-transparent"
      />
    </div>
  );
};

/**
 * Animated orthogonal A* routing visual around an IC footprint for Capability 02.
 */
export const LiveRoutingGraphic: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="relative w-full h-[78px] rounded-lg border border-zinc-200 dark:border-[#242C3B] bg-[#0B0E14] overflow-hidden"
    >
      <svg viewBox="0 0 360 78" className="w-full h-full">
        {/* Background grid */}
        <defs>
          <pattern id="sk-mini-grid" width="18" height="18" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="0.8" fill="rgba(148,163,184,0.22)" />
          </pattern>
        </defs>
        <rect width="360" height="78" fill="url(#sk-mini-grid)" />

        {/* Central DIP IC obstacle */}
        <rect
          x="140"
          y="22"
          width="80"
          height="34"
          rx="4"
          fill="#151B26"
          stroke="#334155"
          strokeWidth="1.2"
        />
        {[152, 168, 184, 200].map((px) => (
          <React.Fragment key={px}>
            <rect x={px} y="16" width="5" height="6" rx="1" fill="#94A3B8" />
            <rect x={px} y="56" width="5" height="6" rx="1" fill="#94A3B8" />
          </React.Fragment>
        ))}

        {/* Static orthogonal traces routing around the IC */}
        <path
          d="M 16 40 H 112 V 10 H 252 V 36 H 344"
          fill="none"
          stroke="#334155"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M 16 56 H 96 V 69 H 268 V 52 H 344"
          fill="none"
          stroke="#334155"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Animated travelling signal pulses */}
        <path
          d="M 16 40 H 112 V 10 H 252 V 36 H 344"
          fill="none"
          stroke="#F59E0B"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="animate-trace-travel"
        />
        <path
          d="M 16 56 H 96 V 69 H 268 V 52 H 344"
          fill="none"
          stroke="#14B8A6"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="animate-trace-travel-alt"
          style={{ animationDelay: '-1.6s' }}
        />

        {/* Endpoint pads */}
        <circle cx="16" cy="40" r="4" fill="#F59E0B" />
        <circle cx="344" cy="36" r="4" fill="#F59E0B" />
        <circle cx="16" cy="56" r="4" fill="#14B8A6" />
        <circle cx="344" cy="52" r="4" fill="#14B8A6" />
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
  y = 24,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.58, delay, ease: MOTION_EASE }}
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
 * Motion-graphics framed media showcase with rotating conic border beam,
 * scan sweep line, scroll parallax, and corner drafting reticles.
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
  const y = useTransform(scrollYProgress, [0, 1], [-22, 26]);
  const scale = useTransform(scrollYProgress, [0, 0.5, 1], [1.07, 1.02, 1.09]);

  return (
    <motion.div
      ref={frameRef}
      initial={{ opacity: 0, y: 24, scale: 0.975 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.72, delay: 0.1, ease: MOTION_EASE }}
      className={`group relative rounded-2xl p-[2px] overflow-hidden shadow-2xl ${className}`}
    >
      {/* Animated rotating conic border beam */}
      <div
        aria-hidden="true"
        className="kinetic-border-beam pointer-events-none absolute -inset-[55%] opacity-75 dark:opacity-90"
      />

      {/* Inner clipped parallax stage */}
      <div className="relative z-10 w-full h-full min-h-[260px] rounded-[14px] overflow-hidden border border-zinc-200/40 dark:border-white/5 bg-[#12161F]">
        <motion.div style={{ y, scale }} className="w-full h-full will-change-transform">
          {children}
        </motion.div>

        {/* Subtle kinetic rim vignette for depth */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-black/40 via-transparent to-amber-500/12"
        />

        {/* Animated optical laser scan sweep */}
        <div
          aria-hidden="true"
          className="animate-scan-beam pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-transparent via-amber-400/18 to-transparent"
        />

        {/* Drafting corner reticles inside the frame */}
        <span
          aria-hidden="true"
          className="animate-reticle pointer-events-none absolute top-3 left-3 w-5 h-5 border-t-2 border-l-2 border-amber-400/90"
        />
        <span
          aria-hidden="true"
          className="animate-reticle pointer-events-none absolute top-3 right-3 w-5 h-5 border-t-2 border-r-2 border-teal-400/90"
          style={{ animationDelay: '0.8s' }}
        />
        <span
          aria-hidden="true"
          className="animate-reticle pointer-events-none absolute bottom-3 left-3 w-5 h-5 border-b-2 border-l-2 border-teal-400/90"
          style={{ animationDelay: '1.6s' }}
        />
        <span
          aria-hidden="true"
          className="animate-reticle pointer-events-none absolute bottom-3 right-3 w-5 h-5 border-b-2 border-r-2 border-amber-400/90"
          style={{ animationDelay: '2.4s' }}
        />

        {/* Animated travelling bottom signal edge */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[2.5px] overflow-hidden"
        >
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: '100%' }}
            transition={{
              duration: 3.0,
              repeat: Infinity,
              ease: 'easeInOut',
              repeatDelay: 0.9,
            }}
            className="h-full w-1/2 bg-gradient-to-r from-transparent via-amber-400 to-teal-400"
          />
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
 * Interactive card with spring 3D tilt, GPU lift, and cursor-tracked radial highlight.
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

  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const smoothTiltX = useSpring(tiltX, { stiffness: 300, damping: 24 });
  const smoothTiltY = useSpring(tiltY, { stiffness: 300, damping: 24 });

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setSpot({ x: px * 100, y: py * 100, active: true });
    tiltY.set((px - 0.5) * 4.5);
    tiltX.set((0.5 - py) * 4.5);
  };

  const handleMouseLeave = () => {
    setSpot((s) => ({ ...s, active: false }));
    tiltX.set(0);
    tiltY.set(0);
  };

  const Component = as === 'article' ? motion.article : motion.div;

  return (
    <Component
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.52, delay, ease: MOTION_EASE }}
      style={{
        rotateX: smoothTiltX,
        rotateY: smoothTiltY,
        transformPerspective: 920,
      }}
      whileHover={{ y: -4, transition: { duration: 0.18, ease: MOTION_EASE } }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`relative overflow-hidden transition-colors duration-200 will-change-transform ${className}`}
    >
      {/* Pointer-following optical highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-200"
        style={{
          opacity: spot.active ? 1 : 0,
          background: `radial-gradient(360px circle at ${spot.x}% ${spot.y}%, rgba(245, 158, 11, 0.14), rgba(20, 184, 166, 0.05) 45%, transparent 72%)`,
        }}
      />
      {/* Illuminated top hairline on hover */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] z-20 transition-opacity duration-200"
        style={{
          opacity: spot.active ? 1 : 0,
          background: `radial-gradient(180px circle at ${spot.x}% 0%, rgba(245, 158, 11, 0.85), transparent 80%)`,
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
 * Motion-graphics oscilloscope trace divider separating major sections cleanly.
 */
export const KineticWaveformDivider: React.FC<KineticWaveformDividerProps> = ({
  variant = 'pulse',
  className = '',
}) => {
  const wavePath =
    variant === 'square'
      ? 'M 0 16 H 380 V 6 H 410 V 26 H 440 V 6 H 470 V 16 H 1200'
      : 'M 0 16 H 460 L 478 16 L 490 5 L 504 27 L 518 11 L 528 16 H 1200';

  return (
    <div
      aria-hidden="true"
      className={`relative w-full h-9 flex items-center overflow-hidden select-none ${className}`}
    >
      <div className="w-full h-px bg-zinc-200 dark:bg-[#222936]" />
      <svg
        viewBox="0 0 1200 32"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full pointer-events-none"
      >
        <path
          d={wavePath}
          fill="none"
          stroke={variant === 'square' ? '#14B8A6' : '#F59E0B'}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="animate-wave-scan opacity-80 dark:opacity-90"
        />
      </svg>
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
 * Scroll-driven drafting bounding box: as the user scrolls past, an animated
 * cursor drags along the frame while the dashed outline, corner resize handles,
 * and tool tag draw themselves live around the content.
 */
export const DraftingBoxReveal: React.FC<DraftingBoxRevealProps> = ({
  children,
  className = '',
  accent = 'amber',
  tag = 'Frame',
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 90%', 'center 55%'],
  });
  const smooth = useSpring(scrollYProgress, {
    stiffness: 200,
    damping: 32,
    restDelta: 0.001,
  });

  const strokeProgress = useTransform(smooth, [0.05, 0.78], [0, 1]);
  const handleScale = useTransform(smooth, [0.68, 0.92], [0, 1]);
  const cursorLeft = useTransform(smooth, [0.04, 0.4, 0.78], ['0%', '100%', '100%']);
  const cursorTop = useTransform(smooth, [0.04, 0.4, 0.78], ['0%', '0%', '100%']);
  const cursorOpacity = useTransform(smooth, [0.02, 0.1, 0.85, 1], [0, 1, 1, 0]);
  const tagOpacity = useTransform(smooth, [0.18, 0.45, 0.88, 1], [0, 1, 1, 0.85]);

  const strokeColor = accent === 'teal' ? '#14B8A6' : '#F59E0B';
  const badgeClasses =
    accent === 'teal'
      ? 'bg-teal-500 text-zinc-950'
      : 'bg-amber-500 text-zinc-950';

  return (
    <div ref={ref} className={`relative p-4 sm:p-5 ${className}`}>
      {/* Drawn dashed SVG selection frame */}
      <svg
        aria-hidden="true"
        viewBox="0 0 400 160"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
      >
        <motion.rect
          x="1"
          y="1"
          width="398"
          height="158"
          rx="10"
          fill="none"
          stroke={strokeColor}
          strokeWidth="1.4"
          strokeDasharray="6 5"
          style={prefersReduced ? undefined : { pathLength: strokeProgress }}
          opacity="0.72"
        />
      </svg>

      {/* Corner resize anchor squares */}
      {[
        '-top-[3.5px] -left-[3.5px]',
        '-top-[3.5px] -right-[3.5px]',
        '-bottom-[3.5px] -left-[3.5px]',
        '-bottom-[3.5px] -right-[3.5px]',
      ].map((pos) => (
        <motion.span
          key={pos}
          aria-hidden="true"
          style={{
            scale: prefersReduced ? 1 : handleScale,
            borderColor: strokeColor,
          }}
          className={`pointer-events-none absolute ${pos} w-[7px] h-[7px] rounded-[1px] bg-[#F5F4F0] dark:bg-[#0B0E13] border-[1.5px]`}
        />
      ))}

      {/* Tiny editor frame label sitting on the top border */}
      <motion.span
        aria-hidden="true"
        style={{ opacity: prefersReduced ? 0.9 : tagOpacity }}
        className={`pointer-events-none absolute -top-2.5 left-3 px-1.5 py-[1px] rounded text-[9.5px] font-mono font-bold tracking-wide uppercase ${badgeClasses}`}
      >
        {tag}
      </motion.span>

      {/* Gliding drafting cursor tracing the selection box */}
      {!prefersReduced && (
        <motion.div
          aria-hidden="true"
          style={{
            left: cursorLeft,
            top: cursorTop,
            opacity: cursorOpacity,
          }}
          className="pointer-events-none absolute z-20 -translate-x-[3px] -translate-y-[2px]"
        >
          <svg
            width="16"
            height="18"
            viewBox="0 0 18 20"
            fill="none"
            className="drop-shadow-[0_2px_5px_rgba(0,0,0,0.45)]"
          >
            <path
              d="M2.2 1.8L15.6 10.2L9.4 11.4L6.3 17.8L2.2 1.8Z"
              fill={strokeColor}
              stroke="#0B0E14"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
          </svg>
        </motion.div>
      )}

      {children}
    </div>
  );
};

interface LiveTypedTextProps {
  text: string;
  className?: string;
  caretClassName?: string;
}

/**
 * Scroll-scrubbed live typing line with a blinking editing caret.
 */
export const LiveTypedText: React.FC<LiveTypedTextProps> = ({
  text,
  className = '',
  caretClassName = 'bg-amber-500',
}) => {
  const ref = useRef<HTMLSpanElement>(null);
  const prefersReduced = useReducedMotion();
  const [count, setCount] = useState(prefersReduced ? text.length : Math.min(text.length, 6));

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 95%', 'center 62%'],
  });
  const charMV = useTransform(scrollYProgress, [0, 1], [0, text.length]);

  useMotionValueEvent(charMV, 'change', (latest) => {
    if (prefersReduced) return;
    const next = Math.max(0, Math.min(text.length, Math.round(latest)));
    setCount((prev) => (prev === next ? prev : next));
  });

  const shown = prefersReduced ? text : text.slice(0, count);

  return (
    <span ref={ref} className={`inline-flex items-center ${className}`}>
      <span>{shown}</span>
      {!prefersReduced && (
        <span
          aria-hidden="true"
          className={`animate-caret-blink inline-block w-[6px] h-[0.95em] ml-1 shrink-0 ${caretClassName}`}
        />
      )}
    </span>
  );
};

interface ScrollTypewriterLinesProps {
  text: string;
  as?: 'h2' | 'h3' | 'p' | 'div' | 'span';
  className?: string;
  accent?: 'amber' | 'teal' | 'emerald';
  /** Start/end scroll viewport triggers */
  offsetStart?: string;
  offsetEnd?: string;
  /** Minimum opacity for untyped ghost characters so layout stays readable and never shifts */
  ghostOpacity?: number;
}

/**
 * Ultra-smooth, zero-layout-shift letter-by-letter scroll typewriter.
 * Characters render in place (pre-wrapped identically from scroll 0% to 100%)
 * and fade in smoothly with a soft feathered edge and active blinking caret
 * strictly tied to a spring-damped scroll progress.
 */
export const ScrollTypewriterLines: React.FC<ScrollTypewriterLinesProps> = ({
  text,
  as = 'p',
  className = '',
  accent = 'amber',
  offsetStart = 'start 92%',
  offsetEnd = 'center 48%',
  ghostOpacity = 0.16,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  // Group into word tokens so browsers wrap cleanly between words while preserving exact character indices
  const words = React.useMemo(() => {
    const tokens = text.split(/(\s+)/);
    let cursor = 0;
    return tokens.map((tok, tokenIdx) => {
      const start = cursor;
      cursor += tok.length;
      return {
        tokenIdx,
        text: tok,
        isSpace: /^\s+$/.test(tok),
        start,
      };
    });
  }, [text]);

  const totalChars = text.length;
  const [floatIdx, setFloatIdx] = useState(prefersReduced ? totalChars + 3 : 0);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: [offsetStart as 'start 92%', offsetEnd as 'center 48%'],
  });

  // Silk-smooth spring removes mouse-wheel notchiness while remaining responsive
  const smooth = useSpring(scrollYProgress, {
    stiffness: 118,
    damping: 26,
    mass: 0.44,
    restDelta: 0.0004,
  });

  // Overshoot slightly past totalChars so the final characters settle cleanly at opacity 1
  const charMV = useTransform(smooth, [0, 1], [0, totalChars + 2.8]);

  useMotionValueEvent(charMV, 'change', (latest) => {
    if (prefersReduced) return;
    // Quantize to 0.25-char steps for smooth letter feathering without unnecessary renders
    const quantized = Math.max(0, Math.min(totalChars + 2.8, Math.round(latest * 4) / 4));
    setFloatIdx((prev) => (prev === quantized ? prev : quantized));
  });

  const activeCharIndex = Math.min(totalChars - 1, Math.floor(floatIdx));
  const isTyping = !prefersReduced && floatIdx > 0.1 && floatIdx < totalChars + 0.6;
  const caretBg =
    accent === 'teal'
      ? 'bg-teal-400 shadow-[0_0_8px_rgba(20,184,166,0.7)]'
      : accent === 'emerald'
      ? 'bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.7)]'
      : 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.7)]';
  const tipClass =
    accent === 'teal'
      ? 'text-teal-500 dark:text-teal-300'
      : accent === 'emerald'
      ? 'text-emerald-600 dark:text-emerald-300'
      : 'text-amber-600 dark:text-amber-300';

  const Tag = as;
  const Wrapper = as === 'span' ? 'span' : 'div';

  return (
    <Wrapper ref={ref as React.RefObject<HTMLDivElement & HTMLSpanElement>}>
      <Tag className={className} aria-label={text}>
        {prefersReduced ? (
          text
        ) : (
          <span aria-hidden="true">
            {words.map((w) => {
              if (w.isSpace) {
                return <React.Fragment key={w.tokenIdx}>{w.text}</React.Fragment>;
              }
              return (
                <span key={w.tokenIdx} className="inline-block whitespace-nowrap">
                  {Array.from(w.text).map((ch, localIdx) => {
                    const idx = w.start + localIdx;
                    const delta = floatIdx - idx;
                    let op = ghostOpacity;
                    if (delta >= 2.2) {
                      op = 1;
                    } else if (delta > 0) {
                      // Smooth ease-out curve per letter
                      const t = delta / 2.2;
                      op = ghostOpacity + (1 - ghostOpacity) * (1 - (1 - t) * (1 - t));
                    }
                    const isLeadingEdge = delta > 0 && delta < 1.5;
                    const showCaretAfter = isTyping && idx === activeCharIndex;

                    return (
                      <span
                        key={localIdx}
                        className={`relative inline-block transition-colors duration-100 ${
                          isLeadingEdge ? tipClass : ''
                        }`}
                        style={{ opacity: op }}
                      >
                        {ch}
                        {showCaretAfter && (
                          <span
                            className={`animate-caret-blink pointer-events-none absolute -right-[2px] top-[0.08em] bottom-[0.08em] w-[2px] rounded-full ${caretBg}`}
                          />
                        )}
                      </span>
                    );
                  })}
                </span>
              );
            })}
          </span>
        )}
      </Tag>
    </Wrapper>
  );
};

/**
 * Reusable multiplayer CAD/IDE style pointer cursor with floating tool tag.
 */
export const EditorCursor: React.FC<{
  label: string;
  color: 'amber' | 'teal' | 'emerald';
  className?: string;
}> = ({ label, color, className = '' }) => {
  const fill =
    color === 'amber' ? '#F59E0B' : color === 'emerald' ? '#10B981' : '#14B8A6';
  const badgeBg =
    color === 'amber'
      ? 'bg-amber-500 text-zinc-950 shadow-amber-500/30'
      : color === 'emerald'
      ? 'bg-emerald-500 text-zinc-950 shadow-emerald-500/30'
      : 'bg-teal-500 text-zinc-950 shadow-teal-500/30';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none flex items-start ${className}`}
    >
      <svg
        width="18"
        height="20"
        viewBox="0 0 18 20"
        fill="none"
        className="shrink-0 drop-shadow-[0_2px_6px_rgba(0,0,0,0.5)]"
      >
        <path
          d="M2.2 1.8L15.6 10.2L9.4 11.4L6.3 17.8L2.2 1.8Z"
          fill={fill}
          stroke="#0B0E14"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className={`mt-3 -ml-1 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold leading-none shadow-lg whitespace-nowrap ${badgeBg}`}
      >
        {label}
      </span>
    </div>
  );
};
