import React, { useRef, useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';

/* -------------------------------------------------------------------------- */
/* Reusable Cartoon Electronics Mascot SVGs                                   */
/* Crisp vector characters with blinking eyes, squash-stretch, and attitude   */
/* -------------------------------------------------------------------------- */

const BlinkingEyes: React.FC<{ cx1: number; cx2: number; cy: number; r?: number; fill?: string; delay?: number }> = ({
  cx1,
  cx2,
  cy,
  r = 3.2,
  fill = '#0B0E13',
  delay = 0,
}) => (
  <motion.g
    animate={{ scaleY: [1, 1, 0.12, 1, 1] }}
    transition={{
      duration: 4.2,
      repeat: Infinity,
      times: [0, 0.44, 0.47, 0.5, 1],
      delay,
      ease: 'easeInOut',
    }}
    style={{ transformOrigin: `${(cx1 + cx2) / 2}px ${cy}px` }}
  >
    <circle cx={cx1} cy={cy} r={r} fill={fill} />
    <circle cx={cx1 - r * 0.32} cy={cy - r * 0.32} r={r * 0.34} fill="#FFFFFF" />
    <circle cx={cx2} cy={cy} r={r} fill={fill} />
    <circle cx={cx2 - r * 0.32} cy={cy - r * 0.32} r={r * 0.34} fill="#FFFFFF" />
  </motion.g>
);

export const UnoBuddySvg: React.FC<{ className?: string; happy?: boolean }> = ({
  className = 'w-28 h-24',
  happy = true,
}) => (
  <svg viewBox="0 0 120 100" fill="none" className={className} aria-hidden="true">
    {/* Soft cartoon ground shadow */}
    <ellipse cx="60" cy="92" rx="36" ry="5" fill="rgba(0,0,0,0.22)" />
    {/* Little waving arms */}
    <motion.path
      d="M16 54 Q6 42 12 30"
      stroke="#E9AA4B"
      strokeWidth="4.5"
      strokeLinecap="round"
      animate={{ rotate: [0, 14, -8, 0] }}
      transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
      style={{ transformOrigin: '16px 54px' }}
    />
    <circle cx="12" cy="29" r="4" fill="#F2C777" />
    <motion.path
      d="M104 54 Q114 44 109 34"
      stroke="#E9AA4B"
      strokeWidth="4.5"
      strokeLinecap="round"
      animate={{ rotate: [0, -14, 10, 0] }}
      transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }}
      style={{ transformOrigin: '104px 54px' }}
    />
    <circle cx="109" cy="33" r="4" fill="#F2C777" />
    {/* Little legs */}
    <line x1="42" y1="80" x2="42" y2="90" stroke="#94A3B8" strokeWidth="4.5" strokeLinecap="round" />
    <line x1="78" y1="80" x2="78" y2="90" stroke="#94A3B8" strokeWidth="4.5" strokeLinecap="round" />
    {/* Board body */}
    <rect x="18" y="20" width="84" height="62" rx="12" fill="#0B7490" stroke="#06222B" strokeWidth="3" />
    <rect x="23" y="25" width="74" height="52" rx="8" fill="#0F8FAF" />
    {/* USB silver port */}
    <rect x="10" y="34" width="14" height="18" rx="3" fill="#CBD5E1" stroke="#334155" strokeWidth="2.2" />
    {/* Power jack */}
    <rect x="12" y="59" width="12" height="13" rx="2" fill="#1E293B" stroke="#0F172A" strokeWidth="2" />
    {/* Gold header pins top */}
    {[34, 42, 50, 58, 66, 74, 82, 90].map((px) => (
      <rect key={px} x={px} y="22" width="4" height="6" rx="1" fill="#F2C777" />
    ))}
    {/* Status LED blinking */}
    <motion.circle
      cx="90"
      cy="38"
      r="3.2"
      fill="#14C99A"
      animate={{ opacity: [1, 0.25, 1] }}
      transition={{ duration: 0.9, repeat: Infinity }}
    />
    {/* Cute Face */}
    <ellipse cx="42" cy="59" rx="5" ry="3" fill="#F48C72" opacity="0.6" />
    <ellipse cx="78" cy="59" rx="5" ry="3" fill="#F48C72" opacity="0.6" />
    <BlinkingEyes cx1={46} cx2={74} cy={52} r={4.2} fill="#081218" />
    <path
      d={happy ? 'M51 62 Q60 72 69 62' : 'M52 65 Q60 60 68 65'}
      stroke="#081218"
      strokeWidth="3.2"
      strokeLinecap="round"
      fill="none"
    />
  </svg>
);

