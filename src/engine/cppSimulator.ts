import { COMPONENT_MAP } from '../data/componentsCatalog';
import {
  ComponentRuntimeState,
  PlacedComponent,
  SimulationSnapshot,
  WireConnection,
} from '../types/circuit';
import {
  getBreadboardStripGroup,
  getLocalPinWorldPos,
  isBreadboardType,
} from '../utils/breadboard';

function getResistorOhms(comp: PlacedComponent): number {
  const def = COMPONENT_MAP[comp.type];
  const raw = comp.props.ohms ?? def?.defaultProps?.ohms;
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) return raw;
  const parsed = Number(raw);
  if (Number.isFinite(parsed) && parsed > 0) return parsed;
  return 220;
}

function getCapacitorFarads(comp: PlacedComponent): number | null {
  const def = COMPONENT_MAP[comp.type];
  if (comp.type === 'capacitor-electrolytic') {
    const uf = Number(comp.props.uf ?? def?.defaultProps?.uf ?? 100);
    if (Number.isFinite(uf) && uf > 0) return uf * 1e-6;
  }
  if (comp.type === 'capacitor-ceramic') {
    const rawLabel = String(comp.props.valueLabel ?? def?.defaultProps?.valueLabel ?? '104').trim();
    const numMatch = rawLabel.match(/^(\d+(?:\.\d+)?)\s*(pF|nF|uF|µF|mF)?$/i);
    if (numMatch) {
      const val = Number(numMatch[1]);
      const unit = (numMatch[2] || '').toLowerCase();
      if (unit === 'pf') return val * 1e-12;
      if (unit === 'nf') return val * 1e-9;
      if (unit === 'uf' || unit === 'µf') return val * 1e-6;
      if (unit === 'mf') return val * 1e-3;
      // 3-digit EIA ceramic code e.g. 104 -> 10 * 10^4 pF = 100 nF
      if (/^\d{3}$/.test(rawLabel)) {
        const sig = Number(rawLabel.slice(0, 2));
        const mult = Math.pow(10, Number(rawLabel[2]));
        return sig * mult * 1e-12;
      }
    }
    return 100e-9;
  }
  if (comp.type.startsWith('cap-')) {
    const rawVal = Number(comp.props.capacitance ?? comp.props.uf ?? def?.defaultProps?.capacitance ?? def?.defaultProps?.uf ?? 0.1);
    const unit = String(comp.props.unit ?? def?.defaultProps?.unit ?? 'µF').toLowerCase();
    if (Number.isFinite(rawVal) && rawVal > 0) {
      if (unit === 'pf') return rawVal * 1e-12;
      if (unit === 'nf') return rawVal * 1e-9;
      if (unit === 'mf') return rawVal * 1e-3;
      return rawVal * 1e-6;
    }
  }
  return null;
}

function isNChannelMosfet(type: string): boolean {
  if (type === 'mosfet-irf540') return true;
  if (!type.startsWith('semi-')) return false;
  const def = COMPONENT_MAP[type];
  if (!def) return false;
  const desc = `${def.name} ${def.description}`.toLowerCase();
  const hasGds = def.pins.some((p) => p.id === 'G') && def.pins.some((p) => p.id === 'D') && def.pins.some((p) => p.id === 'S');
  return hasGds && (desc.includes('n-ch') || desc.includes('n-mosfet') || desc.includes('nmos')) && !desc.includes('p-ch') && !desc.includes('p-mosfet');
}

export function computeNe555Timing(
  ic: PlacedComponent,
  components: PlacedComponent[],
  wires: WireConnection[]
): { frequencyHz: number; dutyCyclePct: number; hasExternalNetwork: boolean } {
  const net = new NetlistSolver();
  net.build(components, wires, undefined, true); // strict passive isolation so R1/R2 stay distinct

  const vccNet = net.getNetRoot(ic.id, 'VCC');
  const disNet = net.getNetRoot(ic.id, 'DIS');
  const thrNet = net.getNetRoot(ic.id, 'THR');
  const trigNet = net.getNetRoot(ic.id, 'TRIG');
  const gndNet = net.getNetRoot(ic.id, 'GND');

  let r1: number | null = null;
  let r2: number | null = null;
  let capF: number | null = null;

  for (const c of components) {
    const def = COMPONENT_MAP[c.type];
    if (!def || def.pins.length < 2) continue;

    const isRes =
      c.type === 'resistor' ||
      c.type.startsWith('res-') ||
      c.type.startsWith('pwr-res-') ||
      c.type.startsWith('smd-r');

    if (isRes) {
      const nA = net.getNetRoot(c.id, def.pins[0].id);
      const nB = net.getNetRoot(c.id, def.pins[1].id);
      const ohms = getResistorOhms(c);

      if ((nA === vccNet && nB === disNet) || (nB === vccNet && nA === disNet)) {
        r1 = ohms;
      } else if (
        (nA === disNet && (nB === thrNet || nB === trigNet)) ||
        (nB === disNet && (nA === thrNet || nA === trigNet))
      ) {
        r2 = ohms;
      }
    }

    const farads = getCapacitorFarads(c);
    if (farads !== null) {
      const nA = net.getNetRoot(c.id, def.pins[0].id);
      const nB = net.getNetRoot(c.id, def.pins[1].id);
      const touchesTiming = nA === thrNet || nA === trigNet || nB === thrNet || nB === trigNet;
      const touchesGnd = nA === gndNet || nB === gndNet;
      if (touchesTiming && touchesGnd) {
        capF = farads;
      }
    }
  }

  if (r1 && r2 && capF) {
    const denom = (r1 + 2 * r2) * capF;
    const freq = denom > 0 ? 1.44 / denom : 1;
    const duty = ((r1 + r2) / (r1 + 2 * r2)) * 100;
    return {
      frequencyHz: Math.max(0.05, Number(freq.toFixed(2))),
      dutyCyclePct: Number(duty.toFixed(1)),
      hasExternalNetwork: true,
    };
  }

  return { frequencyHz: 1.0, dutyCyclePct: 55.0, hasExternalNetwork: false };
}

