import React from 'react';
import { COMPONENT_MAP } from '../data/componentsCatalog';
import { ComponentRuntimeState } from '../types/circuit';
import { BOT_ROWS, BREADBOARD_GEOMETRIES, BreadboardVariant, TOP_ROWS } from '../utils/breadboard';
import { formatOhms, getDisplayedComponentValue } from '../utils/componentValues';

interface ComponentSvgProps {
  type: string;
  props?: Record<string, string | number | boolean>;
  runtime?: ComponentRuntimeState;
  interactive?: boolean;
  onPropChange?: (patch: Record<string, string | number | boolean>) => void;
}

const RESISTOR_DIGIT_COLORS = [
  '#111827',
  '#92400E',
  '#DC2626',
  '#EA580C',
  '#EAB308',
  '#16A34A',
  '#2563EB',
  '#9333EA',
  '#6B7280',
  '#F8FAFC',
];

function getResistorBands(ohms: number): [string, string, string] {
  const safe = Math.max(10, Math.round(ohms || 220));
  const str = String(safe);
  const d1 = Number(str[0]) || 2;
  const d2 = Number(str[1]) || 2;
  const mult = Math.max(0, Math.min(6, str.length - 2));
  return [RESISTOR_DIGIT_COLORS[d1], RESISTOR_DIGIT_COLORS[d2], RESISTOR_DIGIT_COLORS[mult]];
}