export const ResistorPalSvg: React.FC<{ className?: string }> = ({ className = 'w-28 h-20' }) => (
  <svg viewBox="0 0 120 84" fill="none" className={className} aria-hidden="true">
    <ellipse cx="60" cy="76" rx="34" ry="4.5" fill="rgba(0,0,0,0.22)" />
    {/* Bendy wire legs */}
    <path d="M22 44 H6 V60" stroke="#CBD5E1" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M98 44 H114 V60" stroke="#CBD5E1" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
    <line x1="46" y1="62" x2="46" y2="74" stroke="#94A3B8" strokeWidth="4" strokeLinecap="round" />
    <line x1="74" y1="62" x2="74" y2="74" stroke="#94A3B8" strokeWidth="4" strokeLinecap="round" />
    {/* Classic peanut resistor body */}
    <rect x="22" y="22" width="76" height="42" rx="20" fill="#E3C08D" stroke="#4D3518" strokeWidth="3" />
    {/* Color bands (220Ω: Red, Red, Brown, Gold) */}
    <rect x="34" y="23.5" width="7" height="39" fill="#E14D43" />
    <rect x="46" y="23.5" width="7" height="39" fill="#E14D43" />
    <rect x="70" y="23.5" width="6" height="39" fill="#7C4A1E" />
    <rect x="83" y="25" width="5" height="36" fill="#E9AA4B" />
    {/* Gloss highlight */}
    <path d="M32 30 Q60 25 88 30" stroke="#FFF7E6" strokeWidth="2.5" strokeLinecap="round" opacity="0.65" />
    {/* Face on central band area */}
    <BlinkingEyes cx1={55} cx2={67} cy={41} r={3} fill="#2A1D0D" delay={0.8} />
    <path d="M56 50 Q61 55 66 50" stroke="#2A1D0D" strokeWidth="2.6" strokeLinecap="round" fill="none" />
  </svg>
);

export const LedSparkSvg: React.FC<{ className?: string; glowing?: boolean; color?: string }> = ({
  className = 'w-20 h-28',
  glowing = true,
  color = '#14C99A',
}) => (
  <svg viewBox="0 0 88 116" fill="none" className={className} aria-hidden="true">
    <ellipse cx="44" cy="108" rx="24" ry="4.5" fill="rgba(0,0,0,0.22)" />
    {/* Comic glow rays */}
    {glowing && (
      <motion.g
        animate={{ scale: [0.95, 1.12, 0.95], opacity: [0.55, 1, 0.55] }}
        transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
        style={{ transformOrigin: '44px 36px' }}
      >
        <line x1="44" y1="4" x2="44" y2="12" stroke="#F2C777" strokeWidth="3" strokeLinecap="round" />
        <line x1="16" y1="16" x2="22" y2="22" stroke="#F2C777" strokeWidth="3" strokeLinecap="round" />
        <line x1="72" y1="16" x2="66" y2="22" stroke="#F2C777" strokeWidth="3" strokeLinecap="round" />
        <line x1="8" y1="40" x2="15" y2="40" stroke="#F2C777" strokeWidth="3" strokeLinecap="round" />
        <line x1="80" y1="40" x2="73" y2="40" stroke="#F2C777" strokeWidth="3" strokeLinecap="round" />
        <circle cx="44" cy="38" r="28" fill={color} opacity="0.22" />
      </motion.g>
    )}
    {/* Anode (longer) & Cathode legs */}
    <line x1="36" y1="68" x2="36" y2="104" stroke="#CBD5E1" strokeWidth="4.5" strokeLinecap="round" />
    <line x1="52" y1="68" x2="52" y2="96" stroke="#94A3B8" strokeWidth="4.5" strokeLinecap="round" />
    {/* Dome bulb */}
    <path
      d="M22 60 V42 A22 22 0 0 1 66 42 V60 H70 V68 H18 V60 Z"
      fill={glowing ? color : '#334155'}
      stroke="#081218"
      strokeWidth="3"
      strokeLinejoin="round"
    />
    {/* Specular glass curve */}
    <path d="M29 39 A15 15 0 0 1 40 27" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
    {/* Cheerful face */}
    <BlinkingEyes cx1={36} cx2={52} cy={45} r={3.1} fill="#061214" delay={1.3} />
    <path d="M39 53 Q44 58 49 53" stroke="#061214" strokeWidth="2.5" strokeLinecap="round" fill="none" />
  </svg>
);

