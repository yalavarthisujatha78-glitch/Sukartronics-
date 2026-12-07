import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Flame,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  Zap,
} from 'lucide-react';
import { formatOhms } from '../utils/componentValues';
import { AVR_MCU_OPTIONS, AVR_PROGRAMMER_OPTIONS, buildAvrdudeCommand } from '../utils/hardwareBridge';

export type GuideWidgetId =
  | 'led-ohms-law'
  | 'ne555-astable'
  | 'atmega-adc-gpio'
  | 'shift-74hc595'
  | 'mosfet-pulldown'
  | 'avrdude-fuses';

interface GuideInteractiveWidgetProps {
  widgetId: GuideWidgetId;
  onOpenLiveCircuit: () => void;
  presetLabel?: string;
}

const E12_BASE = [1.0, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];

function nearestE12Up(ohms: number): number {
  if (!Number.isFinite(ohms) || ohms <= 10) return 10;
  for (let decade = 10; decade <= 1_000_000; decade *= 10) {
    for (const m of E12_BASE) {
      const candidate = Math.round(m * decade);
      if (candidate >= ohms) return candidate;
    }
  }
  return 1_000_000;
}

// ============================================================================
// WIDGET 1: Ohm's Law LED Series Resistor Calculator
// ============================================================================
const LedOhmsLawWidget: React.FC = () => {
  const [supplyV, setSupplyV] = useState(5);
  const [ledIdx, setLedIdx] = useState(0);
  const [targetMa, setTargetMa] = useState(15);

  const ledTypes = [
    { name: 'Red', vf: 2.0, hex: '#EF4444' },
    { name: 'Amber', vf: 2.1, hex: '#F59E0B' },
    { name: 'Green', vf: 2.2, hex: '#22C55E' },
    { name: 'Blue', vf: 3.1, hex: '#3B82F6' },
    { name: 'White', vf: 3.2, hex: '#F8FAFC' },
  ];
  const led = ledTypes[ledIdx];
  const headroom = Math.max(0, supplyV - led.vf);
  const exactOhms = headroom > 0 ? headroom / (targetMa / 1000) : 0;
  const e12Ohms = headroom > 0 ? nearestE12Up(exactOhms) : 0;
  const actualMa = e12Ohms > 0 ? (headroom / e12Ohms) * 1000 : 0;
  const resistorMw = e12Ohms > 0 ? ((actualMa / 1000) ** 2) * e12Ohms * 1000 : 0;
  const exceedsQuarterWatt = resistorMw > 250;
  const brightness = Math.min(1, Math.max(0.08, actualMa / 20));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="space-y-2">
          <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">Supply Voltage (Vs)</span>
          <div className="flex flex-wrap gap-1.5">
            {[3.3, 5, 9, 12].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setSupplyV(v)}
                className={`px-2.5 py-1 rounded-md font-mono text-xs cursor-pointer transition-colors ${
                  supplyV === v
                    ? 'bg-amber-500 text-zinc-950 font-semibold'
                    : 'bg-zinc-200/80 dark:bg-[#1B2230] text-zinc-700 dark:text-zinc-300 hover:bg-zinc-300 dark:hover:bg-[#252E40]'
                }`}
              >
                {v}V
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
            LED Color (Vf = {led.vf.toFixed(1)}V)
          </span>
          <div className="flex flex-wrap gap-1.5">
            {ledTypes.map((item, idx) => (
              <button
                key={item.name}
                type="button"
                onClick={() => setLedIdx(idx)}
                className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs cursor-pointer border transition-colors ${
                  ledIdx === idx
                    ? 'border-amber-500 bg-amber-500/15 text-zinc-950 dark:text-zinc-50 font-semibold'
                    : 'border-zinc-300 dark:border-[#2A3346] text-zinc-700 dark:text-zinc-300'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full border border-black/20 shrink-0"
                  style={{ backgroundColor: item.hex }}
                />
                <span>{item.name}</span>
              </button>
            ))}
          </div>
        </div>

        <label className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-zinc-800 dark:text-zinc-200">Target Current</span>
            <span className="font-mono font-bold text-amber-700 dark:text-amber-400 tabular-nums">
              {targetMa} mA
            </span>
          </div>
          <input
            type="range"
            min={5}
            max={30}
            value={targetMa}
            onChange={(e) => setTargetMa(Number(e.target.value))}
            className="w-full accent-amber-500 cursor-pointer"
          />
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
            Safe 5mm LED range: 10–20 mA
          </p>
        </label>
      </div>

      {/* Live Output Readout + Visual LED */}
      <div className="rounded-xl border border-zinc-200 dark:border-[#242D3E] bg-white dark:bg-[#0B0F16] p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 flex-1 w-full">
          <div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Exact R</p>
            <p className="font-mono text-sm font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">
              {headroom > 0 ? `${Math.round(exactOhms)} Ω` : 'Vs < Vf'}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Nearest E12</p>
            <p className="font-mono text-sm font-bold text-amber-700 dark:text-amber-400 tabular-nums">
              {headroom > 0 ? formatOhms(e12Ohms) : '—'}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Actual Current</p>
            <p
              className={`font-mono text-sm font-bold tabular-nums ${
                actualMa > 20 ? 'text-red-600 dark:text-red-400' : 'text-teal-700 dark:text-teal-300'
              }`}
            >
              {actualMa.toFixed(1)} mA
            </p>
          </div>
          <div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Resistor Power</p>
            <p
              className={`font-mono text-sm font-bold tabular-nums ${
                exceedsQuarterWatt
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-zinc-900 dark:text-zinc-100'
              }`}
            >
              {resistorMw.toFixed(0)} mW {exceedsQuarterWatt ? '(>¼W!)' : '(¼W OK)'}
            </p>
          </div>
        </div>

        {/* Live Glowing LED Preview */}
        <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-zinc-950 border border-[#242D3E] shrink-0">
          <div
            className="w-6 h-6 rounded-full border border-white/30 transition-all"
            style={{
              backgroundColor: headroom > 0 ? led.hex : '#27272A',
              opacity: headroom > 0 ? 0.35 + brightness * 0.65 : 0.3,
              boxShadow:
                headroom > 0
                  ? `0 0 ${Math.round(8 + brightness * 16)}px ${led.hex}`
                  : 'none',
            }}
          />
          <div className="font-mono text-[10px] text-zinc-300">
            <div>{actualMa > 20 ? 'OVERDRIVE' : headroom > 0 ? 'NOMINAL' : 'OFF'}</div>
            <div className="text-zinc-500">{supplyV}V → {formatOhms(e12Ohms)}</div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// WIDGET 2: NE555 Astable Frequency & Duty-Cycle Calculator
// ============================================================================
const Ne555AstableWidget: React.FC = () => {
  const [r1K, setR1K] = useState(10); // kΩ
  const [r2K, setR2K] = useState(47); // kΩ
  const [cUf, setCUf] = useState(10); // µF
  const [ledOn, setLedOn] = useState(true);

  const r1 = r1K * 1000;
  const r2 = r2K * 1000;
  const c = cUf * 1e-6;

  const tHigh = 0.693 * (r1 + r2) * c;
  const tLow = 0.693 * r2 * c;
  const period = tHigh + tLow;
  const freqHz = period > 0 ? 1 / period : 0;
  const dutyPct = period > 0 ? (tHigh / period) * 100 : 50;

  useEffect(() => {
    const visualHz = Math.min(8, Math.max(0.25, freqHz));
    const halfPeriodMs = Math.max(60, Math.round((1000 / visualHz) * (ledOn ? dutyPct / 100 : (100 - dutyPct) / 100)));
    const timer = window.setTimeout(() => setLedOn((v) => !v), halfPeriodMs);
    return () => window.clearTimeout(timer);
  }, [freqHz, dutyPct, ledOn]);

  const highWidth = Math.round((dutyPct / 100) * 90);
  const lowWidth = 90 - highWidth;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <label className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="font-semibold text-zinc-800 dark:text-zinc-200">R1 (VCC → DIS)</span>
            <span className="font-mono font-bold text-amber-700 dark:text-amber-400 tabular-nums">
              {r1K} kΩ
            </span>
          </div>
          <input
            type="range"
            min={1}
            max={100}
            step={1}
            value={r1K}
            onChange={(e) => setR1K(Number(e.target.value))}
            className="w-full accent-amber-500 cursor-pointer"
          />
        </label>

        <label className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="font-semibold text-zinc-800 dark:text-zinc-200">R2 (DIS → THR)</span>
            <span className="font-mono font-bold text-amber-700 dark:text-amber-400 tabular-nums">
              {r2K} kΩ
            </span>
          </div>
          <input
            type="range"
            min={1}
            max={220}
            step={1}
            value={r2K}
            onChange={(e) => setR2K(Number(e.target.value))}
            className="w-full accent-amber-500 cursor-pointer"
          />
        </label>

        <label className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="font-semibold text-zinc-800 dark:text-zinc-200">C1 (Timing Cap)</span>
            <span className="font-mono font-bold text-teal-700 dark:text-teal-300 tabular-nums">
              {cUf} µF
            </span>
          </div>
          <input
            type="range"
            min={0.5}
            max={100}
            step={0.5}
            value={cUf}
            onChange={(e) => setCUf(Number(e.target.value))}
            className="w-full accent-teal-500 cursor-pointer"
          />
        </label>
      </div>

      {/* Live Metrics + Square Wave SVG + Blinking Indicator */}
      <div className="rounded-xl border border-zinc-200 dark:border-[#242D3E] bg-white dark:bg-[#0B0F16] p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 flex-1 w-full">
          <div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Frequency</p>
            <p className="font-mono text-sm font-bold text-teal-700 dark:text-teal-300 tabular-nums">
              {freqHz >= 1000 ? `${(freqHz / 1000).toFixed(2)} kHz` : `${freqHz.toFixed(2)} Hz`}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Duty Cycle</p>
            <p className="font-mono text-sm font-bold text-amber-700 dark:text-amber-400 tabular-nums">
              {dutyPct.toFixed(1)}%
            </p>
          </div>
          <div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">T High</p>
            <p className="font-mono text-sm font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">
              {tHigh >= 1 ? `${tHigh.toFixed(2)} s` : `${(tHigh * 1000).toFixed(0)} ms`}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">T Low</p>
            <p className="font-mono text-sm font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">
              {tLow >= 1 ? `${tLow.toFixed(2)} s` : `${(tLow * 1000).toFixed(0)} ms`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 px-3 py-2 rounded-lg bg-zinc-950 border border-[#242D3E] shrink-0">
          <svg width="188" height="36" viewBox="0 0 188 36" aria-label="NE555 output waveform">
            <line x1="2" y1="30" x2="186" y2="30" stroke="#273142" strokeWidth="1" />
            <path
              d={`M 4 30 V 8 H ${4 + highWidth} V 30 H ${4 + highWidth + lowWidth} V 8 H ${
                4 + highWidth * 2 + lowWidth
              } V 30 H 184`}
              fill="none"
              stroke="#14B8A6"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </svg>
          <div
            className="w-5 h-5 rounded-full border border-white/25 transition-all shrink-0"
            style={{
              backgroundColor: ledOn ? '#22C55E' : '#1E293B',
              boxShadow: ledOn ? '0 0 12px #22C55E' : 'none',
            }}
            title="Live NE555 Pin 3 output preview"
          />
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// WIDGET 3: ATmega328P 10-Bit ADC & GPIO Current Budget Explorer
// ============================================================================
const AtmegaAdcGpioWidget: React.FC = () => {
  const [adcRaw, setAdcRaw] = useState(512);
  const [vRef, setVRef] = useState(5.0);
  const [pinLoadMa, setPinLoadMa] = useState(14);

  const measuredV = (adcRaw / 1023) * vRef;
  const mvPerStep = (vRef / 1023) * 1000;
  const pinStatus =
    pinLoadMa > 40 ? 'critical' : pinLoadMa > 20 ? 'warning' : 'safe';

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="rounded-xl border border-zinc-200 dark:border-[#242D3E] bg-white dark:bg-[#0B0F16] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
            10-Bit ADC Converter
          </span>
          <div className="flex items-center gap-1">
            {[5.0, 3.3, 1.1].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setVRef(v)}
                className={`px-2 py-0.5 rounded font-mono text-[10px] cursor-pointer ${
                  vRef === v
                    ? 'bg-amber-500 text-zinc-950 font-semibold'
                    : 'bg-zinc-200 dark:bg-[#1B2230] text-zinc-600 dark:text-zinc-300'
                }`}
              >
                {v}V
              </button>
            ))}
          </div>
        </div>

        <input
          type="range"
          min={0}
          max={1023}
          value={adcRaw}
          onChange={(e) => setAdcRaw(Number(e.target.value))}
          aria-label="Simulated analogRead value"
          className="w-full accent-amber-500 cursor-pointer"
        />

        <div className="flex items-center justify-between text-xs font-mono tabular-nums">
          <span className="text-zinc-600 dark:text-zinc-400">
            analogRead() = <strong className="text-zinc-950 dark:text-zinc-50">{adcRaw}</strong>
          </span>
          <span className="text-teal-700 dark:text-teal-300 font-bold">
            {measuredV.toFixed(3)} V ({mvPerStep.toFixed(2)} mV/step)
          </span>
        </div>
      </div>

      <div className="rounded-xl border border-zinc-200 dark:border-[#242D3E] bg-white dark:bg-[#0B0F16] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-zinc-900 dark:text-zinc-100">
            ATmega328P Single-Pin Current
          </span>
          <span
            className={`font-mono font-bold tabular-nums ${
              pinStatus === 'critical'
                ? 'text-red-600 dark:text-red-400'
                : pinStatus === 'warning'
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-teal-700 dark:text-teal-300'
            }`}
          >
            {pinLoadMa} mA
          </span>
        </div>

        <input
          type="range"
          min={1}
          max={55}
          value={pinLoadMa}
          onChange={(e) => setPinLoadMa(Number(e.target.value))}
          aria-label="GPIO pin current load in mA"
          className="w-full accent-teal-500 cursor-pointer"
        />

        <p className="text-[11px] leading-snug text-zinc-600 dark:text-zinc-300">
          {pinStatus === 'critical'
            ? 'CRITICAL (>40 mA): Exceeds ATmega328P absolute maximum rating—permanent output driver damage! Use a logic-level MOSFET.'
            : pinStatus === 'warning'
            ? 'WARNING (21–40 mA): Above recommended 20 mA continuous rating—voltage droops and chip warms up.'
            : 'SAFE (≤20 mA): Ideal continuous load for driving LEDs or logic inputs directly from an Uno/Nano GPIO pin.'}
        </p>
      </div>
    </div>
  );
};

// ============================================================================
// WIDGET 4: 74HC595 Manual Clock / Data / Latch Bit-Shifter Visualizer
// ============================================================================
const ShiftRegister74hc595Widget: React.FC = () => {
  const [dataBit, setDataBit] = useState<0 | 1>(1);
  const [shiftReg, setShiftReg] = useState<number[]>([1, 0, 1, 0, 0, 0, 0, 0]); // index 0 = Q0 (LSB shifted in first)
  const [latchReg, setLatchReg] = useState<number[]>([1, 0, 1, 0, 0, 0, 0, 0]);
  const [clockCount, setClockCount] = useState(0);

  const pulseShiftClock = () => {
    setShiftReg((prev) => [dataBit, ...prev.slice(0, 7)]);
    setClockCount((c) => c + 1);
  };

  const pulseLatchClock = () => {
    setLatchReg([...shiftReg]);
  };

  const clearShiftReg = () => {
    setShiftReg([0, 0, 0, 0, 0, 0, 0, 0]);
  };

  const loadPreset = (byteVal: number) => {
    const bits = Array.from({ length: 8 }, (_, i) => (byteVal >> i) & 1);
    setShiftReg(bits);
    setLatchReg(bits);
  };

  const bitsToByte = (bits: number[]) =>
    bits.reduce((acc, b, idx) => acc | ((b & 1) << idx), 0);

  const shiftByte = bitsToByte(shiftReg);
  const latchByte = bitsToByte(latchReg);

  return (
    <div className="space-y-4">
      {/* Control Buttons */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setDataBit((b) => (b === 1 ? 0 : 1))}
          className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold border transition-colors cursor-pointer ${
            dataBit === 1
              ? 'bg-teal-600 text-white border-teal-500'
              : 'bg-zinc-200 dark:bg-[#1B2230] text-zinc-800 dark:text-zinc-200 border-zinc-300 dark:border-[#2C364A]'
          }`}
        >
          DS (Data): {dataBit === 1 ? 'HIGH (1)' : 'LOW (0)'}
        </button>

        <button
          type="button"
          onClick={pulseShiftClock}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 transition-colors cursor-pointer"
        >
          Pulse SHCP (Shift ↑)
        </button>

        <button
          type="button"
          onClick={pulseLatchClock}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-zinc-900 dark:bg-zinc-100 hover:opacity-90 text-zinc-50 dark:text-zinc-950 transition-opacity cursor-pointer"
        >
          Pulse STCP (Latch ↑)
        </button>

        <button
          type="button"
          onClick={clearShiftReg}
          title="Pulse active-low MR to clear internal shift register"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-zinc-300 dark:border-[#2A3346] text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-[#1D2432] cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Clear MR</span>
        </button>

        <div className="ml-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => loadPreset(0xaa)}
            className="px-2 py-1 rounded font-mono text-[10px] bg-zinc-200/80 dark:bg-[#1B2230] text-zinc-700 dark:text-zinc-300 hover:bg-zinc-300 dark:hover:bg-[#262F42] cursor-pointer"
          >
            0xAA
          </button>
          <button
            type="button"
            onClick={() => loadPreset(0x0f)}
            className="px-2 py-1 rounded font-mono text-[10px] bg-zinc-200/80 dark:bg-[#1B2230] text-zinc-700 dark:text-zinc-300 hover:bg-zinc-300 dark:hover:bg-[#262F42] cursor-pointer"
          >
            0x0F
          </button>
        </div>
      </div>

      {/* Dual Register Stage View */}
      <div className="rounded-xl border border-zinc-200 dark:border-[#242D3E] bg-white dark:bg-[#0B0F16] p-4 space-y-4">
        {/* Internal Shift Register */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-mono">
            <span className="text-zinc-600 dark:text-zinc-400">
              1. Internal Shift Register (updates on SHCP · pulses: {clockCount})
            </span>
            <span className="text-amber-700 dark:text-amber-400 font-semibold">
              0x{shiftByte.toString(16).toUpperCase().padStart(2, '0')}
            </span>
          </div>
          <div className="grid grid-cols-8 gap-1.5">
            {shiftReg.map((bit, idx) => (
              <div
                key={`sr-${idx}`}
                className={`py-2 rounded-md text-center font-mono text-xs font-bold border transition-colors ${
                  bit
                    ? 'bg-amber-500/20 border-amber-500 text-amber-800 dark:text-amber-300'
                    : 'bg-zinc-100 dark:bg-[#121722] border-zinc-200 dark:border-[#232B3B] text-zinc-400'
                }`}
              >
                <div>{bit}</div>
                <div className="text-[9px] font-normal opacity-75">B{idx}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Latched Output Pins Q0..Q7 + Glowing LEDs */}
        <div className="space-y-1.5 pt-2 border-t border-zinc-200 dark:border-[#202735]">
          <div className="flex items-center justify-between text-[11px] font-mono">
            <span className="text-zinc-600 dark:text-zinc-400">
              2. Output Storage Latch Q0–Q7 (updates only when STCP pulses!)
            </span>
            <span className="text-teal-700 dark:text-teal-300 font-semibold">
              0x{latchByte.toString(16).toUpperCase().padStart(2, '0')}
            </span>
          </div>
          <div className="grid grid-cols-8 gap-1.5">
            {latchReg.map((bit, idx) => (
              <div
                key={`out-${idx}`}
                className="py-2 rounded-md border border-zinc-200 dark:border-[#232B3B] bg-zinc-950 flex flex-col items-center gap-1.5"
              >
                <div
                  className="w-3.5 h-3.5 rounded-full transition-all"
                  style={{
                    backgroundColor: bit ? '#14B8A6' : '#1F2937',
                    boxShadow: bit ? '0 0 10px #14B8A6' : 'none',
                  }}
                />
                <span className="font-mono text-[10px] text-zinc-400">Q{idx}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// WIDGET 5: MOSFET Gate Pull-Down Resistor Interactive Demonstrator
// ============================================================================
const MosfetPullDownWidget: React.FC = () => {
  const [hasPullDown, setHasPullDown] = useState(true);
  const [mcuState, setMcuState] = useState<'boot' | 'low' | 'high'>('boot');

  const isFloatingDanger = !hasPullDown && mcuState === 'boot';
  const vgsText =
    mcuState === 'high'
      ? '5.0 V (Driven HIGH)'
      : mcuState === 'low'
      ? '0.0 V (Driven LOW)'
      : hasPullDown
      ? '0.0 V (Held safely by 10 kΩ)'
      : '1.8 V – 3.1 V (Floating EMI Drift!)';

  const regionText =
    mcuState === 'high'
      ? 'Fully Saturated (Rds(on) ≈ 15 mΩ · Cool)'
      : isFloatingDanger
      ? 'Linear / Half-On Region (High Rds(on) · Overheating!)'
      : 'Cutoff (Off · 0 mA)';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
            10 kΩ Gate Pull-Down:
          </span>
          <button
            type="button"
            onClick={() => setHasPullDown(true)}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
              hasPullDown
                ? 'bg-teal-600 text-white'
                : 'bg-zinc-200 dark:bg-[#1B2230] text-zinc-700 dark:text-zinc-300'
            }`}
          >
            Installed (Safe)
          </button>
          <button
            type="button"
            onClick={() => setHasPullDown(false)}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
              !hasPullDown
                ? 'bg-red-600 text-white'
                : 'bg-zinc-200 dark:bg-[#1B2230] text-zinc-700 dark:text-zinc-300'
            }`}
          >
            Removed (Floating)
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-xs text-zinc-500 dark:text-zinc-400">MCU Pin:</span>
          {(
            [
              { id: 'boot', label: 'Boot / Reset (Hi-Z)' },
              { id: 'low', label: 'LOW (0V)' },
              { id: 'high', label: 'HIGH (5V)' },
            ] as const
          ).map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setMcuState(st.id)}
              className={`px-2.5 py-1 rounded-md font-mono text-[11px] cursor-pointer transition-colors ${
                mcuState === st.id
                  ? 'bg-amber-500 text-zinc-950 font-semibold'
                  : 'bg-zinc-200/80 dark:bg-[#1B2230] text-zinc-700 dark:text-zinc-300'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      <div
        className={`rounded-xl border p-4 space-y-2.5 transition-colors ${
          isFloatingDanger
            ? 'border-red-500/50 bg-red-500/10'
            : mcuState === 'high'
            ? 'border-teal-500/40 bg-teal-500/10'
            : 'border-zinc-200 dark:border-[#242D3E] bg-white dark:bg-[#0B0F16]'
        }`}
      >
        <div className="flex items-center gap-2 text-xs font-bold">
          {isFloatingDanger ? (
            <>
              <Flame className="w-4 h-4 text-red-500 shrink-0" />
              <span className="text-red-700 dark:text-red-300">
                Floating Gate Fault: Load Twitches &amp; MOSFET Heats Up!
              </span>
            </>
          ) : mcuState === 'high' ? (
            <>
              <Zap className="w-4 h-4 text-teal-500 shrink-0" />
              <span className="text-teal-800 dark:text-teal-300">
                MOSFET Fully ON — Load Powered Cleanly
              </span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4 text-teal-500 shrink-0" />
              <span className="text-zinc-900 dark:text-zinc-100">
                MOSFET Locked OFF — Safe During Boot &amp; Idle
              </span>
            </>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-lg bg-zinc-100/80 dark:bg-[#10151F] px-3 py-2">
            <span className="text-[10px] font-mono text-zinc-500 block">Gate Voltage (Vgs)</span>
            <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
              {vgsText}
            </span>
          </div>
          <div className="rounded-lg bg-zinc-100/80 dark:bg-[#10151F] px-3 py-2">
            <span className="text-[10px] font-mono text-zinc-500 block">MOSFET Operating Region</span>
            <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
              {regionText}
            </span>
          </div>
        </div>

        <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
          {isFloatingDanger
            ? 'While the microcontroller resets or runs its bootloader, GPIO pins default to high-impedance INPUT. Without a 10 kΩ resistor bleeding gate capacitance to GND, ambient electric fields bias the MOSFET halfway on—spinning motors unexpectedly and dissipating watts of heat across the silicon.'
            : 'The 10 kΩ pull-down resistor drains stray gate charge directly to ground whenever the microcontroller pin is uninitialized or disconnected, while drawing only 0.5 mA from the GPIO pin when driven to 5 V.'}
        </p>
      </div>
    </div>
  );
};

// ============================================================================
// WIDGET 6: Interactive AVRDUDE Command & Fuse-Bit Safety Preview
// ============================================================================
const AvrdudeFuseWidget: React.FC = () => {
  const [mcuId, setMcuId] = useState('atmega328p');
  const [progId, setProgId] = useState('arduino-optiboot');
  const [scenario, setScenario] = useState<'safe' | 'rstdisbl' | 'noxtal'>('safe');

  const cmd = useMemo(
    () =>
      buildAvrdudeCommand({
        mcuId,
        programmerId: progId,
        port: '/dev/ttyACM0',
        hexFileName: 'my_sketch.hex',
      }),
    [mcuId, progId]
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <select
          aria-label="Select AVR microcontroller"
          value={mcuId}
          onChange={(e) => {
            setMcuId(e.target.value);
            const found = AVR_MCU_OPTIONS.find((m) => m.id === e.target.value);
            if (found) setProgId(found.defaultProgrammerId);
          }}
          className="px-3 py-2 rounded-lg text-xs bg-white dark:bg-[#0B0F16] border border-zinc-300 dark:border-[#2A3346] text-zinc-900 dark:text-zinc-100 cursor-pointer"
        >
          {AVR_MCU_OPTIONS.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Select AVR programmer"
          value={progId}
          onChange={(e) => setProgId(e.target.value)}
          className="px-3 py-2 rounded-lg text-xs bg-white dark:bg-[#0B0F16] border border-zinc-300 dark:border-[#2A3346] text-zinc-900 dark:text-zinc-100 cursor-pointer"
        >
          {AVR_PROGRAMMER_OPTIONS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
      </div>

      <pre className="p-3 rounded-lg bg-[#080B0F] border border-[#222B3B] font-mono text-xs text-amber-300 overflow-x-auto whitespace-pre-wrap break-all">
        {cmd}
      </pre>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 mr-1">
            Fuse Safety Check:
          </span>
          {(
            [
              { id: 'safe', label: 'Default Factory Fuses' },
              { id: 'rstdisbl', label: 'Program RSTDISBL=0' },
              { id: 'noxtal', label: 'External Crystal (No XTAL)' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setScenario(item.id)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer transition-colors ${
                scenario === item.id
                  ? item.id === 'safe'
                    ? 'bg-teal-600 text-white'
                    : 'bg-red-600 text-white'
                  : 'bg-zinc-200/80 dark:bg-[#1B2230] text-zinc-700 dark:text-zinc-300'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div
          className={`rounded-lg border p-3 text-xs flex items-start gap-2 ${
            scenario === 'safe'
              ? 'border-teal-500/35 bg-teal-500/10 text-teal-900 dark:text-teal-200'
              : 'border-red-500/40 bg-red-500/10 text-red-900 dark:text-red-200'
          }`}
        >
          {scenario === 'safe' ? (
            <CheckCircle2 className="w-4 h-4 text-teal-500 shrink-0 mt-0.5" />
          ) : scenario === 'rstdisbl' ? (
            <ShieldAlert className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
          )}
          <span className="leading-relaxed">
            {scenario === 'safe'
              ? 'Safe: Standard flash programming (-U flash:w:...) never touches fuse bytes, so your bootloader, clock source, and RESET pin remain intact.'
              : scenario === 'rstdisbl'
              ? 'LOCKED OUT: Programming RSTDISBL turns the RESET pin into a regular I/O pin. Standard USBasp/ISP programmers can no longer enter programming mode—only a 12V High-Voltage programmer can recover the chip.'
              : 'NO CLOCK RESPONSE: Selecting external crystal CKSEL fuses on a breadboard chip with no crystal attached stops the AVR clock immediately. Inject a 1 MHz external square wave into XTAL1 to recover ISP access.'}
          </span>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// WRAPPER COMPONENT
// ============================================================================
const WIDGET_TITLES: Record<GuideWidgetId, { title: string; subtitle: string }> = {
  'led-ohms-law': {
    title: 'Interactive Lab · Ohm’s Law LED Resistor Calculator',
    subtitle: 'Tweak supply voltage, LED color, and target current to find the nearest safe E12 resistor.',
  },
  'ne555-astable': {
    title: 'Interactive Lab · NE555 Frequency & Duty-Cycle Calculator',
    subtitle: 'Slide R1, R2, and C1 to watch the astable square wave and blink rate update live.',
  },
  'atmega-adc-gpio': {
    title: 'Interactive Lab · ATmega328P ADC & GPIO Budget Tester',
    subtitle: 'Observe 10-bit ADC quantization steps and test safe single-pin current limits.',
  },
  'shift-74hc595': {
    title: 'Interactive Lab · 74HC595 Clock / Data / Latch Bit-Shifter',
    subtitle: 'Shift bits in on SHCP, then pulse STCP to latch all 8 LED outputs simultaneously.',
  },
  'mosfet-pulldown': {
    title: 'Interactive Lab · MOSFET Gate Pull-Down Simulator',
    subtitle: 'Toggle the 10 kΩ pull-down resistor during MCU boot to observe floating-gate behavior.',
  },
  'avrdude-fuses': {
    title: 'Interactive Lab · AVRDUDE CLI & Fuse-Bit Safety Explorer',
    subtitle: 'Preview real avrdude flashing commands and see which fuse mistakes lock out ISP.',
  },
};

export const GuideInteractiveWidget: React.FC<GuideInteractiveWidgetProps> = ({
  widgetId,
  onOpenLiveCircuit,
  presetLabel,
}) => {
  const meta = WIDGET_TITLES[widgetId];

  return (
    <div className="my-8 rounded-xl border border-amber-500/35 bg-[#FAF9F6] dark:bg-[#111621] overflow-hidden shadow-sm">
      <div className="px-5 py-3.5 border-b border-zinc-200 dark:border-[#222B3B] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-amber-500/8">
        <div className="flex items-start gap-2.5 min-w-0">
          <SlidersHorizontal className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <h3 className="font-display text-sm font-bold text-zinc-950 dark:text-zinc-50">
              {meta.title}
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">{meta.subtitle}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenLiveCircuit}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Cpu className="w-3.5 h-3.5 shrink-0" />
          <span>{presetLabel || 'Open Live Circuit in Workbench'}</span>
          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
        </button>
      </div>

      <div className="p-5">
        {widgetId === 'led-ohms-law' && <LedOhmsLawWidget />}
        {widgetId === 'ne555-astable' && <Ne555AstableWidget />}
        {widgetId === 'atmega-adc-gpio' && <AtmegaAdcGpioWidget />}
        {widgetId === 'shift-74hc595' && <ShiftRegister74hc595Widget />}
        {widgetId === 'mosfet-pulldown' && <MosfetPullDownWidget />}
        {widgetId === 'avrdude-fuses' && <AvrdudeFuseWidget />}
      </div>
    </div>
  );
};