export const ComponentSvg: React.FC<ComponentSvgProps> = ({
  type,
  props = {},
  runtime,
  interactive = false,
  onPropChange,
}) => {
  const def = COMPONENT_MAP[type];
  if (!def) return null;

  // =========================================================================
  // UNIFIED PRECISION JEDEC DIP IC PACKAGE RENDERER (ALL 18+ DIP ICs)
  // =========================================================================
  if (def.dipIcSpec) {
    const { marking, sublabel, accentColor = '#F59E0B' } = def.dipIcSpec;
    const w = def.width;
    const h = def.height;
    const powered = Boolean(runtime?.powerOn);
    const bodyX = 8;
    const bodyY = 14;
    const bodyW = w - 16;
    const bodyH = h - 28;

    const liveValue = getDisplayedComponentValue(def, props);
    const bottomText = liveValue || sublabel;

    return (
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="select-none overflow-visible">
        {/* Gull-Wing Brushed Silver IC Pins */}
        {def.pins.map((p) => {
          const isTop = p.y < h / 2;
          return (
            <g key={p.id}>
              <rect
                x={p.x - 3}
                y={isTop ? 3 : bodyY + bodyH - 1}
                width="6"
                height="12"
                rx="1"
                fill="#CBD5E1"
                stroke="#64748B"
                strokeWidth="0.7"
              />
              <rect x={p.x - 1.5} y={isTop ? 5 : h - 9} width="3" height="4" fill="#F8FAFC" opacity="0.6" />
            </g>
          );
        })}

        {/* Matte Black Epoxy DIP Body */}
        <rect
          x={bodyX}
          y={bodyY}
          width={bodyW}
          height={bodyH}
          rx="3"
          fill="#16181D"
          stroke={powered ? accentColor : '#3A4150'}
          strokeWidth={powered ? '1.6' : '1.3'}
        />
        {/* Subtle top bevel */}
        <rect
          x={bodyX + 2}
          y={bodyY + 2}
          width={bodyW - 4}
          height={bodyH - 4}
          rx="2"
          fill="#1E222A"
          opacity="0.55"
        />

        {/* JEDEC Pin-1 Orientation Notch (Left Edge) */}
        <path
          d={`M ${bodyX} ${h / 2 - 7} A 7 7 0 0 1 ${bodyX} ${h / 2 + 7} Z`}
          fill="#0B0D11"
          stroke="#3A4150"
          strokeWidth="1"
        />

        {/* Pin-1 Laser Dot */}
        <circle cx={bodyX + 10} cy={bodyY + bodyH - 9} r="2.2" fill={powered ? accentColor : '#94A3B8'} />

        {/* Laser-Etched Part Number & Function / Live Value */}
        <text
          x={w / 2 + 3}
          y={h / 2 - 2}
          fill="#F1F5F9"
          fontSize="10.5"
          fontWeight="700"
          fontFamily="JetBrains Mono, monospace"
          textAnchor="middle"
          letterSpacing="0.4"
        >
          {marking}
        </text>
        <text
          x={w / 2 + 3}
          y={h / 2 + 10}
          fill={liveValue ? '#FDE68A' : accentColor}
          fontSize="6.5"
          fontWeight="600"
          fontFamily="JetBrains Mono, monospace"
          textAnchor="middle"
          letterSpacing="0.6"
        >
          {bottomText.slice(0, 16)}
        </text>

        {/* Subtle Silkscreen Pin Short Labels */}
        <g fill="#94A3B8" fontSize="5" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
          {def.pins.map((p) => {
            const isTop = p.y < h / 2;
            const short = p.id.slice(0, 4);
            return (
              <text key={p.id} x={p.x} y={isTop ? bodyY + 8 : bodyY + bodyH - 3.5}>
                {short}
              </text>
            );
          })}
        </g>
      </svg>
    );
  }

  // =========================================================================
  // UNIFIED PARAMETRIC HARDWARE PACKAGE RENDERER (EXTENDED 200-PART CATALOG)
  // =========================================================================
  if (def.packageSpec) {
    const spec = def.packageSpec;
    const w = def.width;
    const h = def.height;
    const pcbColor = spec.pcbColor || '#1E293B';
    const accent = spec.accentColor || '#F59E0B';
    const badge = spec.badgeText || def.shortName;
    const liveVal = getDisplayedComponentValue(def, props);
    const secondary = (liveVal || spec.sublabel || def.partNumber || '').slice(0, 16);
    const powered = Boolean(runtime?.powerOn);

    // Helper to draw leads from body center to every pin
    const renderPinLeads = () =>
      def.pins.map((p) => {
        const edgeX = p.x <= 12 ? p.x + 8 : p.x >= w - 12 ? p.x - 8 : p.x;
        const edgeY = p.y <= 12 ? p.y + 10 : p.y >= h - 12 ? p.y - 10 : p.y;
        return (
          <g key={p.id}>
            <line
              x1={p.x}
              y1={p.y}
              x2={edgeX}
              y2={edgeY}
              stroke="#CBD5E1"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <circle cx={p.x} cy={p.y} r="2.2" fill="#EAB308" stroke="#854D0E" strokeWidth="0.6" />
          </g>
        );
      });

    if (spec.style === 'board') {
      return (
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="select-none overflow-visible">
          {/* PCB Substrate */}
          <rect
            x="4"
            y="4"
            width={w - 8}
            height={h - 8}
            rx="5"
            fill={pcbColor}
            stroke={powered ? accent : '#334155'}
            strokeWidth={powered ? '1.8' : '1.4'}
          />
          {/* Corner Mounting Holes */}
          {[
            [11, 11],
            [w - 11, 11],
            [11, h - 11],
            [w - 11, h - 11],
          ].map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r="2.8" fill="#0B0E14" stroke="#EAB308" strokeWidth="1" />
          ))}
          {/* USB Connector */}
          <rect x="0" y={h / 2 - 12} width="16" height="24" rx="2" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.2" />
          <rect x="2" y={h / 2 - 8} width="10" height="16" rx="1" fill="#94A3B8" opacity="0.55" />
          {/* Header Strips */}
          <rect x="22" y="5" width={w - 36} height="10" rx="1.5" fill="#111827" opacity="0.88" />
          <rect x="22" y={h - 15} width={w - 36} height="10" rx="1.5" fill="#111827" opacity="0.88" />
          {/* Main QFN/LQFP Microcontroller Package */}
          <rect
            x={w / 2 - 18}
            y={h / 2 - 16}
            width="36"
            height="32"
            rx="2.5"
            fill="#14171F"
            stroke="#475569"
            strokeWidth="1.1"
          />
          <circle cx={w / 2 - 12} cy={h / 2 - 10} r="1.6" fill={accent} />
          {/* Power & Status LEDs */}
          <circle cx={w - 18} cy={h / 2 - 7} r="2.5" fill={powered ? '#22C55E' : '#14532D'} />
          <circle cx={w - 18} cy={h / 2 + 7} r="2.5" fill={runtime?.builtinLed ? '#F59E0B' : '#451A03'} />
          {/* Silkscreen Labels */}
          <text
            x={w / 2 + 6}
            y={h / 2 - 19}
            fill="#F8FAFC"
            fontSize="8.5"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
            textAnchor="middle"
          >
            {badge}
          </text>
          <text
            x={w / 2 + 6}
            y={h / 2 + 25}
            fill={liveVal ? '#FDE68A' : accent}
            fontSize="6.5"
            fontWeight="600"
            fontFamily="JetBrains Mono, monospace"
            textAnchor="middle"
          >
            {secondary}
          </text>
          {/* Pin Silkscreen */}
          <g fill="#CBD5E1" fontSize="4.8" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
            {def.pins.map((p) => {
              const isTop = p.y < h / 2;
              return (
                <text key={p.id} x={p.x} y={isTop ? 22 : h - 18}>
                  {p.id.slice(0, 4)}
                </text>
              );
            })}
          </g>
        </svg>
      );
    }

    if (spec.style === 'to220') {
      return (
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="select-none overflow-visible">
          {renderPinLeads()}
          {/* Aluminum Heatsink Tab */}
          <rect x={w / 2 - 19} y="4" width="38" height="16" rx="2" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.2" />
          <circle cx={w / 2} cy="12" r="4.2" fill="#0F172A" stroke="#475569" strokeWidth="1" />
          {/* Matte Epoxy Package */}
          <rect
            x={w / 2 - 20}
            y="18"
            width="40"
            height={Math.max(28, h - 38)}
            rx="2.5"
            fill="#181A20"
            stroke={powered ? accent : '#3F4756'}
            strokeWidth="1.4"
          />
          <text
            x={w / 2}
            y="32"
            fill="#F8FAFC"
            fontSize="7.5"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
            textAnchor="middle"
          >
            {badge.slice(0, 9)}
          </text>
          <text
            x={w / 2}
            y="43"
            fill={liveVal ? '#FDE68A' : accent}
            fontSize="6"
            fontWeight="600"
            fontFamily="JetBrains Mono, monospace"
            textAnchor="middle"
          >
            {secondary.slice(0, 10)}
          </text>
        </svg>
      );
    }

    if (spec.style === 'to92') {
      return (
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="select-none overflow-visible">
          {renderPinLeads()}
          {/* Curved TO-92 Black Epoxy D-Body */}
          <path
            d={`M ${w / 2 - 16} 26 C ${w / 2 - 16} 8, ${w / 2 + 16} 8, ${w / 2 + 16} 26 V 38 H ${w / 2 - 16} Z`}
            fill="#181A20"
            stroke={powered ? accent : '#475569'}
            strokeWidth="1.4"
          />
          <text
            x={w / 2}
            y="24"
            fill="#F8FAFC"
            fontSize="6.5"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
            textAnchor="middle"
          >
            {badge.slice(0, 8)}
          </text>
          <text
            x={w / 2}
            y="34"
            fill={liveVal ? '#FDE68A' : accent}
            fontSize="5.6"
            fontWeight="600"
            fontFamily="JetBrains Mono, monospace"
            textAnchor="middle"
          >
            {secondary.slice(0, 9)}
          </text>
        </svg>
      );
    }

    if (spec.style === 'axial') {
      const p1 = def.pins[0];
      const p2 = def.pins[1];
      return (
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="select-none overflow-visible">
          {p1 && p2 && (
            <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#CBD5E1" strokeWidth="2.4" />
          )}
          {spec.bodyShape === 'glass' ? (
            <g>
              <rect x="20" y={h / 2 - 7} width={w - 40} height="14" rx="4" fill="#FEF3C7" fillOpacity="0.3" stroke="#94A3B8" strokeWidth="1.2" />
              <rect x="20" y={h / 2 - 7} width="8" height="14" rx="2" fill="#CBD5E1" stroke="#64748B" strokeWidth="0.9" />
              <rect x={w - 28} y={h / 2 - 7} width="8" height="14" rx="2" fill="#CBD5E1" stroke="#64748B" strokeWidth="0.9" />
              <line x1="28" y1={h / 2} x2={w - 28} y2={h / 2} stroke={accent} strokeWidth="1.5" />
            </g>
          ) : (
            <g>
              <rect x="22" y={h / 2 - 7} width={w - 44} height="14" rx="3" fill={pcbColor} stroke="#475569" strokeWidth="1.2" />
              <rect x={w - 30} y={h / 2 - 7} width="5" height="14" fill={accent} />
            </g>
          )}
          <text
            x={w / 2}
            y={h - 2}
            fill={liveVal ? '#FDE68A' : '#CBD5E1'}
            fontSize="6.5"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
            textAnchor="middle"
          >
            {liveVal || badge}
          </text>
        </svg>
      );
    }

    if (spec.style === 'bridge') {
      return (
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="select-none overflow-visible">
          {renderPinLeads()}
          <rect x="10" y="12" width={w - 20} height={h - 24} rx="4" fill="#16181D" stroke="#475569" strokeWidth="1.4" />
          <text x="20" y="24" fill="#94A3B8" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono, monospace">~</text>
          <text x={w - 24} y="24" fill="#94A3B8" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono, monospace">~</text>
          <text x="20" y={h - 16} fill="#EF4444" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono, monospace">+</text>
          <text x={w - 24} y={h - 16} fill="#60A5FA" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono, monospace">-</text>
          <text x={w / 2} y={h / 2 + 1} fill="#F8FAFC" fontSize="7.5" fontWeight="700" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
            {badge}
          </text>
          <text x={w / 2} y={h / 2 + 11} fill={liveVal ? '#FDE68A' : accent} fontSize="5.8" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
            {secondary}
          </text>
        </svg>
      );
    }

    if (spec.style === 'display') {
      const isPaper = type === 'epaper-29';
      return (
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="select-none overflow-visible">
          {renderPinLeads()}
          <rect x="4" y="4" width={w - 8} height={h - 12} rx="5" fill={pcbColor} stroke="#475569" strokeWidth="1.5" />
          <rect
            x="10"
            y="10"
            width={w - 20}
            height={h - 28}
            rx="3"
            fill={isPaper ? '#E2E8F0' : '#090D16'}
            stroke="#334155"
            strokeWidth="1.2"
          />
          <text
            x={w / 2}
            y={h / 2 - 4}
            fill={isPaper ? '#0F172A' : accent}
            fontSize="8.5"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
            textAnchor="middle"
          >
            {(runtime?.displayText || badge).slice(0, 14)}
          </text>
          <text
            x={w / 2}
            y={h / 2 + 8}
            fill={isPaper ? '#334155' : liveVal ? '#FDE68A' : '#94A3B8'}
            fontSize="6.5"
            fontWeight="600"
            fontFamily="JetBrains Mono, monospace"
            textAnchor="middle"
          >
            {(runtime?.displayLine2 || secondary).slice(0, 16)}
          </text>
        </svg>
      );
    }

    if (spec.style === 'radial' || spec.style === 'actuator') {
      const bodyH = Math.max(26, h - 18);
      const isRound = spec.bodyShape === 'round' || spec.bodyShape === 'disc';
      return (
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="select-none overflow-visible">
          {renderPinLeads()}
          {isRound ? (
            <>
              <circle
                cx={w / 2}
                cy={bodyH / 2 + 4}
                r={Math.min(w, bodyH) / 2 - 4}
                fill={pcbColor}
                stroke={powered ? accent : '#475569'}
                strokeWidth="1.6"
              />
              <circle
                cx={w / 2}
                cy={bodyH / 2 + 4}
                r={Math.min(w, bodyH) / 2 - 10}
                fill="none"
                stroke={accent}
                strokeWidth="1.2"
                strokeDasharray={type === 'neopixel-ring-16' ? '3 3' : undefined}
                opacity="0.75"
              />
            </>
          ) : (
            <rect
              x="8"
              y="6"
              width={w - 16}
              height={bodyH}
              rx={spec.bodyShape === 'can' ? '12' : '5'}
              fill={pcbColor}
              stroke={powered ? accent : '#475569'}
              strokeWidth="1.5"
            />
          )}
          <text
            x={w / 2}
            y={bodyH / 2 + 3}
            fill="#F8FAFC"
            fontSize="7.5"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
            textAnchor="middle"
          >
            {badge.slice(0, 12)}
          </text>
          <text
            x={w / 2}
            y={bodyH / 2 + 13}
            fill={liveVal ? '#FDE68A' : accent}
            fontSize="6"
            fontWeight="600"
            fontFamily="JetBrains Mono, monospace"
            textAnchor="middle"
          >
            {secondary.slice(0, 13)}
          </text>
        </svg>
      );
    }

    // Default 'module' / 'connector' precision breakout PCB
    return (
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="select-none overflow-visible">
        {renderPinLeads()}
        <rect
          x="5"
          y="5"
          width={w - 10}
          height={h - 14}
          rx="4.5"
          fill={pcbColor}
          stroke={powered ? accent : '#475569'}
          strokeWidth="1.4"
        />
        <circle cx="11" cy="11" r="2.2" fill="#0B0E14" stroke="#EAB308" strokeWidth="0.9" />
        <circle cx={w - 11} cy="11" r="2.2" fill="#0B0E14" stroke="#EAB308" strokeWidth="0.9" />
        {/* On-board sensor / RF shield / IC */}
        {spec.bodyShape === 'can' ? (
          <rect
            x={w / 2 - 15}
            y="11"
            width="30"
            height="18"
            rx="2"
            fill="#CBD5E1"
            stroke="#64748B"
            strokeWidth="1"
          />
        ) : spec.bodyShape === 'round' ? (
          <circle cx={w / 2} cy="20" r="8" fill="#0F172A" stroke={accent} strokeWidth="1.4" />
        ) : (
          <rect
            x={w / 2 - 10}
            y="12"
            width="20"
            height="15"
            rx="2"
            fill="#111827"
            stroke="#475569"
            strokeWidth="1"
          />
        )}
        <text
          x={w / 2}
          y={h - 24}
          fill="#F8FAFC"
          fontSize="7.5"
          fontWeight="700"
          fontFamily="JetBrains Mono, monospace"
          textAnchor="middle"
        >
          {badge.slice(0, 13)}
        </text>
        <text
          x={w / 2}
          y={h - 14}
          fill={liveVal ? '#FDE68A' : accent}
          fontSize="6"
          fontWeight="600"
          fontFamily="JetBrains Mono, monospace"
          textAnchor="middle"
        >
          {secondary}
        </text>
      </svg>
    );
  }

  switch (type) {
    // =========================================================================
    // MICROCONTROLLER BOARDS
    // =========================================================================
    case 'arduino-uno': {
      const powerOn = Boolean(runtime?.powerOn);
      const builtinOn = Boolean(runtime?.builtinLed);
      const txOn = Boolean(runtime?.txBlink);
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 280 204" className="select-none overflow-visible">
          <path
            d="M 16 4 H 264 L 274 14 V 52 L 280 60 V 176 L 272 184 V 196 L 264 200 H 16 V 4 Z"
            fill="#14638A"
            stroke="#0E4460"
            strokeWidth="2"
          />
          <rect x="0" y="34" width="44" height="36" rx="2" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.5" />
          <rect x="2" y="39" width="38" height="26" fill="#94A3B8" opacity="0.4" />
          <rect x="2" y="148" width="46" height="34" rx="2" fill="#18181B" stroke="#09090B" strokeWidth="1.5" />
          <rect x="26" y="10" width="22" height="16" rx="2" fill="#E2E8F0" stroke="#64748B" strokeWidth="1" />
          <circle cx="37" cy="18" r="4.5" fill="#DC2626" />
          <g fill="#334155" stroke="#94A3B8" strokeWidth="0.8">
            <rect x="70" y="14" width="18" height="12" rx="1" />
            {[74, 79, 84].map((x) => (
              <React.Fragment key={x}>
                <circle cx={x} cy="17.5" r="1.4" fill="#FDE047" />
                <circle cx={x} cy="22.5" r="1.4" fill="#FDE047" />
              </React.Fragment>
            ))}
          </g>
          <rect x="106" y="6" width="84" height="12" rx="1.5" fill="#18181B" />
          <rect x="194" y="6" width="72" height="12" rx="1.5" fill="#18181B" />
          <rect x="118" y="186" width="60" height="12" rx="1.5" fill="#18181B" />
          <rect x="190" y="186" width="72" height="12" rx="1.5" fill="#18181B" />
          <g fill="#E0F2FE" fontSize="6.5" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
            <text x="112" y="27">GND</text>
            <text x="124" y="27">13</text>
            <text x="136" y="27">12</text>
            <text x="148" y="27">11</text>
            <text x="160" y="27">10</text>
            <text x="172" y="27">9</text>
            <text x="184" y="27">8</text>
            <text x="200" y="27">7</text>
            <text x="212" y="27">6</text>
            <text x="224" y="27">5</text>
            <text x="236" y="27">4</text>
            <text x="248" y="27">3</text>
            <text x="260" y="27">2</text>
            <text x="188" y="38" fontSize="7" fontWeight="600">DIGITAL (PWM ~)</text>
            <text x="124" y="181">3V3</text>
            <text x="136" y="181">5V</text>
            <text x="148" y="181">GND</text>
            <text x="160" y="181">GND</text>
            <text x="172" y="181">VIN</text>
            <text x="196" y="181">A0</text>
            <text x="208" y="181">A1</text>
            <text x="220" y="181">A2</text>
            <text x="232" y="181">A3</text>
            <text x="244" y="181">A4</text>
            <text x="256" y="181">A5</text>
            <text x="148" y="170" fontSize="6.5" fontWeight="600">POWER</text>
            <text x="226" y="170" fontSize="6.5" fontWeight="600">ANALOG IN</text>
          </g>
          <g transform="translate(116, 56)">
            <circle cx="14" cy="14" r="11" fill="none" stroke="#FFFFFF" strokeWidth="3.5" />
            <circle cx="34" cy="14" r="11" fill="none" stroke="#FFFFFF" strokeWidth="3.5" />
            <path d="M 10 14 H 18 M 30 14 H 38 M 34 10 V 18" stroke="#FFFFFF" strokeWidth="2.2" />
            <text x="24" y="37" fill="#FFFFFF" fontSize="9" fontWeight="700" textAnchor="middle" letterSpacing="1.2">
              ARDUINO
            </text>
          </g>
          <rect x="176" y="59" width="46" height="22" rx="4" fill="none" stroke="#E0F2FE" strokeWidth="1.5" />
          <text x="199" y="74" fill="#FFFFFF" fontSize="13" fontWeight="700" textAnchor="middle">UNO</text>
          <g fontSize="6.5" fill="#E0F2FE" fontFamily="JetBrains Mono, monospace">
            <text x="236" y="73">ON</text>
            <rect x="225" y="67" width="8" height="5" rx="1" fill={powerOn ? '#22C55E' : '#14532D'} style={powerOn ? { filter: 'drop-shadow(0 0 5px #22C55E)' } : undefined} />
            <text x="86" y="54">L</text>
            <rect x="95" y="48" width="8" height="5" rx="1" fill={builtinOn ? '#F59E0B' : '#451A03'} style={builtinOn ? { filter: 'drop-shadow(0 0 5px #F59E0B)' } : undefined} />
            <text x="82" y="68">TX</text>
            <rect x="95" y="62" width="8" height="5" rx="1" fill={txOn ? '#F59E0B' : '#451A03'} style={txOn ? { filter: 'drop-shadow(0 0 4px #F59E0B)' } : undefined} />
          </g>
          <g transform="translate(116, 114)">
            <rect x="0" y="0" width="136" height="36" rx="2" fill="#181B22" stroke="#090B0E" strokeWidth="1.5" />
            <path d="M 0 13 A 5 5 0 0 1 0 23" fill="#090B0E" />
            <text x="68" y="21" fill="#94A3B8" fontSize="8" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
              ATMEGA328P-PU
            </text>
            {Array.from({ length: 14 }).map((_, i) => (
              <React.Fragment key={i}>
                <rect x={6 + i * 9.3} y="-3" width="4" height="3" fill="#CBD5E1" />
                <rect x={6 + i * 9.3} y="36" width="4" height="3" fill="#CBD5E1" />
              </React.Fragment>
            ))}
          </g>
          <circle cx="78" cy="186" r="5" fill="#0F172A" stroke="#F59E0B" strokeWidth="1.5" />
          <circle cx="264" cy="96" r="5" fill="#0F172A" stroke="#F59E0B" strokeWidth="1.5" />
        </svg>
      );
    }

    case 'arduino-nano': {
      const powerOn = Boolean(runtime?.powerOn);
      const builtinOn = Boolean(runtime?.builtinLed);
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 224 92" className="select-none overflow-visible">
          <rect x="10" y="4" width="210" height="84" rx="4" fill="#14638A" stroke="#0E4460" strokeWidth="1.8" />
          <rect x="0" y="28" width="24" height="36" rx="2" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.4" />
          <g transform="translate(106, 46) rotate(45)">
            <rect x="-15" y="-15" width="30" height="30" rx="2" fill="#181B22" stroke="#64748B" strokeWidth="1" />
          </g>
          <rect x="150" y="38" width="16" height="16" rx="2" fill="#E2E8F0" />
          <circle cx="158" cy="46" r="4" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1" />
          <text x="58" y="50" fill="#FFFFFF" fontSize="9.5" fontWeight="700" textAnchor="middle">NANO</text>
          <rect x="44" y="26" width="7" height="4" rx="1" fill={powerOn ? '#22C55E' : '#14532D'} />
          <rect x="44" y="62" width="7" height="4" rx="1" fill={builtinOn ? '#F59E0B' : '#451A03'} />
        </svg>
      );
    }

    case 'esp32-devkit':
    case 'esp32-s3': {
      const isS3 = type === 'esp32-s3';
      const powerOn = Boolean(runtime?.powerOn);
      const builtinOn = Boolean(runtime?.builtinLed);
      return (
        <svg width={def.width} height={def.height} viewBox={`0 0 ${def.width} 144`} className="select-none overflow-visible">
          <rect x="8" y="2" width={def.width - 16} height="140" rx="8" fill="#161920" stroke="#334155" strokeWidth="2" />
          <rect x="0" y="54" width="22" height="36" rx="2" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.5" />
          <rect x="26" y="34" width="16" height="12" rx="2" fill="#E2E8F0" />
          <circle cx="34" cy="40" r="3" fill="#475569" />
          <rect x="26" y="98" width="16" height="12" rx="2" fill="#E2E8F0" />
          <circle cx="34" cy="104" r="3" fill="#475569" />
          <rect x="64" y="56" width="28" height="28" rx="2" fill="#0B0E14" stroke="#475569" strokeWidth="1" />
          <rect x="134" y="28" width="84" height="88" rx="3" fill={isS3 ? '#CBD5E1' : '#232833'} stroke="#64748B" strokeWidth="1.5" />
          <text x="176" y="56" fill={isS3 ? '#0F172A' : '#F8FAFC'} fontSize="11" fontWeight="700" textAnchor="middle">
            {isS3 ? 'ESP32-S3' : 'ESP32'}
          </text>
          <text x="176" y="70" fill={isS3 ? '#475569' : '#94A3B8'} fontSize="7" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
            {isS3 ? 'WROOM-1' : 'WROOM-32'}
          </text>
          <g stroke={isS3 ? '#0284C7' : '#EF4444'} strokeWidth="2" fill="none" strokeLinecap="round">
            <path d="M 164 88 A 16 16 0 0 1 188 88" />
            <path d="M 169 94 A 10 10 0 0 1 183 94" />
            <circle cx="176" cy="100" r="2" fill={isS3 ? '#0284C7' : '#EF4444'} stroke="none" />
          </g>
          <path
            d="M 224 34 H 244 V 46 H 228 V 58 H 244 V 70 H 228 V 82 H 244 V 94 H 228 V 106 H 244"
            fill="none"
            stroke="#EAB308"
            strokeWidth="2.5"
          />
          <rect x="104" y="48" width="8" height="5" rx="1" fill={powerOn ? '#EF4444' : '#450A0A'} />
          <rect x="104" y="88" width="8" height="5" rx="1" fill={builtinOn ? '#14B8A6' : '#134E4A'} />
          <g fill="#CBD5E1" fontSize="5.8" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
            {def.pins.map((p) => (
              <text key={p.id} x={p.x} y={p.y < 50 ? 25 : 123}>
                {p.id.replace(/GND\d/, 'GND')}
              </text>
            ))}
          </g>
        </svg>
      );
    }

    case 'rpi-pico-w':
    case 'rpi-pico-2w': {
      const isV2 = type === 'rpi-pico-2w';
      const builtinOn = Boolean(runtime?.builtinLed);
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 268 118" className="select-none overflow-visible">
          <rect x="10" y="4" width="252" height="110" rx="5" fill={isV2 ? '#0B6334' : '#0F7A3E'} stroke="#084724" strokeWidth="2" />
          <rect x="0" y="42" width="24" height="34" rx="2" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.5" />
          <rect x="52" y="68" width="20" height="16" rx="3" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1" />
          <text x="62" y="93" fill="#DCFCE7" fontSize="6" fontFamily="JetBrains Mono, monospace" textAnchor="middle">BOOTSEL</text>
          <rect x="106" y="40" width="38" height="38" rx="2" fill="#181B22" stroke="#090B0E" strokeWidth="1.5" />
          <text x="125" y="62" fill="#EAB308" fontSize="7" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
            {isV2 ? 'RP2350' : 'RP2040'}
          </text>
          <rect x="184" y="28" width="54" height="62" rx="3" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.5" />
          <text x="211" y="63" fill="#334155" fontSize="11" fontWeight="700" textAnchor="middle">Wi-Fi</text>
          <rect x="32" y="78" width="7" height="4" rx="1" fill={builtinOn ? '#4ADE80' : '#14532D'} />
          <text x="148" y="96" fill="#FFFFFF" fontSize="7.5" fontWeight="600" textAnchor="middle">
            {isV2 ? 'Raspberry Pi Pico 2W' : 'Raspberry Pi Pico W'}
          </text>
          <circle cx="24" cy="24" r="4.5" fill="#0F172A" stroke="#EAB308" strokeWidth="2" />
          <circle cx="24" cy="94" r="4.5" fill="#0F172A" stroke="#EAB308" strokeWidth="2" />
        </svg>
      );
    }

    case 'xiao-esp32c3': {
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 118 156" className="select-none overflow-visible">
          <rect x="6" y="14" width="106" height="136" rx="10" fill="#111318" stroke="#334155" strokeWidth="1.5" />
          <rect x="34" y="2" width="50" height="32" rx="4" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.5" />
          <rect x="22" y="48" width="74" height="80" rx="4" fill="#F8FAFC" />
          <text x="59" y="68" fill="#0F172A" fontSize="8.5" fontWeight="700" textAnchor="middle">seeed studio</text>
          <text x="59" y="84" fill="#334155" fontSize="7.5" fontFamily="JetBrains Mono, monospace" textAnchor="middle">XIAO-ESP32-C3</text>
          <text x="59" y="112" fill="#0F172A" fontSize="15" fontWeight="700" textAnchor="middle" letterSpacing="2">FC CE</text>
          {def.pins.map((p) => (
            <rect key={p.id} x={p.x - 6} y={p.y - 4} width="12" height="8" rx="3" fill="#EAB308" />
          ))}
        </svg>
      );
    }

    case 'stm32-nucleo': {
      const builtinOn = Boolean(runtime?.builtinLed);
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 248 186" className="select-none overflow-visible">
          <path d="M 8 4 H 236 L 244 12 V 174 L 236 182 H 8 V 4 Z" fill="#F1F5F9" stroke="#94A3B8" strokeWidth="2" />
          <line x1="68" y1="6" x2="68" y2="180" stroke="#94A3B8" strokeWidth="1.5" strokeDasharray="5 4" />
          <rect x="0" y="70" width="18" height="30" rx="2" fill="#CBD5E1" stroke="#64748B" strokeWidth="1" />
          <circle cx="96" cy="76" r="7" fill="#1E293B" />
          <circle cx="96" cy="112" r="7" fill="#2563EB" />
          <rect x="148" y="72" width="32" height="32" rx="2" fill="#1E293B" />
          <text x="196" y="78" fill="#0284C7" fontSize="13" fontWeight="700">ST</text>
          <text x="196" y="102" fill="#1E293B" fontSize="8" fontFamily="JetBrains Mono, monospace">NUCLEO</text>
          <text x="196" y="114" fill="#475569" fontSize="7.5" fontFamily="JetBrains Mono, monospace">C031C6</text>
          <rect x="118" y="42" width="8" height="5" rx="1" fill={builtinOn ? '#22C55E' : '#CBD5E1'} />
          <rect x="78" y="6" width="140" height="12" rx="1.5" fill="#1E293B" />
          <rect x="78" y="168" width="140" height="12" rx="1.5" fill="#1E293B" />
        </svg>
      );
    }

    case 'arduino-mega': {
      const powerOn = Boolean(runtime?.powerOn);
      const builtinOn = Boolean(runtime?.builtinLed);
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 312 196" className="select-none overflow-visible">
          <path d="M 16 4 H 302 L 308 12 V 184 L 300 192 H 16 V 4 Z" fill="#14638A" stroke="#0E4460" strokeWidth="2" />
          <rect x="0" y="34" width="42" height="36" rx="2" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.5" />
          <rect x="2" y="142" width="44" height="34" rx="2" fill="#18181B" />
          <rect x="92" y="6" width="182" height="12" rx="1.5" fill="#18181B" />
          <rect x="106" y="178" width="140" height="12" rx="1.5" fill="#18181B" />
          <rect x="292" y="42" width="12" height="90" rx="1.5" fill="#18181B" />
          <rect x="138" y="72" width="46" height="46" rx="2" fill="#181B22" stroke="#94A3B8" strokeWidth="1.5" />
          <text x="161" y="98" fill="#CBD5E1" fontSize="6.5" fontFamily="JetBrains Mono, monospace" textAnchor="middle">ATMEGA2560</text>
          <text x="234" y="116" fill="#FFFFFF" fontSize="11" fontWeight="700" textAnchor="middle">Arduino MEGA</text>
          <text x="234" y="128" fill="#BAE6FD" fontSize="7" fontFamily="JetBrains Mono, monospace" textAnchor="middle">2560 REV3</text>
          <rect x="228" y="74" width="20" height="16" rx="2" fill="#E2E8F0" />
          <circle cx="238" cy="82" r="4" fill="#DC2626" />
          <rect x="96" y="54" width="8" height="5" rx="1" fill={powerOn ? '#22C55E' : '#14532D'} />
          <rect x="96" y="68" width="8" height="5" rx="1" fill={builtinOn ? '#F59E0B' : '#451A03'} />
        </svg>
      );
    }

    // =========================================================================
    // MOTOR DRIVER MODULE, POWER REGULATORS & SEMICONDUCTORS
    // =========================================================================
    case 'l298n-module': {
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 126 112" className="select-none overflow-visible">
          <rect x="6" y="6" width="114" height="100" rx="5" fill="#991B1B" stroke="#7F1D1D" strokeWidth="1.8" />
          {/* Black Aluminum Finned Heatsink */}
          <rect x="34" y="14" width="58" height="44" rx="2" fill="#18181B" stroke="#3F3F46" strokeWidth="1.5" />
          {[42, 50, 58, 66, 74, 82].map((fx) => (
            <line key={fx} x1={fx} y1="16" x2={fx} y2="56" stroke="#3F3F46" strokeWidth="2" />
          ))}
          {/* Blue Screw Terminal Blocks */}
          <rect x="4" y="18" width="16" height="34" rx="2" fill="#2563EB" />
          <rect x="106" y="18" width="16" height="34" rx="2" fill="#2563EB" />
          <rect x="18" y="88" width="46" height="16" rx="2" fill="#2563EB" />
          {/* Electrolytic Filter Caps */}
          <circle cx="32" cy="72" r="8" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.5" />
          <circle cx="94" cy="72" r="8" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.5" />
          <text x="63" y="76" fill="#FEE2E2" fontSize="9" fontWeight="700" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
            L298N
          </text>
        </svg>
      );
    }

    case 'lm7805':
    case 'mosfet-irf540': {
      const isFet = type === 'mosfet-irf540';
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 66 82" className="select-none overflow-visible">
          {[19, 33, 47].map((lx) => (
            <rect key={lx} x={lx - 2} y="54" width="4" height="22" fill="#CBD5E1" stroke="#64748B" strokeWidth="0.6" />
          ))}
          {/* TO-220 Silver Metal Heatsink Tab */}
          <rect x="12" y="4" width="42" height="20" rx="2" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.4" />
          <circle cx="33" cy="14" r="5" fill="#0F172A" stroke="#64748B" strokeWidth="1.2" />
          {/* Black Epoxy Body */}
          <rect x="10" y="22" width="46" height="34" rx="2" fill="#18181B" stroke="#3F3F46" strokeWidth="1.4" />
          <text x="33" y="38" fill="#F8FAFC" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
            {isFet ? 'IRF540N' : 'LM7805'}
          </text>
          <text x="33" y="49" fill="#F59E0B" fontSize="6" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
            {isFet ? 'G   D   S' : 'I   G   O'}
          </text>
        </svg>
      );
    }

    case 'ams1117-33': {
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 68 62" className="select-none overflow-visible">
          <rect x="4" y="4" width="60" height="48" rx="4" fill="#1E3A8A" stroke="#3B82F6" strokeWidth="1.4" />
          <rect x="20" y="14" width="28" height="16" rx="1.5" fill="#18181B" stroke="#94A3B8" strokeWidth="1" />
          <rect x="26" y="10" width="16" height="4" fill="#CBD5E1" />
          <text x="34" y="42" fill="#E0F2FE" fontSize="7" fontWeight="700" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
            1117-3.3V
          </text>
        </svg>
      );
    }

    case 'npn-2n2222':
    case 'pnp-2n3906': {
      const isPnp = type === 'pnp-2n3906';
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 58 66" className="select-none overflow-visible">
          {[15, 29, 43].map((lx) => (
            <line key={lx} x1={lx} y1="36" x2={lx} y2="60" stroke="#CBD5E1" strokeWidth="2.4" />
          ))}
          {/* TO-92 Semi-Cylindrical Package */}
          <path d="M 11 36 V 16 A 18 12 0 0 1 47 16 V 36 Z" fill="#18181B" stroke="#475569" strokeWidth="1.4" />
          <text x="29" y="24" fill="#F8FAFC" fontSize="7" fontWeight="700" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
            {isPnp ? '2N3906' : '2N2222'}
          </text>
          <text x="29" y="33" fill={isPnp ? '#38BDF8' : '#F59E0B'} fontSize="6" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
            {isPnp ? 'PNP' : 'NPN'}
          </text>
          <g fill="#94A3B8" fontSize="6.5" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
            <text x="15" y="54">E</text>
            <text x="29" y="54">B</text>
            <text x="43" y="54">C</text>
          </g>
        </svg>
      );
    }

    case 'diode-1n4007':
    case 'diode-zener': {
      const isZener = type === 'diode-zener';
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 82 28" className="select-none overflow-visible">
          <line x1="6" y1="14" x2="76" y2="14" stroke="#CBD5E1" strokeWidth="2.5" />
          <rect
            x="22"
            y="6"
            width="38"
            height="16"
            rx="3"
            fill={isZener ? '#D97706' : '#18181B'}
            stroke={isZener ? '#FDE047' : '#52525B'}
            strokeWidth="1.2"
          />
          <rect x="51" y="6.5" width="5" height="15" fill={isZener ? '#18181B' : '#E2E8F0'} />
        </svg>
      );
    }

    case 'battery-9v': {
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 72 108" className="select-none overflow-visible">
          {/* Snap Terminals */}
          <rect x="19" y="6" width="10" height="12" rx="2" fill="#CBD5E1" stroke="#64748B" strokeWidth="1" />
          <rect x="43" y="6" width="10" height="12" rx="2" fill="#CBD5E1" stroke="#64748B" strokeWidth="1" />
          {/* Copper Top & Matte Black Body */}
          <rect x="8" y="16" width="56" height="24" rx="4" fill="#D97706" stroke="#92400E" strokeWidth="1.5" />
          <rect x="8" y="36" width="56" height="66" rx="4" fill="#18181B" stroke="#3F3F46" strokeWidth="1.5" />
          <text x="24" y="30" fill="#18181B" fontSize="11" fontWeight="700" textAnchor="middle">+</text>
          <text x="48" y="30" fill="#18181B" fontSize="11" fontWeight="700" textAnchor="middle">-</text>
          <text x="36" y="68" fill="#F59E0B" fontSize="16" fontWeight="700" fontFamily="Outfit, sans-serif" textAnchor="middle">9V</text>
          <text x="36" y="84" fill="#A1A1AA" fontSize="7" fontFamily="JetBrains Mono, monospace" textAnchor="middle">ALKALINE</text>
        </svg>
      );
    }

    case 'power-rail-5v': {
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 98 68" className="select-none overflow-visible">
          <rect x="4" y="4" width="90" height="54" rx="6" fill="#181B22" stroke="#F59E0B" strokeWidth="1.6" />
          <rect x="12" y="12" width="74" height="22" rx="3" fill="#090B0E" stroke="#27272A" strokeWidth="1" />
          <text x="49" y="27" fill="#14B8A6" fontSize="12" fontWeight="700" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
            +5.00 V
          </text>
          <circle cx="30" cy="46" r="6" fill="#DC2626" stroke="#FCA5A5" strokeWidth="1.2" />
          <circle cx="68" cy="46" r="6" fill="#18181B" stroke="#94A3B8" strokeWidth="1.2" />
          <text x="30" y="49" fill="#FFF" fontSize="8" fontWeight="700" textAnchor="middle">+</text>
          <text x="68" y="49" fill="#FFF" fontSize="8" fontWeight="700" textAnchor="middle">-</text>
        </svg>
      );
    }

    // =========================================================================
    // OUTPUTS & ACTUATORS
    // =========================================================================
    case 'led': {
      const color = String(props.color || '#EF4444');
      const brightness = runtime?.brightness ?? 0;
      const isLit = brightness > 0.05;
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 44 64" className="select-none overflow-visible">
          <line x1="15" y1="36" x2="15" y2="58" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M 29 36 V 44 L 31 47 V 58" fill="none" stroke="#CBD5E1" strokeWidth="2.5" strokeLinecap="round" />
          {isLit && (
            <circle cx="22" cy="20" r={20 + brightness * 12} fill={color} opacity={0.36 * brightness} style={{ filter: 'blur(7px)' }} />
          )}
          <path d="M 10 34 V 19 A 12 12 0 0 1 34 19 V 34 Z" fill={color} opacity={isLit ? 1 : 0.42} stroke={isLit ? '#FFFFFF' : color} strokeWidth={isLit ? 1.5 : 1.2} />
          <rect x="8" y="33" width="28" height="5" rx="2" fill={color} opacity={isLit ? 1 : 0.65} />
          <path d="M 15 17 A 7 7 0 0 1 22 11" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
          <text x="11" y="54" fill="#94A3B8" fontSize="8" fontFamily="JetBrains Mono, monospace">-</text>
          <text x="32" y="54" fill="#94A3B8" fontSize="8" fontFamily="JetBrains Mono, monospace">+</text>
        </svg>
      );
    }

    case 'rgb-led': {
      const [r, g, b] = runtime?.rgb ?? [0, 0, 0];
      const isLit = r > 5 || g > 5 || b > 5;
      const fillCol = isLit ? `rgb(${r}, ${g}, ${b})` : '#E2E8F0';
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 60 68" className="select-none overflow-visible">
          {[12, 24, 36, 48].map((lx) => (
            <line key={lx} x1={lx} y1="38" x2={lx} y2="62" stroke="#94A3B8" strokeWidth="2.2" />
          ))}
          {isLit && <circle cx="30" cy="22" r="26" fill={fillCol} opacity="0.45" style={{ filter: 'blur(7px)' }} />}
          <path d="M 15 36 V 20 A 15 15 0 0 1 45 20 V 36 Z" fill={fillCol} opacity={isLit ? 0.95 : 0.35} stroke="#94A3B8" strokeWidth="1.5" />
          <rect x="12" y="35" width="36" height="5" rx="2" fill="#CBD5E1" />
          <g fontSize="6.5" fill="#94A3B8" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
            <text x="12" y="57">R</text>
            <text x="24" y="57">-</text>
            <text x="36" y="57">G</text>
            <text x="48" y="57">B</text>
          </g>
        </svg>
      );
    }

    case 'neopixel-strip': {
      const pixels = runtime?.neopixels;
      const defaultPalette = ['#EF4444', '#F97316', '#EAB308', '#22C55E', '#14B8A6', '#3B82F6', '#8B5CF6', '#EC4899'];
      const lit = Boolean(runtime?.powerOn);
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 196 44" className="select-none overflow-visible">
          <rect x="10" y="6" width="182" height="32" rx="4" fill="#18181B" stroke="#3F3F46" strokeWidth="1.5" />
          {Array.from({ length: 8 }).map((_, i) => {
            const col = pixels?.[i] || defaultPalette[i];
            const cx = 26 + i * 21;
            return (
              <g key={i}>
                <rect x={cx - 7} y="14" width="14" height="14" rx="2" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="0.8" />
                <circle
                  cx={cx}
                  cy="21"
                  r="5"
                  fill={lit ? col : '#94A3B8'}
                  opacity={lit ? 1 : 0.35}
                  style={lit ? { filter: `drop-shadow(0 0 6px ${col})` } : undefined}
                />
              </g>
            );
          })}
        </svg>
      );
    }

    case 'buzzer': {
      const freq = runtime?.frequency ?? 0;
      const active = freq > 0;
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 68 76" className="select-none overflow-visible">
          <line x1="22" y1="54" x2="22" y2="70" stroke="#94A3B8" strokeWidth="2.5" />
          <line x1="46" y1="54" x2="46" y2="70" stroke="#CBD5E1" strokeWidth="2.5" />
          <circle cx="34" cy="34" r="28" fill="#18181B" stroke={active ? '#F59E0B' : '#3F3F46'} strokeWidth="2.5" />
          <circle cx="34" cy="34" r="19" fill="#27272A" />
          <circle cx="34" cy="34" r="6" fill="#D97706" />
          <text x="47" y="24" fill="#E4E4E7" fontSize="9" fontWeight="700">+</text>
          {active && (
            <g stroke="#F59E0B" strokeWidth="1.8" fill="none" opacity="0.9">
              <path d="M 60 22 A 14 14 0 0 1 60 46" />
              <path d="M 66 17 A 20 20 0 0 1 66 51" />
            </g>
          )}
        </svg>
      );
    }

    case 'servo': {
      const angle = runtime?.angle ?? 90;
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 112 82" className="select-none overflow-visible">
          <line x1="10" y1="54" x2="24" y2="54" stroke="#78350F" strokeWidth="3" />
          <line x1="10" y1="64" x2="24" y2="64" stroke="#EF4444" strokeWidth="3" />
          <line x1="10" y1="74" x2="24" y2="74" stroke="#F97316" strokeWidth="3" />
          <rect x="20" y="34" width="88" height="14" rx="2" fill="#1D4ED8" />
          <rect x="28" y="16" width="72" height="58" rx="4" fill="#2563EB" stroke="#1E40AF" strokeWidth="1.5" />
          <text x="64" y="66" fill="#DBEAFE" fontSize="7.5" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
            SG90 · {Math.round(angle)}°
          </text>
          <g transform={`translate(76, 36) rotate(${angle - 90})`}>
            <path d="M -6 0 L 28 -4 A 4 4 0 0 1 28 4 L -6 6 A 6 6 0 0 1 -6 -6 Z" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1" />
            <circle cx="0" cy="0" r="4" fill="#CBD5E1" stroke="#64748B" strokeWidth="1" />
            <circle cx="14" cy="0" r="1.5" fill="#64748B" />
            <circle cx="22" cy="0" r="1.5" fill="#64748B" />
          </g>
        </svg>
      );
    }

    case 'dc-motor': {
      const spinning = Boolean(runtime?.motorSpinning);
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 84 84" className="select-none overflow-visible">
          <line x1="26" y1="64" x2="26" y2="78" stroke="#94A3B8" strokeWidth="3" />
          <line x1="58" y1="64" x2="58" y2="78" stroke="#F59E0B" strokeWidth="3" />
          <circle cx="42" cy="38" r="30" fill="#64748B" stroke={spinning ? '#F59E0B' : '#334155'} strokeWidth="2.5" />
          <circle cx="42" cy="38" r="23" fill="#475569" />
          <g className={spinning ? 'animate-rotor-spin' : ''}>
            <rect x="38" y="16" width="8" height="44" rx="4" fill="#F59E0B" />
            <rect x="20" y="34" width="44" height="8" rx="4" fill="#F59E0B" />
            <circle cx="42" cy="38" r="6" fill="#CBD5E1" stroke="#1E293B" strokeWidth="1.5" />
          </g>
          <text x="42" y="75" fill="#94A3B8" fontSize="6.5" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
            {spinning ? 'RUN' : 'DC'}
          </text>
        </svg>
      );
    }

    case 'stepper-28byj': {
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 96 92" className="select-none overflow-visible">
          <rect x="8" y="34" width="80" height="12" rx="4" fill="#94A3B8" />
          <circle cx="48" cy="40" r="30" fill="#CBD5E1" stroke="#64748B" strokeWidth="2" />
          <circle cx="48" cy="40" r="10" fill="#F59E0B" stroke="#B45309" strokeWidth="1.5" />
          <rect x="34" y="64" width="28" height="16" rx="2" fill="#2563EB" />
          <text x="48" y="28" fill="#334155" fontSize="6.5" fontWeight="700" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
            28BYJ-48
          </text>
        </svg>
      );
    }

    case 'relay-5v': {
      const closed = Boolean(runtime?.relayClosed);
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 112 76" className="select-none overflow-visible">
          <rect x="8" y="4" width="96" height="68" rx="4" fill="#1E293B" stroke="#475569" strokeWidth="1.5" />
          <rect x="28" y="10" width="52" height="56" rx="3" fill="#0284C7" stroke="#0369A1" strokeWidth="1.5" />
          <text x="54" y="34" fill="#E0F2FE" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
            SRD-05V
          </text>
          <text x="54" y="47" fill={closed ? '#FDE047' : '#BAE6FD'} fontSize="7" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
            {closed ? 'CLOSED (NO)' : 'OPEN (NC)'}
          </text>
          {/* Status LED */}
          <circle
            cx="18"
            cy="14"
            r="3.2"
            fill={closed ? '#22C55E' : '#14532D'}
            style={closed ? { filter: 'drop-shadow(0 0 5px #22C55E)' } : undefined}
          />
          {/* Blue Output Terminal */}
          <rect x="86" y="14" width="16" height="48" rx="2" fill="#2563EB" />
        </svg>
      );
    }

    // =========================================================================
    // DISPLAYS
    // =========================================================================
    case 'led-bar-graph': {
      const segs = runtime?.segments ?? Array(10).fill(0);
      const colors = ['#22C55E', '#22C55E', '#22C55E', '#84CC16', '#EAB308', '#EAB308', '#F97316', '#F97316', '#EF4444', '#EF4444'];
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 66 126" className="select-none overflow-visible">
          <rect x="12" y="6" width="42" height="114" rx="4" fill="#18181B" stroke="#3F3F46" strokeWidth="1.5" />
          {colors.map((c, idx) => {
            const lit = (segs[idx] ?? 0) > 0.05;
            const y = 14 + idx * 10;
            return (
              <g key={idx}>
                <line x1="8" y1={y + 4} x2="12" y2={y + 4} stroke="#94A3B8" strokeWidth="2" />
                <rect x="19" y={y} width="28" height="7" rx="1.5" fill={c} opacity={lit ? 1 : 0.16} style={lit ? { filter: `drop-shadow(0 0 4px ${c})` } : undefined} />
              </g>
            );
          })}
          <line x1="54" y1="64" x2="58" y2="64" stroke="#94A3B8" strokeWidth="2.5" />
        </svg>
      );
    }

    case 'seven-segment-1': {
      const s = runtime?.segments ?? [0, 0, 0, 0, 0, 0, 0, 0]; // A,B,C,D,E,F,G,DP
      const segFill = (i: number) => (s[i] > 0.1 ? '#EF4444' : '#27272A');
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 72 100" className="select-none overflow-visible">
          <rect x="6" y="14" width="60" height="72" rx="4" fill="#111318" stroke="#3F3F46" strokeWidth="1.5" />
          {/* A */}
          <rect x="22" y="21" width="26" height="5" rx="2" fill={segFill(0)} />
          {/* B */}
          <rect x="47" y="26" width="5" height="22" rx="2" fill={segFill(1)} />
          {/* C */}
          <rect x="47" y="52" width="5" height="22" rx="2" fill={segFill(2)} />
          {/* D */}
          <rect x="22" y="74" width="26" height="5" rx="2" fill={segFill(3)} />
          {/* E */}
          <rect x="18" y="52" width="5" height="22" rx="2" fill={segFill(4)} />
          {/* F */}
          <rect x="18" y="26" width="5" height="22" rx="2" fill={segFill(5)} />
          {/* G */}
          <rect x="22" y="47.5" width="26" height="5" rx="2" fill={segFill(6)} />
          {/* DP */}
          <circle cx="57" cy="76" r="3" fill={segFill(7)} />
        </svg>
      );
    }

    case 'tm1637-display': {
      const powered = Boolean(runtime?.powerOn);
      const text = (runtime?.displayText || (powered ? '0000' : '8888')).slice(0, 4);
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 152 68" className="select-none overflow-visible">
          <rect x="2" y="4" width="140" height="60" rx="4" fill="#1D4ED8" stroke="#1E3A8A" strokeWidth="1.5" />
          <rect x="12" y="11" width="114" height="46" rx="2" fill="#09090B" stroke="#27272A" strokeWidth="1.5" />
          <text
            x="69"
            y="43"
            fill={powered ? '#EF4444' : '#3F1D1D'}
            fontSize="26"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
            textAnchor="middle"
            letterSpacing="4"
            style={powered ? { filter: 'drop-shadow(0 0 6px #EF4444)' } : undefined}
          >
            {text}
          </text>
          {[18, 30, 42, 54].map((py) => (
            <line key={py} x1="142" y1={py} x2="148" y2={py} stroke="#CBD5E1" strokeWidth="2.5" />
          ))}
        </svg>
      );
    }

    case 'led-matrix-8x8': {
      const lit = Boolean(runtime?.powerOn);
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 112 112" className="select-none overflow-visible">
          <rect x="16" y="8" width="90" height="96" rx="4" fill="#111318" stroke="#3F3F46" strokeWidth="1.5" />
          {Array.from({ length: 8 }).map((_, r) =>
            Array.from({ length: 8 }).map((__, c) => {
              const isHeart =
                (r === 1 && (c === 2 || c === 5)) ||
                (r === 2 && (c >= 1 && c <= 6)) ||
                (r === 3 && (c >= 1 && c <= 6)) ||
                (r === 4 && (c >= 2 && c <= 5)) ||
                (r === 5 && (c === 3 || c === 4));
              const activeDot = lit && isHeart;
              return (
                <circle
                  key={`${r}-${c}`}
                  cx={26 + c * 10}
                  cy={20 + r * 10}
                  r="3.2"
                  fill={activeDot ? '#EF4444' : '#27272A'}
                  style={activeDot ? { filter: 'drop-shadow(0 0 4px #EF4444)' } : undefined}
                />
              );
            })
          )}
        </svg>
      );
    }

    case 'lcd-16x2': {
      const powered = Boolean(runtime?.powerOn);
      const line1 = runtime?.displayText || '';
      const line2 = runtime?.displayLine2 || '';
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 212 98" className="select-none overflow-visible">
          <rect x="12" y="4" width="196" height="90" rx="4" fill="#15803D" stroke="#14532D" strokeWidth="1.8" />
          <rect x="22" y="14" width="176" height="70" rx="3" fill="#18181B" />
          <rect x="30" y="22" width="160" height="54" rx="2" fill={powered ? '#84CC16' : '#365314'} style={powered ? { filter: 'drop-shadow(0 0 6px rgba(132,204,22,0.45))' } : undefined} />
          <text x="36" y="43" fill="#0F172A" fontSize="12" fontWeight="600" fontFamily="JetBrains Mono, monospace">
            {powered ? line1 : 'LCD 16x2 I2C'}
          </text>
          <text x="36" y="63" fill="#0F172A" fontSize="12" fontWeight="600" fontFamily="JetBrains Mono, monospace">
            {powered ? line2 : ''}
          </text>
          <circle cx="19" cy="11" r="3" fill="#FDE047" />
          <circle cx="201" cy="11" r="3" fill="#FDE047" />
          <circle cx="19" cy="87" r="3" fill="#FDE047" />
          <circle cx="201" cy="87" r="3" fill="#FDE047" />
        </svg>
      );
    }

    case 'oled-ssd1306': {
      const powered = Boolean(runtime?.powerOn);
      const lines = (runtime?.displayText || '').split('\n').slice(0, 4);
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 132 112" className="select-none overflow-visible">
          <rect x="4" y="8" width="124" height="100" rx="5" fill="#1E3A8A" stroke="#1E40AF" strokeWidth="1.5" />
          <rect x="12" y="26" width="108" height="72" rx="2" fill="#05070A" stroke="#334155" strokeWidth="1" />
          {powered ? (
            lines.map((ln, idx) => (
              <text key={idx} x="18" y={42 + idx * 15} fill="#38BDF8" fontSize="10" fontFamily="JetBrains Mono, monospace">
                {ln.slice(0, 15)}
              </text>
            ))
          ) : (
            <text x="66" y="65" fill="#334155" fontSize="9" fontFamily="JetBrains Mono, monospace" textAnchor="middle">SSD1306 OLED</text>
          )}
          <g fill="#93C5FD" fontSize="5.5" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
            <text x="42" y="22">GND</text>
            <text x="58" y="22">VCC</text>
            <text x="74" y="22">SCL</text>
            <text x="90" y="22">SDA</text>
          </g>
        </svg>
      );
    }

    // =========================================================================
    // INPUTS & CONTROLS
    // =========================================================================
    case 'pushbutton': {
      const pressed = Boolean(props.pressed);
      const btnColor = String(props.color || '#F59E0B');
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 58 58" className="select-none overflow-visible">
          <rect x="7" y="9" width="8" height="6" fill="#CBD5E1" />
          <rect x="43" y="9" width="8" height="6" fill="#CBD5E1" />
          <rect x="7" y="43" width="8" height="6" fill="#CBD5E1" />
          <rect x="43" y="43" width="8" height="6" fill="#CBD5E1" />
          <rect x="11" y="11" width="36" height="36" rx="4" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.5" />
          <circle cx="16" cy="16" r="2" fill="#334155" />
          <circle cx="42" cy="16" r="2" fill="#334155" />
          <circle cx="16" cy="42" r="2" fill="#334155" />
          <circle cx="42" cy="42" r="2" fill="#334155" />
          <circle
            cx="29"
            cy="29"
            r={pressed ? 10.5 : 12}
            fill={btnColor}
            stroke={pressed ? '#FFFFFF' : '#1E293B'}
            strokeWidth="1.5"
            className={interactive ? 'cursor-pointer' : ''}
            onPointerDown={(e) => {
              if (!interactive || !onPropChange) return;
              e.stopPropagation();
              onPropChange({ pressed: true });
            }}
            onPointerUp={(e) => {
              if (!interactive || !onPropChange) return;
              e.stopPropagation();
              onPropChange({ pressed: false });
            }}
            onPointerLeave={() => {
              if (!interactive || !onPropChange || !pressed) return;
              onPropChange({ pressed: false });
            }}
          />
        </svg>
      );
    }

    case 'slide-switch': {
      const active = Boolean(props.active);
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 64 46" className="select-none overflow-visible">
          <line x1="16" y1="30" x2="16" y2="40" stroke="#CBD5E1" strokeWidth="3" />
          <line x1="32" y1="30" x2="32" y2="40" stroke="#CBD5E1" strokeWidth="3" />
          <line x1="48" y1="30" x2="48" y2="40" stroke="#CBD5E1" strokeWidth="3" />
          <rect
            x="8"
            y="8"
            width="48"
            height="24"
            rx="4"
            fill="#334155"
            stroke="#64748B"
            strokeWidth="1.5"
            className={interactive ? 'cursor-pointer' : ''}
            onClick={(e) => {
              if (!interactive || !onPropChange) return;
              e.stopPropagation();
              onPropChange({ active: !active });
            }}
          />
          <rect
            x={active ? 34 : 14}
            y="12"
            width="16"
            height="16"
            rx="2"
            fill={active ? '#14B8A6' : '#CBD5E1'}
            className={interactive ? 'cursor-pointer' : ''}
            onClick={(e) => {
              if (!interactive || !onPropChange) return;
              e.stopPropagation();
              onPropChange({ active: !active });
            }}
          />
        </svg>
      );
    }

    case 'dip-switch-4': {
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 84 60" className="select-none overflow-visible">
          <rect x="6" y="12" width="72" height="36" rx="3" fill="#DC2626" stroke="#991B1B" strokeWidth="1.5" />
          {[1, 2, 3, 4].map((num, i) => {
            const key = `s${num}`;
            const on = Boolean(props[key]);
            const x = 14 + i * 16;
            return (
              <g
                key={num}
                className={interactive ? 'cursor-pointer' : ''}
                onClick={(e) => {
                  if (!interactive || !onPropChange) return;
                  e.stopPropagation();
                  onPropChange({ [key]: !on });
                }}
              >
                <rect x={x} y="19" width="8" height="22" rx="1.5" fill="#18181B" />
                <rect x={x + 1} y={on ? 20 : 30} width="6" height="10" rx="1" fill={on ? '#F59E0B' : '#F8FAFC'} />
              </g>
            );
          })}
        </svg>
      );
    }

    case 'potentiometer': {
      const val = Number(props.value ?? 512);
      const deg = -135 + (val / 1023) * 270;
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 72 82" className="select-none overflow-visible">
          <line x1="20" y1="56" x2="20" y2="74" stroke="#CBD5E1" strokeWidth="3" />
          <line x1="36" y1="56" x2="36" y2="74" stroke="#CBD5E1" strokeWidth="3" />
          <line x1="52" y1="56" x2="52" y2="74" stroke="#CBD5E1" strokeWidth="3" />
          <rect x="8" y="6" width="56" height="52" rx="8" fill="#1E293B" stroke="#F59E0B" strokeWidth="1.5" />
          <circle cx="36" cy="32" r="21" fill="#0F172A" stroke="#64748B" strokeWidth="2" />
          <g transform={`translate(36, 32) rotate(${deg})`}>
            <circle cx="0" cy="0" r="14" fill="#334155" />
            <line x1="0" y1="-3" x2="0" y2="-13" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
          </g>
          <text x="36" y="68" fill="#94A3B8" fontSize="6.5" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
            {val}
          </text>
        </svg>
      );
    }

    case 'rotary-encoder': {
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 78 86" className="select-none overflow-visible">
          <rect x="6" y="6" width="66" height="68" rx="4" fill="#1E293B" stroke="#475569" strokeWidth="1.5" />
          <circle cx="39" cy="36" r="20" fill="#CBD5E1" stroke="#64748B" strokeWidth="2" />
          <circle cx="39" cy="36" r="11" fill="#475569" />
          <text x="39" y="68" fill="#94A3B8" fontSize="6.5" fontFamily="JetBrains Mono, monospace" textAnchor="middle">KY-040</text>
        </svg>
      );
    }

    case 'joystick-2axis': {
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 92 92" className="select-none overflow-visible">
          <rect x="6" y="6" width="80" height="76" rx="6" fill="#18181B" stroke="#3F3F46" strokeWidth="1.5" />
          <circle cx="46" cy="42" r="26" fill="#27272A" stroke="#52525B" strokeWidth="2" />
          <circle cx="46" cy="42" r="16" fill="#18181B" stroke="#F59E0B" strokeWidth="1.5" />
          <circle cx="46" cy="42" r="6" fill="#3F3F46" />
        </svg>
      );
    }

    case 'keypad-4x4': {
      const keys = ['1', '2', '3', 'A', '4', '5', '6', 'B', '7', '8', '9', 'C', '*', '0', '#', 'D'];
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 112 126" className="select-none overflow-visible">
          <rect x="4" y="4" width="104" height="108" rx="5" fill="#18181B" stroke="#475569" strokeWidth="1.5" />
          {keys.map((k, idx) => {
            const r = Math.floor(idx / 4);
            const c = idx % 4;
            const isLetter = /[ABCD]/.test(k);
            return (
              <g key={k}>
                <rect
                  x={12 + c * 23}
                  y={12 + r * 23}
                  width="19"
                  height="19"
                  rx="2.5"
                  fill={isLetter ? '#991B1B' : '#1E3A8A'}
                  stroke="#64748B"
                  strokeWidth="0.8"
                />
                <text x={21.5 + c * 23} y={25 + r * 23} fill="#F8FAFC" fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
                  {k}
                </text>
              </g>
            );
          })}
        </svg>
      );
    }

    // =========================================================================
    // SENSORS
    // =========================================================================
    case 'ultrasonic-hcsr04': {
      const dist = Number(props.distanceCm ?? 48);
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 132 76" className="select-none overflow-visible">
          <rect x="4" y="4" width="124" height="58" rx="4" fill="#1D4ED8" stroke="#1E3A8A" strokeWidth="1.5" />
          <circle cx="34" cy="33" r="20" fill="#CBD5E1" stroke="#64748B" strokeWidth="2" />
          <circle cx="34" cy="33" r="14" fill="#334155" />
          <circle cx="98" cy="33" r="20" fill="#CBD5E1" stroke="#64748B" strokeWidth="2" />
          <circle cx="98" cy="33" r="14" fill="#334155" />
          <text x="66" y="24" fill="#E0F2FE" fontSize="7" fontFamily="JetBrains Mono, monospace" textAnchor="middle">HC-SR04</text>
          <text x="66" y="38" fill="#FDE047" fontSize="8" fontWeight="600" fontFamily="JetBrains Mono, monospace" textAnchor="middle">{dist}cm</text>
          {[42, 58, 74, 90].map((px) => (
            <line key={px} x1={px} y1="62" x2={px} y2="70" stroke="#CBD5E1" strokeWidth="2.5" />
          ))}
        </svg>
      );
    }

    case 'dht22': {
      const temp = Number(props.temperature ?? 24.5);
      const hum = Number(props.humidity ?? 52);
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 76 88" className="select-none overflow-visible">
          {[18, 32, 46, 60].map((px) => (
            <line key={px} x1={px} y1="68" x2={px} y2="82" stroke="#CBD5E1" strokeWidth="2.5" />
          ))}
          <rect x="8" y="6" width="60" height="62" rx="4" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.5" />
          {[18, 26, 34, 42].map((gy) => (
            <line key={gy} x1="16" y1={gy} x2="60" y2={gy} stroke="#CBD5E1" strokeWidth="2.5" strokeDasharray="6 3" />
          ))}
          <text x="38" y="56" fill="#0F172A" fontSize="7" fontWeight="700" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
            {temp}°C · {hum}%
          </text>
        </svg>
      );
    }

    case 'photoresistor': {
      const lux = Number(props.lux ?? 620);
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 82 54" className="select-none overflow-visible">
          <rect x="4" y="4" width="68" height="46" rx="4" fill="#1E3A8A" stroke="#3B82F6" strokeWidth="1.2" />
          <circle cx="24" cy="27" r="13" fill="#FEF3C7" stroke="#D97706" strokeWidth="2" />
          <path d="M 15 24 H 33 M 15 28 H 33 M 17 21 H 31 M 17 31 H 31" stroke="#B45309" strokeWidth="1.6" />
          <text x="53" y="25" fill="#E0F2FE" fontSize="7" fontFamily="JetBrains Mono, monospace" textAnchor="middle">LDR</text>
          <text x="53" y="36" fill="#FDE047" fontSize="7" fontFamily="JetBrains Mono, monospace" textAnchor="middle">{lux}</text>
          {[14, 27, 40].map((py) => (
            <line key={py} x1="72" y1={py} x2="78" y2={py} stroke="#CBD5E1" strokeWidth="2.5" />
          ))}
        </svg>
      );
    }

    case 'pir-sensor': {
      const motion = Boolean(props.motion);
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 82 82" className="select-none overflow-visible">
          <rect x="6" y="6" width="70" height="66" rx="4" fill="#15803D" stroke="#14532D" strokeWidth="1.5" />
          <circle
            cx="41"
            cy="39"
            r="24"
            fill={motion ? '#FEF08A' : '#F8FAFC'}
            stroke={motion ? '#F59E0B' : '#CBD5E1'}
            strokeWidth="2"
            className={interactive ? 'cursor-pointer' : ''}
            onClick={(e) => {
              if (!interactive || !onPropChange) return;
              e.stopPropagation();
              onPropChange({ motion: !motion });
            }}
          />
          <circle cx="41" cy="39" r="14" fill="none" stroke="#CBD5E1" strokeWidth="1" strokeDasharray="4 3" />
          <text x="41" y="42" fill="#334155" fontSize="7" fontWeight="700" fontFamily="JetBrains Mono, monospace" textAnchor="middle" className="pointer-events-none">
            {motion ? 'MOTION' : 'PIR'}
          </text>
        </svg>
      );
    }

    case 'mpu6050':
    case 'bmp280': {
      const isImu = type === 'mpu6050';
      return (
        <svg width={def.width} height={def.height} viewBox={`0 0 ${def.width} 62`} className="select-none overflow-visible">
          <rect x="4" y="4" width={def.width - 8} height="48" rx="4" fill={isImu ? '#1E3A8A' : '#581C87'} stroke="#64748B" strokeWidth="1.4" />
          <rect x={def.width / 2 - 9} y="14" width="18" height="18" rx="2" fill={isImu ? '#18181B' : '#CBD5E1'} stroke="#94A3B8" strokeWidth="1" />
          <text x={def.width / 2} y="44" fill="#F8FAFC" fontSize="7.5" fontWeight="700" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
            {isImu ? 'MPU-6050' : 'BMP280'}
          </text>
        </svg>
      );
    }

    case 'mq2-gas': {
      const ppm = Number(props.gasPpm ?? 240);
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 82 82" className="select-none overflow-visible">
          <rect x="6" y="6" width="70" height="66" rx="4" fill="#1E293B" stroke="#475569" strokeWidth="1.4" />
          <circle cx="41" cy="36" r="22" fill="#94A3B8" stroke="#E2E8F0" strokeWidth="2" />
          <circle cx="41" cy="36" r="15" fill="#475569" stroke="#CBD5E1" strokeWidth="1" strokeDasharray="2 2" />
          <text x="41" y="39" fill="#F8FAFC" fontSize="7" fontWeight="700" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
            {ppm}ppm
          </text>
          <text x="41" y="66" fill="#F59E0B" fontSize="6.5" fontFamily="JetBrains Mono, monospace" textAnchor="middle">MQ-2</text>
        </svg>
      );
    }

    case 'ir-receiver': {
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 54 64" className="select-none overflow-visible">
          {[14, 27, 40].map((lx) => (
            <line key={lx} x1={lx} y1="38" x2={lx} y2="58" stroke="#CBD5E1" strokeWidth="2.4" />
          ))}
          <rect x="11" y="8" width="32" height="32" rx="4" fill="#18181B" stroke="#52525B" strokeWidth="1.5" />
          <circle cx="27" cy="24" r="9" fill="#09090B" stroke="#71717A" strokeWidth="1.5" />
          <text x="27" y="27" fill="#EF4444" fontSize="6.5" fontWeight="700" fontFamily="JetBrains Mono, monospace" textAnchor="middle">IR</text>
        </svg>
      );
    }

    // =========================================================================
    // RF & COMMS MODULES
    // =========================================================================
    case 'hc05-bt':
    case 'nrf24l01':
    case 'rc522-rfid':
    case 'microsd-spi': {
      const bg =
        type === 'hc05-bt'
          ? '#0369A1'
          : type === 'nrf24l01'
          ? '#18181B'
          : type === 'rc522-rfid'
          ? '#1D4ED8'
          : '#0F766E';
      const title =
        type === 'hc05-bt'
          ? 'HC-05 BT'
          : type === 'nrf24l01'
          ? 'nRF24L01+'
          : type === 'rc522-rfid'
          ? 'RC522 RFID'
          : 'MicroSD';
      return (
        <svg width={def.width} height={def.height} viewBox={`0 0 ${def.width} ${def.height}`} className="select-none overflow-visible">
          <rect x="10" y="6" width={def.width - 16} height={def.height - 14} rx="4" fill={bg} stroke="#475569" strokeWidth="1.5" />
          {type === 'rc522-rfid' && (
            <g fill="none" stroke="#93C5FD" strokeWidth="1.2">
              <rect x="34" y="16" width="70" height="46" rx="4" />
              <rect x="42" y="22" width="54" height="34" rx="3" />
            </g>
          )}
          {type === 'microsd-spi' && (
            <rect x="26" y="10" width="46" height="36" rx="2" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.2" />
          )}
          <text
            x={def.width / 2 + 4}
            y={type === 'microsd-spi' ? 58 : def.height / 2 + 2}
            fill="#F8FAFC"
            fontSize="8.5"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
            textAnchor="middle"
          >
            {title}
          </text>
        </svg>
      );
    }

    // =========================================================================
    // PASSIVE COMPONENTS
    // =========================================================================
    case 'resistor': {
      const ohms = Number(props.ohms ?? 220);
      const [b1, b2, b3] = getResistorBands(ohms);
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 84 28" className="select-none overflow-visible">
          <line x1="6" y1="14" x2="78" y2="14" stroke="#CBD5E1" strokeWidth="2.5" />
          <path
            d="M 20 8 C 20 6 24 5 28 7 H 56 C 60 5 64 6 64 8 V 20 C 64 22 60 23 56 21 H 28 C 24 23 20 22 20 20 Z"
            fill="#E7CBA9"
            stroke="#A17C54"
            strokeWidth="1.2"
          />
          <rect x="27" y="7" width="4.5" height="14" fill={b1} />
          <rect x="36" y="7" width="4.5" height="14" fill={b2} />
          <rect x="45" y="7" width="4.5" height="14" fill={b3} />
          <rect x="54" y="7" width="3.5" height="14" fill="#CA8A04" />
          <text
            x="42"
            y="29"
            fill="#FDE68A"
            fontSize="6.5"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
            textAnchor="middle"
          >
            {formatOhms(ohms)}
          </text>
        </svg>
      );
    }

    case 'capacitor-ceramic': {
      const capLabel =
        props.capacitance !== undefined
          ? `${props.capacitance}${props.unit ?? 'nF'}`
          : '104';
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 48 60" className="select-none overflow-visible">
          <line x1="16" y1="34" x2="16" y2="54" stroke="#CBD5E1" strokeWidth="2.4" />
          <line x1="32" y1="34" x2="32" y2="54" stroke="#CBD5E1" strokeWidth="2.4" />
          <circle cx="24" cy="22" r="15" fill="#D97706" stroke="#92400E" strokeWidth="1.5" />
          <text x="24" y="25" fill="#18181B" fontSize={capLabel.length > 4 ? '6.5' : '8'} fontWeight="700" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
            {capLabel.slice(0, 7)}
          </text>
        </svg>
      );
    }

    case 'capacitor-electrolytic': {
      const capLabel =
        props.capacitance !== undefined
          ? `${props.capacitance}${props.unit ?? 'µF'}`
          : '100µF';
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 50 68" className="select-none overflow-visible">
          <line x1="17" y1="42" x2="17" y2="62" stroke="#CBD5E1" strokeWidth="2.4" />
          <line x1="33" y1="42" x2="33" y2="62" stroke="#CBD5E1" strokeWidth="2.4" />
          <rect x="9" y="8" width="32" height="36" rx="6" fill="#1D4ED8" stroke="#1E3A8A" strokeWidth="1.5" />
          <rect x="9" y="8" width="9" height="36" rx="2" fill="#CBD5E1" opacity="0.85" />
          <text x="13.5" y="28" fill="#1E293B" fontSize="9" fontWeight="700" textAnchor="middle">-</text>
          <text x="29" y="29" fill="#F8FAFC" fontSize={capLabel.length > 5 ? '5.8' : '6.8'} fontWeight="700" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
            {capLabel.slice(0, 7)}
          </text>
        </svg>
      );
    }

    case 'inductor': {
      const indLabel =
        props.inductance !== undefined
          ? `${props.inductance}${props.unit ?? 'µH'}`
          : '100µH';
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 84 32" className="select-none overflow-visible">
          <line x1="6" y1="16" x2="78" y2="16" stroke="#CBD5E1" strokeWidth="2.5" />
          <rect x="20" y="9" width="44" height="14" rx="4" fill="#1E293B" stroke="#475569" strokeWidth="1" />
          {[25, 31, 37, 43, 49, 55].map((cx) => (
            <path key={cx} d={`M ${cx} 9 C ${cx + 2} 5, ${cx + 5} 5, ${cx + 5} 16 C ${cx + 5} 27, ${cx + 2} 27, ${cx} 23`} fill="none" stroke="#F59E0B" strokeWidth="2.2" />
          ))}
          <text x="42" y="34" fill="#FDE68A" fontSize="6.5" fontWeight="700" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
            {indLabel}
          </text>
        </svg>
      );
    }

    case 'crystal-16mhz': {
      const freq = props.frequencyMHz !== undefined ? `${props.frequencyMHz}M` : '16.000M';
      return (
        <svg width={def.width} height={def.height} viewBox="0 0 58 54" className="select-none overflow-visible">
          <line x1="18" y1="30" x2="18" y2="48" stroke="#CBD5E1" strokeWidth="2.5" />
          <line x1="40" y1="30" x2="40" y2="48" stroke="#CBD5E1" strokeWidth="2.5" />
          <rect x="6" y="8" width="46" height="24" rx="11" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.6" />
          <text x="29" y="23" fill="#1E293B" fontSize="7.2" fontWeight="700" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
            {freq.slice(0, 8)}
          </text>
        </svg>
      );
    }

    case 'breadboard-tiny':
    case 'breadboard-mini':
    case 'breadboard-full': {
      const variant = type as BreadboardVariant;
      const g = BREADBOARD_GEOMETRIES[variant];
      const finish = String(props.boardFinish ?? (variant === 'breadboard-tiny' ? 'teal' : 'ivory'));
      const railPowerOn = Boolean(props.railPowerOn);
      const bridgeRails = Boolean(props.bridgeRails ?? true);

      const palettes: Record<
        string,
        {
          body: string;
          stroke: string;
          ravine: string;
          ravineStroke: string;
          railBg: string;
          silk: string;
          holeBg: string;
          holeBorder: string;
        }
      > = {
        ivory: {
          body: '#F7F5EE',
          stroke: '#C9C4B5',
          ravine: '#E6E1D3',
          ravineStroke: '#CFC9B8',
          railBg: '#EFECE2',
          silk: '#57534E',
          holeBg: '#27272A',
          holeBorder: '#A8A29E',
        },
        black: {
          body: '#1B1F27',
          stroke: '#333B4B',
          ravine: '#11141B',
          ravineStroke: '#283040',
          railBg: '#161A22',
          silk: '#94A3B8',
          holeBg: '#090B10',
          holeBorder: '#3F4A5E',
        },
        teal: {
          body: '#0F4C5C',
          stroke: '#1E6F82',
          ravine: '#0A3540',
          ravineStroke: '#1A5E6F',
          railBg: '#0C3E4B',
          silk: '#BAE6FD',
          holeBg: '#071E24',
          holeBorder: '#2C7C90',
        },
        blue: {
          body: '#1E3A5F',
          stroke: '#335B8C',
          ravine: '#142944',
          ravineStroke: '#294C77',
          railBg: '#183050',
          silk: '#BFDBFE',
          holeBg: '#0B1726',
          holeBorder: '#3E6DA6',
        },
      };
      const pal = palettes[finish] || palettes.ivory;
      const ravineY = g.topStripStartY + 4 * g.pitchY + 6;
      const ravineH = g.botStripStartY - 6 - ravineY;

      return (
        <svg
          width={g.width}
          height={g.height}
          viewBox={`0 0 ${g.width} ${g.height}`}
          className="select-none overflow-visible"
        >
          {/* Main ABS molded breadboard shell with mounting dovetail notches */}
          <rect
            x="1.5"
            y="1.5"
            width={g.width - 3}
            height={g.height - 3}
            rx="6"
            fill={pal.body}
            stroke={pal.stroke}
            strokeWidth="1.6"
          />

          {/* Molded side mounting tabs */}
          <rect x="0" y={g.height * 0.34} width="3" height="14" rx="1" fill={pal.stroke} />
          <rect x={g.width - 3} y={g.height * 0.34} width="3" height="14" rx="1" fill={pal.stroke} />
          <rect x="0" y={g.height * 0.62} width="3" height="14" rx="1" fill={pal.stroke} />
          <rect x={g.width - 3} y={g.height * 0.62} width="3" height="14" rx="1" fill={pal.stroke} />

          {/* Top & Bottom Power Rail Channels */}
          {g.hasPowerRails && (
            <>
              <rect
                x="8"
                y="6"
                width={g.width - 16}
                height="30"
                rx="3"
                fill={pal.railBg}
                stroke={pal.ravineStroke}
                strokeWidth="0.7"
              />
              <rect
                x="8"
                y={g.height - 36}
                width={g.width - 16}
                height="30"
                rx="3"
                fill={pal.railBg}
                stroke={pal.ravineStroke}
                strokeWidth="0.7"
              />

              {/* Red + and Blue - copper bus stripes */}
              <line x1="20" y1={g.topRailPlusY - 6} x2={g.width - 20} y2={g.topRailPlusY - 6} stroke="#EF4444" strokeWidth="1.6" strokeLinecap="round" />
              <line x1="20" y1={g.topRailMinusY + 6} x2={g.width - 20} y2={g.topRailMinusY + 6} stroke="#3B82F6" strokeWidth="1.6" strokeLinecap="round" />
              <line x1="20" y1={g.botRailPlusY - 6} x2={g.width - 20} y2={g.botRailPlusY - 6} stroke="#EF4444" strokeWidth="1.6" strokeLinecap="round" />
              <line x1="20" y1={g.botRailMinusY + 6} x2={g.width - 20} y2={g.botRailMinusY + 6} stroke="#3B82F6" strokeWidth="1.6" strokeLinecap="round" />

              {/* Polarity silkscreen symbols */}
              <text x="14" y={g.topRailPlusY + 2.5} fill="#EF4444" fontSize="8" fontWeight="800" textAnchor="middle">+</text>
              <text x="14" y={g.topRailMinusY + 2.5} fill="#3B82F6" fontSize="9" fontWeight="800" textAnchor="middle">-</text>
              <text x="14" y={g.botRailPlusY + 2.5} fill="#EF4444" fontSize="8" fontWeight="800" textAnchor="middle">+</text>
              <text x="14" y={g.botRailMinusY + 2.5} fill="#3B82F6" fontSize="9" fontWeight="800" textAnchor="middle">-</text>

              <text x={g.width - 14} y={g.topRailPlusY + 2.5} fill="#EF4444" fontSize="8" fontWeight="800" textAnchor="middle">+</text>
              <text x={g.width - 14} y={g.topRailMinusY + 2.5} fill="#3B82F6" fontSize="9" fontWeight="800" textAnchor="middle">-</text>
              <text x={g.width - 14} y={g.botRailPlusY + 2.5} fill="#EF4444" fontSize="8" fontWeight="800" textAnchor="middle">+</text>
              <text x={g.width - 14} y={g.botRailMinusY + 2.5} fill="#3B82F6" fontSize="9" fontWeight="800" textAnchor="middle">-</text>

              {/* Subtle bridge indicator lines on right edge when Top/Bot rails are bridged */}
              {bridgeRails && (
                <g opacity="0.55">
                  <line x1={g.width - 6} y1={g.topRailPlusY} x2={g.width - 6} y2={g.botRailPlusY} stroke="#EF4444" strokeWidth="1" strokeDasharray="2 2" />
                  <line x1={g.width - 9} y1={g.topRailMinusY} x2={g.width - 9} y2={g.botRailMinusY} stroke="#3B82F6" strokeWidth="1" strokeDasharray="2 2" />
                </g>
              )}

              {/* Built-in 5V Rail Power Status Indicator */}
              {railPowerOn && (
                <g>
                  <circle cx={g.width - 18} cy={ravineY + ravineH / 2} r="3.4" fill="#22C55E" stroke="#14532D" strokeWidth="0.8" />
                  <text
                    x={g.width - 25}
                    y={ravineY + ravineH / 2 + 2.5}
                    fill="#16A34A"
                    fontSize="6.5"
                    fontWeight="700"
                    fontFamily="JetBrains Mono, monospace"
                    textAnchor="end"
                  >
                    5V ON
                  </text>
                </g>
              )}
            </>
          )}

          {/* Center DIP IC Ravine Channel */}
          <rect
            x="10"
            y={ravineY}
            width={g.width - 20}
            height={ravineH}
            rx="2"
            fill={pal.ravine}
            stroke={pal.ravineStroke}
            strokeWidth="0.8"
          />

          {/* Row Letters (a-e / f-j) on left & right margins */}
          {TOP_ROWS.map((letter, idx) => {
            const ry = g.topStripStartY + idx * g.pitchY + 2.5;
            return (
              <g key={`top-row-${letter}`}>
                <text x="12" y={ry} fill={pal.silk} fontSize="6.5" fontWeight="700" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
                  {letter}
                </text>
                <text x={g.width - 12} y={ry} fill={pal.silk} fontSize="6.5" fontWeight="700" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
                  {letter}
                </text>
              </g>
            );
          })}
          {BOT_ROWS.map((letter, idx) => {
            const ry = g.botStripStartY + idx * g.pitchY + 2.5;
            return (
              <g key={`bot-row-${letter}`}>
                <text x="12" y={ry} fill={pal.silk} fontSize="6.5" fontWeight="700" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
                  {letter}
                </text>
                <text x={g.width - 12} y={ry} fill={pal.silk} fontSize="6.5" fontWeight="700" fontFamily="JetBrains Mono, monospace" textAnchor="middle">
                  {letter}
                </text>
              </g>
            );
          })}

          {/* Column Index Numbers (1, 5, 10, 15, 20, 25) */}
          {Array.from({ length: g.cols }).map((_, ci) => {
            const col = ci + 1;
            if (col !== 1 && col % 5 !== 0) return null;
            const cx = g.startX + ci * g.pitchX;
            return (
              <g key={`col-num-${col}`}>
                <text
                  x={cx}
                  y={g.topStripStartY - 6}
                  fill={pal.silk}
                  fontSize="6"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                  textAnchor="middle"
                >
                  {col}
                </text>
                <text
                  x={cx}
                  y={g.botStripStartY + 4 * g.pitchY + 11}
                  fill={pal.silk}
                  fontSize="6"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                  textAnchor="middle"
                >
                  {col}
                </text>
              </g>
            );
          })}

          {/* Visual Recessed Tie-Point Sockets (Matched to Pin Coordinates) */}
          {def.pins.map((pin) => (
            <rect
              key={`hole-${pin.id}`}
              x={pin.x - 2.6}
              y={pin.y - 2.6}
              width="5.2"
              height="5.2"
              rx="1"
              fill={pal.holeBg}
              stroke={pal.holeBorder}
              strokeWidth="0.6"
            />
          ))}

          {/* Subtle Model Silkscreen inside Center Ravine */}
          <text
            x="22"
            y={ravineY + ravineH / 2 + 2.5}
            fill={pal.silk}
            fontSize="6.5"
            fontWeight="700"
            fontFamily="JetBrains Mono, monospace"
            opacity="0.7"
          >
            {def.partNumber || 'BB-400'}
          </text>
        </svg>
      );
    }

    default:
      return (
        <svg width={def.width} height={def.height} className="select-none">
          <rect width={def.width} height={def.height} rx="6" fill="#27272A" stroke="#52525B" />
        </svg>
      );
  }
};