export const TimerBotSvg: React.FC<{ className?: string }> = ({ className = 'w-24 h-24' }) => (
  <svg viewBox="0 0 100 96" fill="none" className={className} aria-hidden="true">
    <ellipse cx="50" cy="89" rx="28" ry="4.5" fill="rgba(0,0,0,0.22)" />
    {/* Clock antenna bouncing */}
    <motion.g
      animate={{ rotate: [-6, 6, -6] }}
      transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
      style={{ transformOrigin: '50px 24px' }}
    >
      <line x1="50" y1="24" x2="50" y2="10" stroke="#E9AA4B" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="50" cy="9" r="5" fill="#E9AA4B" stroke="#0B0E13" strokeWidth="2" />
    </motion.g>
    {/* DIP-8 metallic pins left & right */}
    {[30, 42, 54, 66].map((py) => (
      <React.Fragment key={py}>
        <rect x="12" y={py} width="12" height="5.5" rx="1.5" fill="#CBD5E1" stroke="#334155" strokeWidth="1.4" />
        <rect x="76" y={py} width="12" height="5.5" rx="1.5" fill="#CBD5E1" stroke="#334155" strokeWidth="1.4" />
      </React.Fragment>
    ))}
    {/* Little feet */}
    <line x1="38" y1="74" x2="38" y2="86" stroke="#94A3B8" strokeWidth="4.5" strokeLinecap="round" />
    <line x1="62" y1="74" x2="62" y2="86" stroke="#94A3B8" strokeWidth="4.5" strokeLinecap="round" />
    {/* Black DIP-8 chip body */}
    <rect x="22" y="22" width="56" height="54" rx="10" fill="#1C2333" stroke="#06080C" strokeWidth="3" />
    {/* Top notch */}
    <path d="M43 22 A7 7 0 0 0 57 22" fill="#0B0E13" stroke="#E9AA4B" strokeWidth="1.8" />
    {/* Silkscreen label */}
    <text x="50" y="38" textAnchor="middle" fill="#E9AA4B" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fontWeight="700">
      NE555
    </text>
    {/* Bright smiling LED eyes */}
    <BlinkingEyes cx1={39} cx2={61} cy={52} r={3.6} fill="#14C99A" delay={0.4} />
    <path d="M42 62 Q50 68 58 62" stroke="#14C99A" strokeWidth="2.8" strokeLinecap="round" fill="none" />
  </svg>
);