export class NetlistSolver {
  private parent = new Map<string, string>();

  private key(compId: string, pinId: string) {
    return `${compId}::${pinId}`;
  }

  find(k: string): string {
    if (!this.parent.has(k)) {
      this.parent.set(k, k);
      return k;
    }
    let root = k;
    while (this.parent.get(root) !== root) {
      root = this.parent.get(root)!;
    }
    let curr = k;
    while (curr !== root) {
      const next = this.parent.get(curr)!;
      this.parent.set(curr, root);
      curr = next;
    }
    return root;
  }

  union(a: string, b: string) {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) this.parent.set(ra, rb);
  }

  build(
    components: PlacedComponent[],
    wires: WireConnection[],
    closedRelays?: Set<string>,
    isolateResistors = false
  ) {
    this.parent.clear();

    for (const w of wires) {
      this.union(this.key(w.fromComponentId, w.fromPinId), this.key(w.toComponentId, w.toPinId));
    }

    const breadboardSockets: {
      compId: string;
      pinId: string;
      x: number;
      y: number;
    }[] = [];

    for (const c of components) {
      const def = COMPONENT_MAP[c.type];
      if (!def) continue;

      const isRes =
        c.type === 'resistor' ||
        c.type.startsWith('res-') ||
        c.type.startsWith('pwr-res-') ||
        c.type.startsWith('smd-r');

      if (isRes) {
        // Series current-limiting resistors (<4.7kΩ) bridge signal nets; high-ohm pull-up/pull-down & RC resistors stay isolated
        if (!isolateResistors && getResistorOhms(c) < 4700 && def.pins.length >= 2) {
          this.union(this.key(c.id, def.pins[0].id), this.key(c.id, def.pins[1].id));
        }
      } else if (
        c.type === 'inductor' ||
        c.type === 'diode-1n4007' ||
        c.type === 'diode-zener' ||
        c.type.startsWith('ind-') ||
        c.type.startsWith('dio-') ||
        c.type.startsWith('fuse-')
      ) {
        const pins = def.pins;
        if (pins && pins.length >= 2) {
          this.union(this.key(c.id, pins[0].id), this.key(c.id, pins[1].id));
        }
      } else if (c.type === 'pushbutton') {
        this.union(this.key(c.id, '1A'), this.key(c.id, '1B'));
        this.union(this.key(c.id, '2A'), this.key(c.id, '2B'));
        if (c.props.pressed) {
          this.union(this.key(c.id, '1A'), this.key(c.id, '2A'));
        }
      } else if (c.type === 'slide-switch') {
        if (c.props.active) {
          this.union(this.key(c.id, 'C'), this.key(c.id, 'R'));
        } else {
          this.union(this.key(c.id, 'C'), this.key(c.id, 'L'));
        }
      } else if (c.type === 'dip-switch-4') {
        for (let i = 1; i <= 4; i++) {
          if (c.props[`s${i}`]) {
            this.union(this.key(c.id, `A${i}`), this.key(c.id, `B${i}`));
          }
        }
      } else if (c.type === 'relay-5v') {
        if (closedRelays?.has(c.id)) {
          this.union(this.key(c.id, 'COM'), this.key(c.id, 'NO'));
        } else {
          this.union(this.key(c.id, 'COM'), this.key(c.id, 'NC'));
        }
      } else if (isBreadboardType(c.type)) {
        const bridgeRails = Boolean(c.props.bridgeRails ?? true);
        const stripAnchors = new Map<string, string>();
        for (const pin of def.pins) {
          const stripKey = getBreadboardStripGroup(pin.id, bridgeRails);
          const fullKey = this.key(c.id, pin.id);
          if (stripKey) {
            const anchor = stripAnchors.get(stripKey);
            if (anchor) {
              this.union(anchor, fullKey);
            } else {
              stripAnchors.set(stripKey, fullKey);
            }
          }
          const worldPos = getLocalPinWorldPos(c, def.width, def.height, pin.x, pin.y);
          breadboardSockets.push({
            compId: c.id,
            pinId: pin.id,
            x: worldPos.x,
            y: worldPos.y,
          });
        }
      }
    }

    // Automatic solderless breadboard insertion: any component pin placed directly over a breadboard hole connects electrically
    if (breadboardSockets.length > 0) {
      const INSERT_TOLERANCE = 9.5;
      for (const c of components) {
        if (isBreadboardType(c.type)) continue;
        const def = COMPONENT_MAP[c.type];
        if (!def) continue;
        for (const pin of def.pins) {
          const wp = getLocalPinWorldPos(c, def.width, def.height, pin.x, pin.y);
          let bestSocket: { compId: string; pinId: string } | null = null;
          let bestDist = INSERT_TOLERANCE;
          for (const sock of breadboardSockets) {
            const dx = Math.abs(wp.x - sock.x);
            if (dx > bestDist) continue;
            const dy = Math.abs(wp.y - sock.y);
            if (dy > bestDist) continue;
            const d = Math.hypot(dx, dy);
            if (d <= bestDist) {
              bestDist = d;
              bestSocket = sock;
            }
          }
          if (bestSocket) {
            this.union(this.key(c.id, pin.id), this.key(bestSocket.compId, bestSocket.pinId));
          }
        }
      }
    }
  }

  getNetRoot(compId: string, pinId: string): string {
    return this.find(this.key(compId, pinId));
  }
}