export const ErcShieldBotSvg: React.FC<{ className?: string }> = ({ className = 'w-20 h-20' }) => (
  <svg viewBox="0 0 92 92" fill="none" className={className} aria-hidden="true">
    <motion.path
      d="M46 8 L78 20 V46 C78 66 64 78 46 84 C28 78 14 66 14 46 V20 Z"
      fill="#14C99A"
      stroke="#06281F"
      strokeWidth="3.5"
      strokeLinejoin="round"
    />
    <path
      d="M46 16 L70 25 V45 C70 60 59 70 46 75 C33 70 22 60 22 45 V25 Z"
      fill="#0D9F7A"
    />
    <BlinkingEyes cx1={36} cx2={56} cy={41} r={3.6} fill="#052119" delay={0.6} />
    <path d="M35 55 L43 63 L59 47" stroke="#FEF9EC" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/* -------------------------------------------------------------------------- */
/* Interactive Hero Character Sticker Parade                                  */
/* Bouncy motion-graphics cast right below the Hero with speech bubbles!      */
/* -------------------------------------------------------------------------- */

const SQUAD_CAST = [
  {
    id: 'uno',
    name: 'Uno Buddy',
    role: 'ATmega328P · 16 MHz',
    quote: 'Blink ready!',
    accent: 'text-[#0E8AA8] dark:text-[#4AD7F5]',
    bg: 'bg-[#0E8AA8]/10 border-[#0E8AA8]/25',
    render: () => <UnoBuddySvg className="w-24 h-20" />,
  },
  {
    id: 'resistor',
    name: 'Resistor Pal',
    role: '220 Ω · 1/4 W E12',
    quote: 'I limit current!',
    accent: 'text-[#B86B11] dark:text-[#E9AA4B]',
    bg: 'bg-[#E9AA4B]/12 border-[#E9AA4B]/30',
    render: () => <ResistorPalSvg className="w-24 h-[72px]" />,
  },
  {
    id: 'led',
    name: 'LED Spark',
    role: '5 mm · 13.6 mA Safe',
    quote: 'Super bright!',
    accent: 'text-[#0A8A68] dark:text-[#14C99A]',
    bg: 'bg-[#14C99A]/12 border-[#14C99A]/30',
    render: () => <LedSparkSvg className="w-16 h-20" />,
  },
  {
    id: '555',
    name: 'Timer Bot',
    role: 'NE555P · 1.39 Hz',
    quote: 'Tick-tock PWM!',
    accent: 'text-[#C44D34] dark:text-[#F48C72]',
    bg: 'bg-[#F48C72]/12 border-[#F48C72]/30',
    render: () => <TimerBotSvg className="w-20 h-20" />,
  },
];

export const CartoonCharactersParade: React.FC = () => {
  const [activeBubble, setActiveBubble] = useState<string>('uno');
  const prefersReduced = useReducedMotion();

  return (
    <section
      aria-label="Meet the interactive electronics squad"
      className="py-6 sm:py-8"
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        {SQUAD_CAST.map((char, idx) => {
          const isTalking = activeBubble === char.id;
          return (
            <motion.button
              key={char.id}
              type="button"
              onMouseEnter={() => setActiveBubble(char.id)}
              onClick={() => setActiveBubble(char.id)}
              initial={prefersReduced ? false : { opacity: 0, y: 26, scale: 0.9, rotate: idx % 2 === 0 ? -2.5 : 2.5 }}
              whileInView={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ type: 'spring', stiffness: 280, damping: 18, delay: idx * 0.08 }}
              whileHover={prefersReduced ? undefined : { y: -7, scale: 1.03, rotate: idx % 2 === 0 ? -1.5 : 1.5 }}
              whileTap={prefersReduced ? undefined : { scale: 0.95 }}
              className="sk-card-interactive relative rounded-2xl p-4 sm:p-5 flex flex-col items-center text-center gap-2 cursor-pointer overflow-visible group"
            >
              {/* Comic Speech Bubble */}
              <motion.span
                animate={
                  isTalking
                    ? { opacity: 1, scale: 1, y: 0 }
                    : { opacity: 0, scale: 0.72, y: 6 }
                }
                transition={{ type: 'spring', stiffness: 420, damping: 20 }}
                className={`pointer-events-none absolute -top-3.5 right-3 z-20 px-2.5 py-1 rounded-full border text-[10.5px] font-mono font-bold shadow-md bg-[var(--sk-surface)] whitespace-nowrap ${char.accent} ${char.bg}`}
              >
                {char.quote}
              </motion.span>

              {/* Character Bobbing Idle Animation */}
              <motion.div
                animate={
                  prefersReduced
                    ? undefined
                    : {
                        y: [0, -6, 0],
                        rotate: [0, idx % 2 === 0 ? 2 : -2, 0],
                      }
                }
                transition={{
                  duration: 2.6 + idx * 0.35,
                  repeat: Infinity,
                  ease: 'easeInOut',
                  delay: idx * 0.25,
                }}
                className="h-22 flex items-center justify-center"
              >
                {char.render()}
              </motion.div>

              <div className="space-y-0.5">
                <p className="font-display text-sm font-bold text-[var(--sk-ink)]">
                  {char.name}
                </p>
                <p className="font-mono text-[10.5px] text-[var(--sk-ink-subtle)]">
                  {char.role}
                </p>
              </div>
            </motion.button>
          );
        })}
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/* Full-Screen Scroll-Choreographed Motion-Graphics Cartoon Storyboard Reel   */
/* 4 lively animated scenes controlled directly as you scroll!                */
/* -------------------------------------------------------------------------- */

const SCENES = [
  { id: 0, num: '01', label: 'DROP PARTS', caption: 'Drag cute MCUs, DIP ICs & passives straight onto the breadboard!' },
  { id: 1, num: '02', label: 'SNAP & ROUTE', caption: 'Watch smart copper traces zip cleanly around every chip pin!' },
  { id: 2, num: '03', label: 'ERC PATROL', caption: 'Live ERC catches missing resistors & rescues LEDs in a flash!' },
  { id: 3, num: '04', label: 'COMPILE & FLASH', caption: 'Turn Arduino C++ into Intel .HEX and blast straight to hardware!' },
];

export const CartoonWorkflowReel: React.FC<{ onLaunchWorkbench: () => void }> = ({
  onLaunchWorkbench,
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();
  const [activeScene, setActiveScene] = useState(0);

  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ['start 72px', 'end 88%'],
  });

  const smooth = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 22,
    mass: 0.5,
  });

  useMotionValueEvent(smooth, 'change', (p) => {
    if (p < 0.27) setActiveScene(0);
    else if (p < 0.54) setActiveScene(1);
    else if (p < 0.79) setActiveScene(2);
    else setActiveScene(3);
  });

  // Scene 1: Characters drop & squash-bounce in (visible right away!)
  const unoDropY = useTransform(smooth, [0, 0.14], [-34, 0]);
  const unoScale = useTransform(smooth, [0, 0.1, 0.15, 0.2], [0.85, 1.1, 0.95, 1]);
  const resDropY = useTransform(smooth, [0.04, 0.2], [-28, 0]);
  const ledDropY = useTransform(smooth, [0.08, 0.24], [-24, 0]);
  const burstOpacity = useTransform(smooth, [0.08, 0.14, 0.3, 0.36], [0, 1, 1, 0]);

  // Scene 2: Wire zooms across & electron surfs it
  const wireDraw = useTransform(smooth, [0.24, 0.48], [0, 1]);
  const beadX = useTransform(smooth, [0.32, 0.56], [190, 560]);
  const beadOpacity = useTransform(smooth, [0.3, 0.36, 0.54, 0.58], [0, 1, 1, 0]);

  // Scene 3: ERC Shield pops in & fixes the circuit
  const shieldScale = useTransform(smooth, [0.52, 0.62, 0.7, 0.78], [0, 1.18, 1, 0.95]);
  const shieldOpacity = useTransform(smooth, [0.51, 0.58, 0.78, 0.82], [0, 1, 1, 0]);
  const warnBadgeOpacity = useTransform(smooth, [0.49, 0.54, 0.64, 0.68], [0, 1, 1, 0]);
  const safeBadgeOpacity = useTransform(smooth, [0.64, 0.7, 0.84], [0, 1, 1]);
  const fixResistorX = useTransform(smooth, [0.54, 0.66], [0, 54]);

  // Scene 4: .HEX Rocket blasts off!
  const rocketY = useTransform(smooth, [0.76, 0.98], [90, -145]);
  const rocketOpacity = useTransform(smooth, [0.74, 0.8], [0, 1]);
  const smokeScale = useTransform(smooth, [0.76, 0.96], [0.4, 1.5]);
  const rocketFlameScale = useTransform(smooth, [0.76, 0.9, 1], [0.7, 1.35, 1.1]);

  const progressScaleX = useTransform(smooth, [0, 1], [0, 1]);
  const sceneInfo = SCENES[activeScene];

  return (
    <section
      ref={trackRef}
      aria-label="Animated scroll-driven electronics cartoon showcase"
      className="relative py-8 sm:py-12 lg:py-0 lg:h-[240vh]"
    >
      <div className="lg:sticky lg:top-20 space-y-5">
        {/* Top Row */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold uppercase tracking-[0.14em] text-[#B86B11] dark:text-[#E9AA4B]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Animated Scroll Story · How Sukartronics Works</span>
            </p>
            <h2
              className="font-display font-bold tracking-[-0.028em] text-[var(--sk-ink)] leading-[1.08] text-balance"
              style={{ fontSize: 'clamp(1.6rem, 2.8vw, 2.35rem)' }}
            >
              Scroll to play the circuit cartoon from idea to hardware.
            </h2>
          </div>

          <button
            type="button"
            onClick={onLaunchWorkbench}
            className="sk-btn-primary motion-btn-sheen inline-flex items-center gap-2 px-4.5 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 self-start md:self-end cursor-pointer"
          >
            <span>Build It Live</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </div>

        {/* Main Cartoon Cinema Frame */}
        <div className="relative rounded-[24px] bg-[#0B1018] border-2 border-[#E9AA4B]/35 shadow-[0_32px_80px_-24px_rgba(0,0,0,0.68)] overflow-hidden">
          {/* Playful top progress bar with racing spark */}
          <div className="relative h-1.5 w-full bg-white/[0.06] overflow-hidden">
            <motion.div
              style={{ scaleX: prefersReduced ? 1 : progressScaleX, transformOrigin: '0% 50%' }}
              className="h-full w-full bg-gradient-to-r from-[#0E8AA8] via-[#E9AA4B] to-[#14C99A]"
            />
          </div>

          {/* Storyboard Caption Bar */}
          <div className="px-5 py-3 bg-[#101622] border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="px-2.5 py-1 rounded-full bg-[#E9AA4B] text-[#0B0D12] font-mono text-[10.5px] font-bold shrink-0">
                SCENE {sceneInfo.num} · {sceneInfo.label}
              </span>
              <p className="text-xs sm:text-sm font-medium text-zinc-100 truncate">
                {sceneInfo.caption}
              </p>
            </div>
            <span className="hidden sm:inline font-mono text-[10.5px] text-zinc-400">
              Keep scrolling ↓
            </span>
          </div>

          {/* Animated Motion-Graphics Canvas Stage */}
          <div className="relative h-[300px] sm:h-[360px] w-full overflow-hidden bg-gradient-to-b from-[#0E1624] via-[#0B111B] to-[#080C12]">
            {/* Parallax polka-dot / starfield cartoon backdrop */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-30"
              style={{
                backgroundImage:
                  'radial-gradient(circle, rgba(233,170,75,0.35) 1.4px, transparent 1.4px)',
                backgroundSize: '34px 34px',
              }}
            />

            {/* Floating cartoon ambient clouds / gears */}
            <motion.div
              aria-hidden="true"
              animate={prefersReduced ? undefined : { rotate: 360 }}
              transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
              className="pointer-events-none absolute -top-12 -right-12 w-40 h-40 rounded-full border-[10px] border-dashed border-[#E9AA4B]/12"
            />
            <motion.div
              aria-hidden="true"
              animate={prefersReduced ? undefined : { rotate: -360 }}
              transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
              className="pointer-events-none absolute -bottom-16 -left-12 w-48 h-48 rounded-full border-[8px] border-dashed border-[#14C99A]/12"
            />

            {/* Floor Breadboard Platform */}
            <div
              aria-hidden="true"
              className="absolute bottom-8 inset-x-6 sm:inset-x-12 h-14 rounded-2xl bg-[#EFE9DA] border-[3px] border-[#06080C] shadow-[0_8px_0_#C9C0AA] flex items-center justify-around px-6 overflow-hidden"
            >
              <div className="absolute top-1.5 inset-x-4 h-[3px] rounded-full bg-red-500/80" />
              <div className="absolute bottom-1.5 inset-x-4 h-[3px] rounded-full bg-blue-500/80" />
              {Array.from({ length: 20 }).map((_, i) => (
                <div key={i} className="hidden sm:flex flex-col gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-[1px] bg-[#2D3138]/75" />
                  <span className="w-1.5 h-1.5 rounded-[1px] bg-[#2D3138]/75" />
                  <span className="w-1.5 h-1.5 rounded-[1px] bg-[#2D3138]/75" />
                </div>
              ))}
            </div>

            {/* Scene SVG Layer: Wires, Electron Bead, Starbursts */}
            <svg
              viewBox="0 0 800 340"
              className="absolute inset-0 w-full h-full pointer-events-none"
              preserveAspectRatio="xMidYMid meet"
            >
              {/* Animated copper route connecting Uno -> Resistor -> LED */}
              <motion.path
                d="M 215 215 H 320 V 185 H 415 V 215 H 555"
                fill="none"
                stroke="#E9AA4B"
                strokeWidth="7"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={prefersReduced ? undefined : { pathLength: wireDraw }}
              />
              <motion.path
                d="M 215 215 H 320 V 185 H 415 V 215 H 555"
                fill="none"
                stroke="#FEF3C7"
                strokeWidth="2.5"
                strokeDasharray="10 14"
                className="animate-wire-flow"
                style={prefersReduced ? undefined : { opacity: wireDraw }}
              />

              {/* Surfing electron dot */}
              <motion.g style={{ opacity: prefersReduced ? 0 : beadOpacity }}>
                <motion.circle
                  cx={beadX}
                  cy="215"
                  r="11"
                  fill="#14C99A"
                  stroke="#06080C"
                  strokeWidth="2.5"
                />
                <motion.circle cx={beadX} cy="215" r="4" fill="#FFFFFF" />
              </motion.g>

              {/* Comic starburst lines on character drop */}
              <motion.g style={{ opacity: prefersReduced ? 0 : burstOpacity }}>
                <line x1="148" y1="108" x2="128" y2="88" stroke="#E9AA4B" strokeWidth="4.5" strokeLinecap="round" />
                <line x1="186" y1="98" x2="186" y2="74" stroke="#14C99A" strokeWidth="4.5" strokeLinecap="round" />
                <line x1="224" y1="110" x2="246" y2="92" stroke="#F48C72" strokeWidth="4.5" strokeLinecap="round" />
                <text
                  x="186"
                  y="64"
                  textAnchor="middle"
                  fill="#FFE48F"
                  stroke="#06080C"
                  strokeWidth="5"
                  paintOrder="stroke fill"
                  fontSize="24"
                  fontFamily="Space Grotesk, sans-serif"
                  fontWeight="700"
                >
                  SNAP!
                </text>
              </motion.g>
            </svg>

            {/* Character Cast Layer Positioned on the Breadboard */}
            <div className="absolute inset-x-0 bottom-[66px] flex items-end justify-center gap-6 sm:gap-14 px-4">
              {/* UNO BUDDY */}
              <motion.div
                style={prefersReduced ? undefined : { y: unoDropY, scale: unoScale }}
                className="relative flex flex-col items-center"
              >
                <UnoBuddySvg className="w-24 sm:w-32 h-20 sm:h-28 drop-shadow-[0_12px_18px_rgba(0,0,0,0.45)]" />
              </motion.div>

              {/* RESISTOR PAL (slides in during ERC patrol!) */}
              <motion.div
                style={prefersReduced ? undefined : { y: resDropY, x: fixResistorX }}
                className="relative flex flex-col items-center z-10"
              >
                <motion.div
                  style={{ opacity: prefersReduced ? 0 : warnBadgeOpacity }}
                  className="pointer-events-none absolute -top-9 px-2.5 py-1 rounded-full bg-red-500 text-white font-mono text-[10px] font-bold shadow-lg whitespace-nowrap"
                >
                  WHOA! ADD 220Ω!
                </motion.div>
                <ResistorPalSvg className="w-24 sm:w-32 h-18 sm:h-24 drop-shadow-[0_10px_14px_rgba(0,0,0,0.4)]" />
              </motion.div>

              {/* LED SPARK */}
              <motion.div
                style={prefersReduced ? undefined : { y: ledDropY }}
                className="relative flex flex-col items-center"
              >
                <motion.div
                  style={{ opacity: prefersReduced ? 1 : safeBadgeOpacity }}
                  className="pointer-events-none absolute -top-9 px-2.5 py-1 rounded-full bg-[#14C99A] text-[#04130F] font-mono text-[10px] font-bold shadow-lg whitespace-nowrap"
                >
                  SAFE! 13.6 mA ✓
                </motion.div>
                <LedSparkSvg className="w-16 sm:w-22 h-24 sm:h-30 drop-shadow-[0_12px_20px_rgba(20,201,154,0.35)]" />
              </motion.div>
            </div>

            {/* Scene 3: ERC Shield Bot flies in */}
            <motion.div
              style={
                prefersReduced
                  ? { opacity: 0 }
                  : { scale: shieldScale, opacity: shieldOpacity }
              }
              className="pointer-events-none absolute top-10 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center"
            >
              <ErcShieldBotSvg className="w-20 h-20 drop-shadow-[0_10px_24px_rgba(20,201,154,0.45)]" />
              <span className="mt-1 px-2.5 py-0.5 rounded-full bg-[#14C99A]/20 border border-[#14C99A]/50 text-[#14C99A] font-mono text-[10px] font-bold">
                ERC GUARD
              </span>
            </motion.div>

            {/* Scene 4: .HEX Rocket blasts off! */}
            <motion.div
              style={
                prefersReduced
                  ? { opacity: 0 }
                  : { y: rocketY, opacity: rocketOpacity }
              }
              className="pointer-events-none absolute bottom-16 right-8 sm:right-16 z-20 flex flex-col items-center"
            >
              <div className="px-3.5 py-2.5 rounded-t-full rounded-b-lg bg-[#E9AA4B] border-[3px] border-[#06080C] shadow-xl text-center">
                <div className="font-mono text-[11px] font-bold text-[#0B0D12]">
                  .HEX
                </div>
                <div className="font-mono text-[8.5px] font-bold text-[#0B0D12]/80">
                  READY!
                </div>
              </div>
              <motion.div
                style={prefersReduced ? undefined : { scaleY: rocketFlameScale }}
                className="w-5 h-9 rounded-b-full bg-gradient-to-b from-[#FEF3C7] via-[#F48C72] to-transparent origin-top"
              />
              <motion.div
                style={prefersReduced ? undefined : { scale: smokeScale }}
                className="w-12 h-3 rounded-full bg-white/30 blur-[2px]"
              />
            </motion.div>
          </div>

          {/* Clickable / Scroll-Synced Chapter Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-white/[0.08] bg-[#0E131D]">
            {SCENES.map((s) => {
              const active = activeScene === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setActiveScene(s.id);
                    const el = trackRef.current;
                    if (!el) return;
                    const offsets = [0.16, 0.42, 0.66, 0.92];
                    const rect = el.getBoundingClientRect();
                    const top = window.scrollY + rect.top - 72;
                    const scrollable = Math.max(0, el.offsetHeight - window.innerHeight + 120);
                    window.scrollTo({ top: top + scrollable * offsets[s.id], behavior: 'smooth' });
                  }}
                  className={`px-3 py-3 text-left transition-colors border-r last:border-r-0 border-white/[0.06] cursor-pointer ${
                    active ? 'bg-[#E9AA4B]/14' : 'hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-center gap-2 font-mono text-[10.5px]">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        active ? 'bg-[#E9AA4B]' : 'bg-white/20'
                      }`}
                    />
                    <span className={active ? 'text-[#E9AA4B] font-bold' : 'text-zinc-400'}>
                      {s.num}
                    </span>
                    <span className={active ? 'text-white font-semibold' : 'text-zinc-400'}>
                      {s.label}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