function transpileArduinoCppToJs(cppCode: string): string {
  let code = cppCode.replace(/^\s*#include\s+[<"][^>"]+[>"].*$/gm, '');
  code = code.replace(/^\s*#define\s+(\w+)\s+(.+)$/gm, 'const $1 = $2;');
  code = code.replace(
    /\b(?:const\s+)?(?:unsigned\s+)?(?:int|long|float|double|bool|boolean|byte|char|uint8_t|uint16_t|uint32_t|String)\s+(\w+)\s*\[\s*\d*\s*\]\s*=\s*\{([^}]*)\}\s*;/g,
    'let $1 = [$2];'
  );
  code = code.replace(
    /\b(void|int|float|double|bool|boolean|long|unsigned\s+long|String|byte|uint8_t)\s+(\w+)\s*\(([^)]*)\)\s*\{/g,
    (_m, _retType, fnName, rawParams) => {
      const cleanParams = rawParams
        .split(',')
        .map((p: string) => p.trim())
        .filter((p: string) => p && p !== 'void')
        .map((p: string) => {
          const parts = p.split(/\s+/);
          return parts[parts.length - 1].replace(/[*&[\]]/g, '');
        })
        .join(', ');
      return `async function ${fnName}(${cleanParams}) {`;
    }
  );
  code = code.replace(
    /\bfor\s*\(\s*(?:unsigned\s+)?(?:int|long|float|byte|uint8_t|size_t)\s+/g,
    'for (let '
  );
  code = code.replace(
    /\bconst\s+(?:unsigned\s+)?(?:int|long|float|double|bool|boolean|byte|char|uint8_t|uint16_t|uint32_t|String)\s+(\w+)/g,
    'const $1'
  );
  code = code.replace(
    /\b(?:unsigned\s+)?(?:int|long|float|double|bool|boolean|byte|char|uint8_t|uint16_t|uint32_t|String)\s+(\w+)/g,
    'let $1'
  );
  code = code.replace(/\bdelay\s*\(/g, 'await __delay(');
  code = code.replace(/\bdelayMicroseconds\s*\(/g, 'await __delayMicros(');
  code = code.replace(/\b(while\s*\([^)]*\)\s*\{)/g, '$1 await __tick();');
  code = code.replace(/\b(for\s*\([^)]*\)\s*\{)/g, '$1 await __tick();');

  return code;
}

interface ShiftReg595State {
  shiftReg: number;
  latchReg: number;
  prevShcp: boolean;
  prevStcp: boolean;
}

export class CircuitSimulatorEngine {
  private components: PlacedComponent[] = [];
  private wires: WireConnection[] = [];
  private code = '';

  private running = false;
  private paused = false;
  private abortController: AbortController | null = null;
  private startPerfMs = 0;
  private pausedAccumMs = 0;
  private pauseStartMs = 0;

  private pinModes = new Map<string, string>();
  private pinOutputs = new Map<string, number>();
  private pinToneFreq = new Map<string, number>();
  private shiftRegStates = new Map<string, ShiftReg595State>();
  private lcdLine0 = '                ';
  private lcdLine1 = '                ';
  private lcdCol = 0;
  private lcdRow = 0;
  private oledLines: string[] = [];
  private tm1637Text = '    ';
  private lastTxMs = 0;

  private audioCtx: AudioContext | null = null;
  private oscillator: OscillatorNode | null = null;
  private gainNode: GainNode | null = null;
  private audioEnabled = true;

  private onSnapshot: (snap: SimulationSnapshot) => void;
  private onSerial: (text: string, direction?: 'rx' | 'tx' | 'system') => void;
  private rafId: number | null = null;
  private serialInputQueue: string[] = [];

  constructor(
    onSnapshot: (snap: SimulationSnapshot) => void,
    onSerial: (text: string, direction?: 'rx' | 'tx' | 'system') => void
  ) {
    this.onSnapshot = onSnapshot;
    this.onSerial = onSerial;
  }

  public updateCircuit(components: PlacedComponent[], wires: WireConnection[], code: string) {
    this.components = components;
    this.wires = wires;
    this.code = code;
    if (this.running) {
      this.emitSnapshot();
    }
  }

  public setAudioEnabled(enabled: boolean) {
    this.audioEnabled = enabled;
    if (!enabled) this.stopBuzzerAudio();
  }

  public pushSerialInput(text: string) {
    for (const ch of text) {
      this.serialInputQueue.push(ch);
    }
    this.onSerial(`> ${text}`, 'tx');
  }

  public getElapsedMs(): number {
    if (!this.running) return 0;
    if (this.paused) return Math.max(0, this.pauseStartMs - this.startPerfMs - this.pausedAccumMs);
    return Math.max(0, performance.now() - this.startPerfMs - this.pausedAccumMs);
  }

  private playBuzzerAudio(freq: number) {
    if (!this.audioEnabled || freq <= 20) {
      this.stopBuzzerAudio();
      return;
    }
    try {
      if (!this.audioCtx) {
        const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtor) return;
        this.audioCtx = new AudioCtor();
      }
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }
      if (!this.oscillator) {
        this.oscillator = this.audioCtx.createOscillator();
        this.gainNode = this.audioCtx.createGain();
        this.oscillator.type = 'square';
        this.gainNode.gain.value = 0.04;
        this.oscillator.connect(this.gainNode);
        this.gainNode.connect(this.audioCtx.destination);
        this.oscillator.start();
      }
      this.oscillator.frequency.setTargetAtTime(Math.min(freq, 4000), this.audioCtx.currentTime, 0.01);
    } catch {
      // Ignore autoplay restriction
    }
  }

  private stopBuzzerAudio() {
    try {
      if (this.oscillator) {
        this.oscillator.stop();
        this.oscillator.disconnect();
        this.oscillator = null;
      }
      if (this.gainNode) {
        this.gainNode.disconnect();
        this.gainNode = null;
      }
    } catch {
      // Ignore cleanup
    }
  }

  public start() {
    this.stop();

    this.running = true;
    this.paused = false;
    this.startPerfMs = performance.now();
    this.pausedAccumMs = 0;
    this.pinModes.clear();
    this.pinOutputs.clear();
    this.pinToneFreq.clear();
    this.shiftRegStates.clear();
    this.lcdLine0 = '                ';
    this.lcdLine1 = '                ';
    this.lcdCol = 0;
    this.lcdRow = 0;
    this.oledLines = [];
    this.tm1637Text = '    ';
    this.serialInputQueue = [];
    this.abortController = new AbortController();

    this.startAnimationLoop();
    this.runSketch(this.abortController.signal);
  }

  public pause() {
    if (!this.running || this.paused) return;
    this.paused = true;
    this.pauseStartMs = performance.now();
    this.stopBuzzerAudio();
    this.emitSnapshot();
  }

  public resume() {
    if (!this.running || !this.paused) return;
    this.pausedAccumMs += performance.now() - this.pauseStartMs;
    this.paused = false;
    this.emitSnapshot();
  }

  public stop() {
    this.running = false;
    this.paused = false;
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.stopBuzzerAudio();
    this.pinModes.clear();
    this.pinOutputs.clear();
    this.pinToneFreq.clear();
    this.shiftRegStates.clear();
    this.onSnapshot({
      running: false,
      paused: false,
      elapsedMs: 0,
      components: {},
      activeNets: {},
    });
  }

  private startAnimationLoop() {
    const step = () => {
      if (!this.running) return;
      this.emitSnapshot();
      this.rafId = requestAnimationFrame(step);
    };
    this.rafId = requestAnimationFrame(step);
  }

  private normalizePin(pin: number | string): string {
    return String(pin).trim();
  }

  private readDigitalFromCircuit(pinId: string): number {
    const mcu = this.components.find((c) => COMPONENT_MAP[c.type]?.isMicrocontroller);
    if (!mcu) return 0;

    const solver = new NetlistSolver();
    solver.build(this.components, this.wires);
    const mode = this.pinModes.get(pinId) || 'INPUT';
    const pinNet = solver.getNetRoot(mcu.id, pinId);

    const gndPins = ['GND1', 'GND2', 'GND3'];
    const pwrPins = ['5V', '3V3', 'VIN'];

    const connectedToGnd = gndPins.some((g) => solver.getNetRoot(mcu.id, g) === pinNet);
    const connectedToPwr = pwrPins.some((p) => solver.getNetRoot(mcu.id, p) === pinNet);

    // Also check PIR motion sensor output
    for (const c of this.components) {
      if (c.type === 'pir-sensor' && solver.getNetRoot(c.id, 'OUT') === pinNet) {
        return c.props.motion ? 1 : 0;
      }
    }

    if (connectedToGnd) return 0;
    if (connectedToPwr) return 1;
    if (mode === 'INPUT_PULLUP') return 1;
    return this.pinOutputs.get(pinId) ? 1 : 0;
  }

  private readAnalogFromCircuit(pinId: string): number {
    const mcu = this.components.find((c) => COMPONENT_MAP[c.type]?.isMicrocontroller);
    if (!mcu) return 0;

    const solver = new NetlistSolver();
    solver.build(this.components, this.wires);
    const targetNet = solver.getNetRoot(mcu.id, pinId);

    for (const c of this.components) {
      if (c.type === 'potentiometer' && solver.getNetRoot(c.id, 'SIG') === targetNet) {
        return Number(c.props.value ?? 512);
      }
      if (c.type === 'photoresistor' && solver.getNetRoot(c.id, 'AO') === targetNet) {
        return Math.min(1023, Math.max(0, Math.round(Number(c.props.lux ?? 620))));
      }
      if (c.type === 'mq2-gas' && solver.getNetRoot(c.id, 'AO') === targetNet) {
        return Math.min(1023, Math.max(0, Math.round(Number(c.props.gasPpm ?? 240))));
      }
      if (c.type === 'ultrasonic-hcsr04' && solver.getNetRoot(c.id, 'ECHO') === targetNet) {
        return Math.min(1023, Math.round(Number(c.props.distanceCm ?? 48) * 2.5));
      }
    }
    return 0;
  }

  private emitSnapshot() {
    const elapsed = this.getElapsedMs();
    const solver = new NetlistSolver();
    solver.build(this.components, this.wires);

    const compStates: Record<string, ComponentRuntimeState> = {};
    const netVoltage = new Map<string, number>();
    const netRawVal = new Map<string, number>();
    const netFreq = new Map<string, number>();
    const gndNets = new Set<string>();

    // 1. Seed power & ground rails from MCUs AND standalone Power Supplies (9V battery, 5V PSU, regulators)
    for (const c of this.components) {
      const def = COMPONENT_MAP[c.type];
      if (!def) continue;

      if (def.isMicrocontroller) {
        const pinStateMap: Record<string, number> = {};
        for (const p of def.pins) {
          const root = solver.getNetRoot(c.id, p.id);
          if (p.role === 'gnd') {
            gndNets.add(root);
            pinStateMap[p.id] = 0;
          } else if (p.role === 'power') {
            netVoltage.set(root, 1);
            netRawVal.set(root, 255);
            pinStateMap[p.id] = 255;
          } else {
            const val = this.pinOutputs.get(p.id) ?? 0;
            pinStateMap[p.id] = val;
            if (val > 0) {
              netVoltage.set(root, Math.max(netVoltage.get(root) ?? 0, val / 255));
              netRawVal.set(root, Math.max(netRawVal.get(root) ?? 0, val));
            }
            const freq = this.pinToneFreq.get(p.id) ?? 0;
            if (freq > 0) netFreq.set(root, freq);
          }
        }
        const builtinPin = c.type.startsWith('esp32') ? '2' : '13';
        compStates[c.id] = {
          powerOn: true,
          builtinLed: (this.pinOutputs.get(builtinPin) ?? 0) > 0,
          txBlink: performance.now() - this.lastTxMs < 140,
          pinStates: pinStateMap,
        };
      } else if (c.type === 'battery-9v') {
        netVoltage.set(solver.getNetRoot(c.id, 'POS'), 1);
        netRawVal.set(solver.getNetRoot(c.id, 'POS'), 255);
        gndNets.add(solver.getNetRoot(c.id, 'NEG'));
        compStates[c.id] = { powerOn: true };
      } else if (c.type === 'power-rail-5v') {
        netVoltage.set(solver.getNetRoot(c.id, 'VCC'), 1);
        netRawVal.set(solver.getNetRoot(c.id, 'VCC'), 255);
        gndNets.add(solver.getNetRoot(c.id, 'GND'));
        compStates[c.id] = { powerOn: true };
      } else if (c.type === 'breadboard-power-mb102') {
        netVoltage.set(solver.getNetRoot(c.id, '+5V'), 1);
        netRawVal.set(solver.getNetRoot(c.id, '+5V'), 255);
        netVoltage.set(solver.getNetRoot(c.id, '+3V3'), 0.66);
        netRawVal.set(solver.getNetRoot(c.id, '+3V3'), 170);
        gndNets.add(solver.getNetRoot(c.id, 'GND1'));
        gndNets.add(solver.getNetRoot(c.id, 'GND2'));
        compStates[c.id] = { powerOn: true };
      } else if (isBreadboardType(c.type) && c.props.railPowerOn) {
        netVoltage.set(solver.getNetRoot(c.id, 'TP1'), 1);
        netRawVal.set(solver.getNetRoot(c.id, 'TP1'), 255);
        gndNets.add(solver.getNetRoot(c.id, 'TN1'));
        if (!Boolean(c.props.bridgeRails ?? true)) {
          netVoltage.set(solver.getNetRoot(c.id, 'BP1'), 1);
          netRawVal.set(solver.getNetRoot(c.id, 'BP1'), 255);
          gndNets.add(solver.getNetRoot(c.id, 'BN1'));
        }
        compStates[c.id] = { powerOn: true };
      } else if (c.type === 'pir-sensor') {
        const powered =
          (netVoltage.get(solver.getNetRoot(c.id, 'VCC')) ?? 0) > 0 &&
          gndNets.has(solver.getNetRoot(c.id, 'GND'));
        if (powered && c.props.motion) {
          const outNet = solver.getNetRoot(c.id, 'OUT');
          netVoltage.set(outNet, 1);
          netRawVal.set(outNet, 255);
        }
      }
    }

    // 2. Evaluate Active Hardware ICs (NE555 Timer, 74HC595, 74HCxx Logic Gates, MOSFETs, Regulators) in 2 passes
    for (let pass = 0; pass < 2; pass++) {
      for (const c of this.components) {
        if (c.type === 'lm7805' || c.type === 'ams1117-33') {
          const vin = netVoltage.get(solver.getNetRoot(c.id, 'IN')) ?? 0;
          const gnd = gndNets.has(solver.getNetRoot(c.id, 'GND'));
          if (vin > 0.5 && gnd) {
            const outNet = solver.getNetRoot(c.id, 'OUT');
            netVoltage.set(outNet, 1);
            netRawVal.set(outNet, 255);
            compStates[c.id] = { powerOn: true };
          }
        } else if (c.type === 'ic-ne555') {
          const vcc = (netVoltage.get(solver.getNetRoot(c.id, 'VCC')) ?? 0) > 0.5;
          const gnd = gndNets.has(solver.getNetRoot(c.id, 'GND'));
          if (vcc && gnd) {
            const timing = computeNe555Timing(c, this.components, this.wires);
            const visualFreq = Math.min(12, Math.max(0.15, timing.frequencyHz));
            const periodMs = 1000 / visualFreq;
            const highMs = periodMs * (timing.dutyCyclePct / 100);
            const high = (elapsed % periodMs) < highMs;
            compStates[c.id] = {
              powerOn: true,
              frequency: timing.frequencyHz,
              dutyCycle: timing.dutyCyclePct,
            };
            const outNet = solver.getNetRoot(c.id, 'OUT');
            if (high) {
              netVoltage.set(outNet, 1);
              netRawVal.set(outNet, 255);
            }
          }
        } else if (c.type === 'ic-74hc595') {
          const vcc = (netVoltage.get(solver.getNetRoot(c.id, 'VCC')) ?? 0) > 0.5;
          const gnd = gndNets.has(solver.getNetRoot(c.id, 'GND'));
          if (vcc && gnd) {
            compStates[c.id] = { powerOn: true };
            let st = this.shiftRegStates.get(c.id);
            if (!st) {
              st = { shiftReg: 0, latchReg: 0, prevShcp: false, prevStcp: false };
              this.shiftRegStates.set(c.id, st);
            }
            if (pass === 0) {
              const ds = (netVoltage.get(solver.getNetRoot(c.id, 'DS')) ?? 0) > 0.5;
              const shcp = (netVoltage.get(solver.getNetRoot(c.id, 'SHCP')) ?? 0) > 0.5;
              const stcp = (netVoltage.get(solver.getNetRoot(c.id, 'STCP')) ?? 0) > 0.5;
              const mrGrounded = gndNets.has(solver.getNetRoot(c.id, 'MR'));

              if (mrGrounded) {
                st.shiftReg = 0;
              } else if (shcp && !st.prevShcp) {
                st.shiftReg = ((st.shiftReg << 1) | (ds ? 1 : 0)) & 0xff;
              }
              if (stcp && !st.prevStcp) {
                st.latchReg = st.shiftReg;
              }
              st.prevShcp = shcp;
              st.prevStcp = stcp;
            }
            const oeHigh = (netVoltage.get(solver.getNetRoot(c.id, 'OE')) ?? 0) > 0.5;
            if (!oeHigh) {
              for (let bit = 0; bit < 8; bit++) {
                if ((st.latchReg >> bit) & 1) {
                  const qNet = solver.getNetRoot(c.id, `Q${bit}`);
                  netVoltage.set(qNet, 1);
                  netRawVal.set(qNet, 255);
                }
              }
            }
          }
        } else if (isNChannelMosfet(c.type)) {
          const gateV = netVoltage.get(solver.getNetRoot(c.id, 'G')) ?? 0;
          const sourceGrounded = gndNets.has(solver.getNetRoot(c.id, 'S'));
          const conducting = sourceGrounded && gateV > 0.45;
          compStates[c.id] = { powerOn: conducting };
          if (conducting) {
            // Low-side N-MOSFET pulls Drain to GND when Gate is driven HIGH
            gndNets.add(solver.getNetRoot(c.id, 'D'));
          }
        } else if (
          c.type === 'ic-74hc00' ||
          c.type === 'ic-74hc08' ||
          c.type === 'ic-74hc32' ||
          c.type === 'ic-74hc86'
        ) {
          const vcc = (netVoltage.get(solver.getNetRoot(c.id, 'VCC')) ?? 0) > 0.5;
          const gnd = gndNets.has(solver.getNetRoot(c.id, 'GND'));
          if (vcc && gnd) {
            compStates[c.id] = { powerOn: true };
            for (const g of [1, 2, 3, 4]) {
              const a = (netVoltage.get(solver.getNetRoot(c.id, `${g}A`)) ?? 0) > 0.5;
              const b = (netVoltage.get(solver.getNetRoot(c.id, `${g}B`)) ?? 0) > 0.5;
              let y = false;
              if (c.type === 'ic-74hc00') y = !(a && b);
              else if (c.type === 'ic-74hc08') y = a && b;
              else if (c.type === 'ic-74hc32') y = a || b;
              else if (c.type === 'ic-74hc86') y = a !== b;
              if (y) {
                const yNet = solver.getNetRoot(c.id, `${g}Y`);
                netVoltage.set(yNet, 1);
                netRawVal.set(yNet, 255);
              }
            }
          }
        } else if (c.type === 'ic-74hc04') {
          const vcc = (netVoltage.get(solver.getNetRoot(c.id, 'VCC')) ?? 0) > 0.5;
          const gnd = gndNets.has(solver.getNetRoot(c.id, 'GND'));
          if (vcc && gnd) {
            compStates[c.id] = { powerOn: true };
            for (const g of [1, 2, 3, 4, 5, 6]) {
              const a = (netVoltage.get(solver.getNetRoot(c.id, `${g}A`)) ?? 0) > 0.5;
              if (!a) {
                const yNet = solver.getNetRoot(c.id, `${g}Y`);
                netVoltage.set(yNet, 1);
                netRawVal.set(yNet, 255);
              }
            }
          }
        } else if (COMPONENT_MAP[c.type]?.dipIcSpec) {
          // Mark any other DIP IC as powered when its VCC/VDD & GND/DGND are connected
          const vccPin = COMPONENT_MAP[c.type].pins.find((p) => p.role === 'power');
          const gndPin = COMPONENT_MAP[c.type].pins.find((p) => p.role === 'gnd');
          if (vccPin && gndPin) {
            const vcc = (netVoltage.get(solver.getNetRoot(c.id, vccPin.id)) ?? 0) > 0.5;
            const gnd = gndNets.has(solver.getNetRoot(c.id, gndPin.id));
            if (vcc && gnd) {
              compStates[c.id] = { powerOn: true };
            }
          }
        }
      }
    }

    let activeBuzzerFreq = 0;

    // 3. Evaluate Outputs, Displays, Motors & Relays
    for (const c of this.components) {
      if (COMPONENT_MAP[c.type]?.isMicrocontroller) continue;

      if (c.type === 'led') {
        const anodeNet = solver.getNetRoot(c.id, 'A');
        const cathodeNet = solver.getNetRoot(c.id, 'C');
        const vA = netVoltage.get(anodeNet) ?? 0;
        const hasGndReturn = gndNets.has(cathodeNet);
        compStates[c.id] = { brightness: hasGndReturn ? vA : 0 };
      } else if (c.type === 'rgb-led') {
        const comGrounded = gndNets.has(solver.getNetRoot(c.id, 'COM'));
        const r = comGrounded ? netRawVal.get(solver.getNetRoot(c.id, 'R')) ?? 0 : 0;
        const g = comGrounded ? netRawVal.get(solver.getNetRoot(c.id, 'G')) ?? 0 : 0;
        const b = comGrounded ? netRawVal.get(solver.getNetRoot(c.id, 'B')) ?? 0 : 0;
        compStates[c.id] = { rgb: [r, g, b], brightness: Math.max(r, g, b) / 255 };
      } else if (c.type === 'neopixel-strip' || c.type === 'led-matrix-8x8') {
        const powered =
          (netVoltage.get(solver.getNetRoot(c.id, 'VCC')) ?? 0) > 0 &&
          gndNets.has(solver.getNetRoot(c.id, 'GND'));
        compStates[c.id] = { powerOn: powered };
      } else if (c.type === 'buzzer') {
        const posNet = solver.getNetRoot(c.id, 'POS');
        const negGrounded = gndNets.has(solver.getNetRoot(c.id, 'NEG'));
        const freq = negGrounded
          ? netFreq.get(posNet) || ((netVoltage.get(posNet) ?? 0) > 0.5 ? 1000 : 0)
          : 0;
        compStates[c.id] = { frequency: freq };
        if (freq > 0) activeBuzzerFreq = freq;
      } else if (c.type === 'dc-motor') {
        const vPos = netVoltage.get(solver.getNetRoot(c.id, 'POS')) ?? 0;
        const gndOk = gndNets.has(solver.getNetRoot(c.id, 'NEG'));
        compStates[c.id] = { motorSpinning: vPos > 0.3 && gndOk };
      } else if (c.type === 'relay-5v') {
        const powered =
          (netVoltage.get(solver.getNetRoot(c.id, 'VCC')) ?? 0) > 0 &&
          gndNets.has(solver.getNetRoot(c.id, 'GND'));
        const sig = (netVoltage.get(solver.getNetRoot(c.id, 'IN')) ?? 0) > 0.5;
        compStates[c.id] = { powerOn: powered, relayClosed: powered && sig };
      } else if (c.type === 'servo') {
        const sigNet = solver.getNetRoot(c.id, 'SIG');
        const raw = netRawVal.get(sigNet) ?? 0;
        const powered =
          (netVoltage.get(solver.getNetRoot(c.id, 'VCC')) ?? 0) > 0 &&
          gndNets.has(solver.getNetRoot(c.id, 'GND'));
        const angle = powered ? Math.min(180, Math.max(0, raw)) : 0;
        compStates[c.id] = { angle };
      } else if (c.type === 'led-bar-graph') {
        const gndOk = gndNets.has(solver.getNetRoot(c.id, 'GND'));
        const segs: number[] = [];
        for (let i = 1; i <= 10; i++) {
          segs.push(gndOk ? netVoltage.get(solver.getNetRoot(c.id, `A${i}`)) ?? 0 : 0);
        }
        compStates[c.id] = { segments: segs };
      } else if (c.type === 'seven-segment-1') {
        const gndOk =
          gndNets.has(solver.getNetRoot(c.id, 'COM')) || gndNets.has(solver.getNetRoot(c.id, 'COM2'));
        const keys = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'DP'];
        const segs = keys.map((k) => (gndOk ? netVoltage.get(solver.getNetRoot(c.id, k)) ?? 0 : 0));
        compStates[c.id] = { segments: segs };
      } else if (c.type === 'lcd-16x2') {
        const powered =
          (netVoltage.get(solver.getNetRoot(c.id, 'VCC')) ?? 0) > 0 &&
          gndNets.has(solver.getNetRoot(c.id, 'GND'));
        compStates[c.id] = {
          powerOn: powered,
          displayText: powered ? this.lcdLine0 : '',
          displayLine2: powered ? this.lcdLine1 : '',
        };
      } else if (c.type === 'oled-ssd1306') {
        const powered =
          (netVoltage.get(solver.getNetRoot(c.id, 'VCC')) ?? 0) > 0 &&
          gndNets.has(solver.getNetRoot(c.id, 'GND'));
        compStates[c.id] = {
          powerOn: powered,
          displayText: powered ? this.oledLines.join('\n') : '',
        };
      } else if (c.type === 'tm1637-display') {
        const powered =
          (netVoltage.get(solver.getNetRoot(c.id, 'VCC')) ?? 0) > 0 &&
          gndNets.has(solver.getNetRoot(c.id, 'GND'));
        compStates[c.id] = {
          powerOn: powered,
          displayText: powered ? this.tm1637Text : '',
        };
      }
    }

    if (activeBuzzerFreq > 0 && !this.paused) {
      this.playBuzzerAudio(activeBuzzerFreq);
    } else {
      this.stopBuzzerAudio();
    }

    const activeNets: Record<string, number> = {};
    for (const w of this.wires) {
      const root = solver.getNetRoot(w.fromComponentId, w.fromPinId);
      activeNets[w.id] = netVoltage.get(root) ?? 0;
    }

    this.onSnapshot({
      running: this.running,
      paused: this.paused,
      elapsedMs: elapsed,
      components: compStates,
      activeNets,
    });
  }

  private async runSketch(signal: AbortSignal) {
    const checkAbort = () => {
      if (signal.aborted) throw new Error('__SIM_ABORT__');
    };

    const waitWhilePaused = async () => {
      while (this.paused) {
        checkAbort();
        await new Promise((r) => setTimeout(r, 40));
      }
    };

    const __delay = async (ms: number) => {
      const target = Math.max(0, Number(ms) || 0);
      const slice = 20;
      let remaining = target;
      while (remaining > 0) {
        checkAbort();
        await waitWhilePaused();
        const step = Math.min(slice, remaining);
        await new Promise((r) => setTimeout(r, step));
        remaining -= step;
      }
    };

    const __delayMicros = async (us: number) => {
      if (us >= 1000) await __delay(us / 1000);
      else checkAbort();
    };

    let tickCount = 0;
    const __tick = async () => {
      checkAbort();
      await waitWhilePaused();
      tickCount++;
      if (tickCount % 50 === 0) {
        await new Promise((r) => setTimeout(r, 4));
      }
    };

    const api = {
      HIGH: 1,
      LOW: 0,
      INPUT: 'INPUT',
      OUTPUT: 'OUTPUT',
      INPUT_PULLUP: 'INPUT_PULLUP',
      MSBFIRST: 1,
      LSBFIRST: 0,
      LED_BUILTIN: 13,
      A0: 'A0',
      A1: 'A1',
      A2: 'A2',
      A3: 'A3',
      A4: 'A4',
      A5: 'A5',
      __delay,
      __delayMicros,
      __tick,
      millis: () => Math.floor(this.getElapsedMs()),
      micros: () => Math.floor(this.getElapsedMs() * 1000),
      pinMode: (pin: number | string, mode: string) => {
        this.pinModes.set(this.normalizePin(pin), mode);
      },
      digitalWrite: (pin: number | string, val: number | boolean) => {
        const key = this.normalizePin(pin);
        this.pinOutputs.set(key, val ? 255 : 0);
        this.emitSnapshot();
      },
      analogWrite: (pin: number | string, val: number) => {
        const key = this.normalizePin(pin);
        this.pinOutputs.set(key, Math.max(0, Math.min(255, Number(val) || 0)));
        this.emitSnapshot();
      },
      shiftOut: (
        dataPin: number | string,
        clockPin: number | string,
        bitOrder: number,
        val: number
      ) => {
        const dKey = this.normalizePin(dataPin);
        const cKey = this.normalizePin(clockPin);
        const byteVal = Number(val) & 0xff;
        for (let i = 0; i < 8; i++) {
          const bit = bitOrder === 0 ? (byteVal >> i) & 1 : (byteVal >> (7 - i)) & 1;
          this.pinOutputs.set(dKey, bit ? 255 : 0);
          this.pinOutputs.set(cKey, 0);
          this.emitSnapshot();
          this.pinOutputs.set(cKey, 255);
          this.emitSnapshot();
          this.pinOutputs.set(cKey, 0);
          this.emitSnapshot();
        }
      },
      digitalRead: (pin: number | string) => this.readDigitalFromCircuit(this.normalizePin(pin)),
      analogRead: (pin: number | string) => this.readAnalogFromCircuit(this.normalizePin(pin)),
      tone: (pin: number | string, freq: number) => {
        this.pinToneFreq.set(this.normalizePin(pin), Number(freq) || 440);
        this.emitSnapshot();
      },
      noTone: (pin: number | string) => {
        this.pinToneFreq.delete(this.normalizePin(pin));
        this.emitSnapshot();
      },
      map: (x: number, inMin: number, inMax: number, outMin: number, outMax: number) => {
        if (inMax === inMin) return outMin;
        return Math.round(((x - inMin) * (outMax - outMin)) / (inMax - inMin) + outMin);
      },
      constrain: (x: number, a: number, b: number) => Math.max(a, Math.min(b, x)),
      abs: Math.abs,
      min: Math.min,
      max: Math.max,
      pow: Math.pow,
      sqrt: Math.sqrt,
      sin: Math.sin,
      cos: Math.cos,
      random: (a: number, b?: number) => {
        if (b === undefined) return Math.floor(Math.random() * a);
        return Math.floor(Math.random() * (b - a) + a);
      },
      Serial: {
        begin: (baud: number) => this.onSerial(`Serial initialized at ${baud} baud`, 'system'),
        print: (val: unknown) => {
          this.lastTxMs = performance.now();
          this.onSerial(String(val), 'rx');
        },
        println: (val: unknown = '') => {
          this.lastTxMs = performance.now();
          this.onSerial(String(val) + '\n', 'rx');
        },
        available: () => this.serialInputQueue.length,
        read: () => {
          const ch = this.serialInputQueue.shift();
          return ch ? ch.charCodeAt(0) : -1;
        },
      },
      lcd: {
        begin: () => {},
        init: () => {},
        backlight: () => {},
        clear: () => {
          this.lcdLine0 = '                ';
          this.lcdLine1 = '                ';
          this.lcdCol = 0;
          this.lcdRow = 0;
          this.emitSnapshot();
        },
        setCursor: (col: number, row: number) => {
          this.lcdCol = Math.max(0, Math.min(15, Number(col) || 0));
          this.lcdRow = row ? 1 : 0;
        },
        print: (val: unknown) => {
          const text = String(val);
          const current = (this.lcdRow === 0 ? this.lcdLine0 : this.lcdLine1).padEnd(16, ' ');
          const chars = current.split('');
          for (let i = 0; i < text.length && this.lcdCol + i < 16; i++) {
            chars[this.lcdCol + i] = text[i];
          }
          const updated = chars.join('');
          if (this.lcdRow === 0) this.lcdLine0 = updated;
          else this.lcdLine1 = updated;
          this.lcdCol = Math.min(16, this.lcdCol + text.length);
          this.emitSnapshot();
        },
      },
      oled: {
        clear: () => {
          this.oledLines = [];
          this.emitSnapshot();
        },
        print: (val: unknown) => {
          if (this.oledLines.length === 0) this.oledLines.push('');
          this.oledLines[this.oledLines.length - 1] += String(val);
          this.emitSnapshot();
        },
        println: (val: unknown = '') => {
          if (this.oledLines.length === 0) this.oledLines.push('');
          this.oledLines[this.oledLines.length - 1] += String(val);
          this.oledLines.push('');
          if (this.oledLines.length > 5) this.oledLines = this.oledLines.slice(-5);
          this.emitSnapshot();
        },
        display: () => this.emitSnapshot(),
      },
      tm1637: {
        clear: () => {
          this.tm1637Text = '    ';
          this.emitSnapshot();
        },
        showNumber: (num: number) => {
          const n = Math.floor(Math.abs(Number(num) || 0)) % 10000;
          this.tm1637Text = String(n).padStart(4, '0');
          this.emitSnapshot();
        },
      },
    };

    try {
      const transpiled = transpileArduinoCppToJs(this.code);
      const wrappedSource = `
        "use strict";
        ${transpiled}
        if (typeof setup === 'function') {
          await setup();
        }
        if (typeof loop === 'function') {
          while (true) {
            await __tick();
            await loop();
            await __delay(16);
          }
        }
      `;

      const paramNames = Object.keys(api);
      const paramValues = Object.values(api);
      const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
      const runner = new AsyncFunction(...paramNames, wrappedSource);

      this.onSerial('Simulation started.', 'system');
      await runner(...paramValues);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg !== '__SIM_ABORT__') {
        this.onSerial(`Runtime error: ${msg}`, 'system');
      }
    }
  }
}
