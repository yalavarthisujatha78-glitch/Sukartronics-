import { COMPONENT_MAP } from '../data/componentsCatalog';
import {
  ErcIssue,
  ErcReport,
  PlacedComponent,
  WireConnection,
} from '../types/circuit';
import { isBreadboardType } from '../utils/breadboard';
import { NetlistSolver } from './cppSimulator';

const STANDARD_NON_LOGIC_MOSFETS = new Set([
  'mosfet-irf540',
  'mosfet-irf9540',
  'semi-irf510',
  'semi-irf520',
  'semi-irf530',
  'semi-irf540n',
  'semi-irf640n',
  'semi-irf740',
  'semi-irf840',
  'semi-irf3205',
  'semi-irf3710',
  'semi-irf4905',
]);

function isResistorType(type: string): boolean {
  return (
    type === 'resistor' ||
    type.startsWith('res-') ||
    type.startsWith('pwr-res-') ||
    type.startsWith('smd-r')
  );
}

function isStandardQuarterWattResistor(type: string): boolean {
  if (type.startsWith('pwr-res-')) return false;
  return isResistorType(type);
}

function getResistorOhms(comp: PlacedComponent): number {
  const def = COMPONENT_MAP[comp.type];
  const raw = comp.props.ohms ?? def?.defaultProps?.ohms;
  const val = Number(raw);
  return Number.isFinite(val) && val > 0 ? val : 220;
}

function isDecouplingCapacitorType(type: string): boolean {
  return type === 'capacitor-ceramic' || type.startsWith('cap-cer') || type.startsWith('cap-mlcc') || type.startsWith('cap-film');
}

function getLedForwardVoltage(comp: PlacedComponent): number {
  const color = String(comp.props.color ?? '#EF4444').toUpperCase();
  if (color === '#3B82F6' || color === '#F8FAFC' || color === '#FFFFFF') return 3.1;
  if (color === '#22C55E' || color === '#14B8A6') return 2.1;
  return 2.0;
}

function getComponentLabel(comp: PlacedComponent): string {
  const def = COMPONENT_MAP[comp.type];
  const tag = typeof comp.props.customLabel === 'string' ? comp.props.customLabel.trim() : '';
  const base = def?.shortName || def?.name || comp.type;
  return tag ? `${tag} (${base})` : `${base} [${comp.id}]`;
}

function parsePinModesFromCode(code: string): Map<string, string> {
  const modes = new Map<string, string>();
  const constMap = new Map<string, string>();

  // Match simple integer/pin variable declarations: const int BTN_PIN = 2; #define BTN_PIN 2
  const constRegex = /(?:const\s+)?(?:int|byte|uint8_t)\s+(\w+)\s*=\s*(A?\d+)\s*;/g;
  let m: RegExpExecArray | null;
  while ((m = constRegex.exec(code)) !== null) {
    constMap.set(m[1], m[2]);
  }
  const defineRegex = /#define\s+(\w+)\s+(A?\d+)/g;
  while ((m = defineRegex.exec(code)) !== null) {
    constMap.set(m[1], m[2]);
  }

  const pinModeRegex = /pinMode\s*\(\s*([^,)\s]+)\s*,\s*(INPUT_PULLUP|INPUT|OUTPUT)\s*\)/g;
  while ((m = pinModeRegex.exec(code)) !== null) {
    const rawPin = m[1].trim();
    const resolved = constMap.get(rawPin) ?? rawPin;
    modes.set(resolved, m[2]);
  }
  return modes;
}

interface SupplySourceInfo {
  voltage: number;
  kind: 'psu' | 'mcu-gpio' | 'ic-out';
  compId: string;
  pinId: string;
  label: string;
}

export function runBenchErc(
  components: PlacedComponent[],
  wires: WireConnection[],
  code: string
): ErcReport {
  const issues: ErcIssue[] = [];
  const seenKeys = new Set<string>();

  const pushIssue = (issue: ErcIssue) => {
    const key = `${issue.ruleId}::${issue.componentId}::${issue.title}`;
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    issues.push(issue);
  };

  if (components.length === 0) {
    return { issues: [], criticalCount: 0, warningCount: 0, byComponentId: {} };
  }

  // Strict netlist where resistors do NOT merge their two terminals so we can inspect series/pull resistors accurately
  const strictNet = new NetlistSolver();
  strictNet.build(components, wires, undefined, true);

  // Relaxed netlist where switches/series passives conduct for loop continuity checks
  const closedSwitchNet = new NetlistSolver();
  const simComponents = components.map((c) =>
    c.type === 'pushbutton' ? { ...c, props: { ...c.props, pressed: true } } : c
  );
  closedSwitchNet.build(simComponents, wires, undefined, false);

  const codePinModes = parsePinModesFromCode(code);

  // 1. Identify power rails, ground nets, MCU GPIO pins, and active IC outputs on the strict netlist
  const powerNetVoltage = new Map<string, number>();
  const gndNets = new Set<string>();
  const strictSourcesByNet = new Map<string, SupplySourceInfo[]>();
  const mcuList: PlacedComponent[] = [];
  const resistors: {
    comp: PlacedComponent;
    ohms: number;
    net1: string;
    net2: string;
  }[] = [];

  const addSource = (net: string, info: SupplySourceInfo) => {
    const arr = strictSourcesByNet.get(net) ?? [];
    arr.push(info);
    strictSourcesByNet.set(net, arr);
  };

  for (const c of components) {
    const def = COMPONENT_MAP[c.type];
    if (!def) continue;

    if (def.isMicrocontroller) {
      mcuList.push(c);
      const vcc = def.mcuSpec?.voltage ?? 5;
      for (const p of def.pins) {
        const root = strictNet.getNetRoot(c.id, p.id);
        if (p.role === 'gnd') {
          gndNets.add(root);
        } else if (p.role === 'power') {
          const pinV = p.id === '3V3' ? 3.3 : p.id === 'VIN' ? 9 : 5;
          powerNetVoltage.set(root, Math.max(powerNetVoltage.get(root) ?? 0, pinV));
          addSource(root, {
            voltage: pinV,
            kind: 'psu',
            compId: c.id,
            pinId: p.id,
            label: `${def.shortName} ${p.id}`,
          });
        } else {
          addSource(root, {
            voltage: vcc,
            kind: 'mcu-gpio',
            compId: c.id,
            pinId: p.id,
            label: `${def.shortName} D${p.id}`,
          });
        }
      }
    } else if (c.type === 'power-rail-5v') {
      const vccRoot = strictNet.getNetRoot(c.id, 'VCC');
      powerNetVoltage.set(vccRoot, Math.max(powerNetVoltage.get(vccRoot) ?? 0, 5));
      addSource(vccRoot, { voltage: 5, kind: 'psu', compId: c.id, pinId: 'VCC', label: '+5V PSU' });
      gndNets.add(strictNet.getNetRoot(c.id, 'GND'));
    } else if (c.type === 'battery-9v') {
      const posRoot = strictNet.getNetRoot(c.id, 'POS');
      powerNetVoltage.set(posRoot, Math.max(powerNetVoltage.get(posRoot) ?? 0, 9));
      addSource(posRoot, { voltage: 9, kind: 'psu', compId: c.id, pinId: 'POS', label: '9V Battery' });
      gndNets.add(strictNet.getNetRoot(c.id, 'NEG'));
    } else if (c.type === 'breadboard-power-mb102') {
      const v5 = strictNet.getNetRoot(c.id, '+5V');
      const v3 = strictNet.getNetRoot(c.id, '+3V3');
      powerNetVoltage.set(v5, Math.max(powerNetVoltage.get(v5) ?? 0, 5));
      powerNetVoltage.set(v3, Math.max(powerNetVoltage.get(v3) ?? 0, 3.3));
      addSource(v5, { voltage: 5, kind: 'psu', compId: c.id, pinId: '+5V', label: 'MB102 +5V' });
      addSource(v3, { voltage: 3.3, kind: 'psu', compId: c.id, pinId: '+3V3', label: 'MB102 +3.3V' });
      gndNets.add(strictNet.getNetRoot(c.id, 'GND1'));
      gndNets.add(strictNet.getNetRoot(c.id, 'GND2'));
    } else if (isBreadboardType(c.type) && c.props.railPowerOn) {
      const tp = strictNet.getNetRoot(c.id, 'TP1');
      powerNetVoltage.set(tp, Math.max(powerNetVoltage.get(tp) ?? 0, 5));
      addSource(tp, { voltage: 5, kind: 'psu', compId: c.id, pinId: 'TP1', label: 'Breadboard +5V' });
      gndNets.add(strictNet.getNetRoot(c.id, 'TN1'));
      if (!Boolean(c.props.bridgeRails ?? true)) {
        const bp = strictNet.getNetRoot(c.id, 'BP1');
        powerNetVoltage.set(bp, Math.max(powerNetVoltage.get(bp) ?? 0, 5));
        addSource(bp, { voltage: 5, kind: 'psu', compId: c.id, pinId: 'BP1', label: 'Breadboard +5V' });
        gndNets.add(strictNet.getNetRoot(c.id, 'BN1'));
      }
    } else if (c.type === 'ic-ne555') {
      const outRoot = strictNet.getNetRoot(c.id, 'OUT');
      addSource(outRoot, { voltage: 5, kind: 'ic-out', compId: c.id, pinId: 'OUT', label: 'NE555 OUT' });
    } else if (
      c.type === 'ic-74hc00' ||
      c.type === 'ic-74hc04' ||
      c.type === 'ic-74hc08' ||
      c.type === 'ic-74hc32' ||
      c.type === 'ic-74hc86'
    ) {
      for (const p of def.pins) {
        if (p.id.endsWith('Y')) {
          addSource(strictNet.getNetRoot(c.id, p.id), {
            voltage: 5,
            kind: 'ic-out',
            compId: c.id,
            pinId: p.id,
            label: `${def.shortName} ${p.id}`,
          });
        }
      }
    } else if (c.type === 'ic-74hc595') {
      for (let i = 0; i < 8; i++) {
        addSource(strictNet.getNetRoot(c.id, `Q${i}`), {
          voltage: 5,
          kind: 'ic-out',
          compId: c.id,
          pinId: `Q${i}`,
          label: `74HC595 Q${i}`,
        });
      }
    } else if (isResistorType(c.type) && def.pins.length >= 2) {
      resistors.push({
        comp: c,
        ohms: getResistorOhms(c),
        net1: strictNet.getNetRoot(c.id, def.pins[0].id),
        net2: strictNet.getNetRoot(c.id, def.pins[1].id),
      });
    }
  }

  // Helper: find resistors touching a strict net
  const getResistorsOnNet = (net: string) =>
    resistors.filter((r) => r.net1 === net || r.net2 === net);

  // Track estimated GPIO pin currents (key: `${mcuId}::${pinId}`) and resistor powers (key: resistor.comp.id)
  const gpioCurrentMa = new Map<
    string,
    { mcu: PlacedComponent; pinId: string; mA: number; direction: 'sourcing' | 'sinking'; reasons: string[] }
  >();
  const addGpioLoad = (
    mcuId: string,
    pinId: string,
    mA: number,
    reason: string,
    direction: 'sourcing' | 'sinking' = 'sourcing'
  ) => {
    const mcu = mcuList.find((m) => m.id === mcuId);
    if (!mcu) return;
    const key = `${mcuId}::${pinId}`;
    const prev = gpioCurrentMa.get(key) ?? { mcu, pinId, mA: 0, direction, reasons: [] };
    prev.mA += mA;
    prev.reasons.push(reason);
    gpioCurrentMa.set(key, prev);
  };

  const resistorPowerW = new Map<string, { res: (typeof resistors)[number]; watts: number; context: string }>();
  const recordResistorPower = (res: (typeof resistors)[number], watts: number, context: string) => {
    const prev = resistorPowerW.get(res.comp.id);
    if (!prev || watts > prev.watts) {
      resistorPowerW.set(res.comp.id, { res, watts, context });
    }
  };

  // Helper: check if a net can reach GND directly or through a low-side MOSFET drain
  const mosfetDrainNets = new Set<string>();
  for (const c of components) {
    const def = COMPONENT_MAP[c.type];
    if (!def) continue;
    const hasGds = def.pins.some((p) => p.id === 'G') && def.pins.some((p) => p.id === 'D') && def.pins.some((p) => p.id === 'S');
    if (hasGds && gndNets.has(strictNet.getNetRoot(c.id, 'S'))) {
      mosfetDrainNets.add(strictNet.getNetRoot(c.id, 'D'));
    }
  }
  const isReturnNet = (net: string) => gndNets.has(net) || mosfetDrainNets.has(net);
  const getGpioSinkOnNet = (net: string): SupplySourceInfo | null =>
    (strictSourcesByNet.get(net) ?? []).find((s) => s.kind === 'mcu-gpio') ?? null;

  // =========================================================================
  // RULE 1: LED without current-limiting resistor or exceeding ~20 mA
  // Supports both sourcing (GPIO/PSU -> LED -> GND) and sinking (PSU -> LED -> GPIO)
  // =========================================================================
  for (const c of components) {
    if (c.type !== 'led') continue;
    const anodeNet = strictNet.getNetRoot(c.id, 'A');
    const cathodeNet = strictNet.getNetRoot(c.id, 'C');
    const vf = getLedForwardVoltage(c);

    const directSources = strictSourcesByNet.get(anodeNet) ?? [];
    const anodeResistors = getResistorsOnNet(anodeNet);
    const cathodeResistors = getResistorsOnNet(cathodeNet);

    // Find series resistor and driver source on anode side
    let seriesRes: (typeof resistors)[number] | null = null;
    let driverSource: SupplySourceInfo | null = null;
    let gpioSink: SupplySourceInfo | null = null;

    if (directSources.length > 0) {
      driverSource = directSources[0];
      // Check if cathode goes directly to GND/MOSFET or an active-low MCU GPIO sink
      if (!isReturnNet(cathodeNet)) {
        const directSink = getGpioSinkOnNet(cathodeNet);
        if (directSink && driverSource.kind === 'psu') {
          gpioSink = directSink;
        } else {
          for (const r of cathodeResistors) {
            const other = r.net1 === cathodeNet ? r.net2 : r.net1;
            if (isReturnNet(other)) {
              seriesRes = r;
              break;
            }
            const resSink = getGpioSinkOnNet(other);
            if (resSink && driverSource.kind === 'psu') {
              seriesRes = r;
              gpioSink = resSink;
              break;
            }
          }
        }
      }
    } else {
      for (const r of anodeResistors) {
        const other = r.net1 === anodeNet ? r.net2 : r.net1;
        const srcList = strictSourcesByNet.get(other) ?? [];
        if (srcList.length > 0) {
          seriesRes = r;
          driverSource = srcList[0];
          break;
        }
      }
      if (driverSource && driverSource.kind === 'psu' && !isReturnNet(cathodeNet)) {
        gpioSink = getGpioSinkOnNet(cathodeNet);
      }
    }

    const hasGroundPath =
      Boolean(gpioSink) ||
      isReturnNet(cathodeNet) ||
      cathodeResistors.some((r) => isReturnNet(r.net1 === cathodeNet ? r.net2 : r.net1));

    if (!driverSource || !hasGroundPath) continue;

    if (!seriesRes) {
      // Unprotected LED wired straight from supply/GPIO to GND or active-low GPIO sink!
      pushIssue({
        id: `erc-led-no-res-${c.id}`,
        ruleId: 'led-current-limit',
        severity: 'critical',
        title: 'LED missing current-limiting resistor',
        componentId: c.id,
        componentLabel: getComponentLabel(c),
        metric: `${driverSource.voltage}V direct`,
        explanation:
          'Without a series resistor, an LED draws destructive surge current once forward voltage is exceeded and can burn out both the LED and driver pin; insert a 220Ω–330Ω resistor in series.',
      });
      if (driverSource.kind === 'mcu-gpio') {
        addGpioLoad(driverSource.compId, driverSource.pinId, 65, `unprotected LED ${getComponentLabel(c)}`, 'sourcing');
      }
      if (gpioSink) {
        addGpioLoad(gpioSink.compId, gpioSink.pinId, 65, `unprotected active-low LED ${getComponentLabel(c)}`, 'sinking');
      }
    } else {
      const currentA = Math.max(0, (driverSource.voltage - vf) / seriesRes.ohms);
      const currentMa = currentA * 1000;
      const resWatts = currentA * currentA * seriesRes.ohms;

      recordResistorPower(seriesRes, resWatts, `in series with ${getComponentLabel(c)}`);

      if (driverSource.kind === 'mcu-gpio') {
        addGpioLoad(
          driverSource.compId,
          driverSource.pinId,
          currentMa,
          `${getComponentLabel(c)} via ${seriesRes.ohms}Ω`,
          'sourcing'
        );
      }
      if (gpioSink) {
        addGpioLoad(
          gpioSink.compId,
          gpioSink.pinId,
          currentMa,
          `active-low ${getComponentLabel(c)} via ${seriesRes.ohms}Ω`,
          'sinking'
        );
      }

      if (currentMa > 20.5) {
        const isCritical = currentMa > 35;
        pushIssue({
          id: `erc-led-overcurrent-${c.id}`,
          ruleId: 'led-current-limit',
          severity: isCritical ? 'critical' : 'warning',
          title: 'LED current exceeds 20 mA safe rating',
          componentId: c.id,
          componentLabel: getComponentLabel(c),
          metric: `${currentMa.toFixed(1)} mA`,
          explanation: `At ${driverSource.voltage}V through ${seriesRes.ohms}Ω, LED current reaches ~${currentMa.toFixed(1)} mA (above the 20 mA continuous 5mm LED rating), shortening lifespan; increase the series resistor to at least 220Ω.`,
        });
      }
    }
  }

  // =========================================================================
  // RULE 2 & 3: Direct Resistor Power Dissipation (>0.25 W) & GPIO Sourcing/Sinking Overcurrent
  // =========================================================================
  for (const r of resistors) {
    const psuV1 = powerNetVoltage.get(r.net1) ?? 0;
    const psuV2 = powerNetVoltage.get(r.net2) ?? 0;
    const v1 = psuV1 || (strictSourcesByNet.get(r.net1)?.[0]?.voltage ?? 0);
    const v2 = psuV2 || (strictSourcesByNet.get(r.net2)?.[0]?.voltage ?? 0);
    const g1 = gndNets.has(r.net1);
    const g2 = gndNets.has(r.net2);
    const gpio1 = getGpioSinkOnNet(r.net1);
    const gpio2 = getGpioSinkOnNet(r.net2);

    let dropV = 0;
    let srcOnRes: SupplySourceInfo | null = null;
    let direction: 'sourcing' | 'sinking' = 'sourcing';
    let contextLabel = '';

    if (v1 > 0 && g2) {
      dropV = v1;
      srcOnRes = strictSourcesByNet.get(r.net1)?.[0] ?? null;
      contextLabel = `across ${dropV}V to GND`;
    } else if (v2 > 0 && g1) {
      dropV = v2;
      srcOnRes = strictSourcesByNet.get(r.net2)?.[0] ?? null;
      contextLabel = `across ${dropV}V to GND`;
    } else if (psuV1 > 0 && gpio2) {
      // Active-low resistor load tied from PSU rail to MCU GPIO pin (GPIO sinking when driven LOW)
      dropV = psuV1;
      srcOnRes = gpio2;
      direction = 'sinking';
      contextLabel = `from ${dropV}V into GPIO ${gpio2.pinId}`;
    } else if (psuV2 > 0 && gpio1) {
      dropV = psuV2;
      srcOnRes = gpio1;
      direction = 'sinking';
      contextLabel = `from ${dropV}V into GPIO ${gpio1.pinId}`;
    }

    if (dropV > 0) {
      const watts = (dropV * dropV) / r.ohms;
      recordResistorPower(r, watts, contextLabel);
      if (srcOnRes && srcOnRes.kind === 'mcu-gpio') {
        const mA = (dropV / r.ohms) * 1000;
        // Only count as load if resistor isn't a harmless pull-up/pull-down (>= 1kΩ -> <= 5 mA)
        if (mA > 5) {
          addGpioLoad(
            srcOnRes.compId,
            srcOnRes.pinId,
            mA,
            direction === 'sinking' ? `${r.ohms}Ω resistor from ${dropV}V` : `${r.ohms}Ω resistor to GND`,
            direction
          );
        }
      }
    }
  }

  // Check DC motors or relays driven directly from an MCU GPIO pin
  for (const c of components) {
    if (c.type !== 'dc-motor' && c.type !== 'relay-5v') continue;
    const drivePin = c.type === 'dc-motor' ? 'POS' : 'IN';
    const net = strictNet.getNetRoot(c.id, drivePin);
    const sources = strictSourcesByNet.get(net) ?? [];
    for (const src of sources) {
      if (src.kind === 'mcu-gpio' && c.type === 'dc-motor') {
        addGpioLoad(src.compId, src.pinId, 180, `DC Motor ${getComponentLabel(c)} wired directly to GPIO`, 'sourcing');
      }
    }
  }

  // Emit GPIO Overcurrent warnings/criticals (>20 mA warning, >40 mA critical)
  for (const [, entry] of gpioCurrentMa) {
    if (entry.mA > 20.5) {
      const isCritical = entry.mA > 40;
      const mcuDef = COMPONENT_MAP[entry.mcu.type];
      const chipLabel = mcuDef?.mcuSpec?.chip || mcuDef?.shortName || 'MCU';
      pushIssue({
        id: `erc-gpio-current-${entry.mcu.id}-${entry.pinId}`,
        ruleId: 'gpio-overcurrent',
        severity: isCritical ? 'critical' : 'warning',
        title: `GPIO pin D${entry.pinId} exceeds safe current limit`,
        componentId: entry.mcu.id,
        componentLabel: `${getComponentLabel(entry.mcu)} · Pin ${entry.pinId}`,
        metric: `${entry.mA.toFixed(1)} mA`,
        explanation: `${chipLabel} pin ${entry.pinId} is ${entry.direction} ~${entry.mA.toFixed(1)} mA (${entry.reasons[0]}), exceeding the ${isCritical ? '40 mA absolute maximum' : '20 mA safe continuous limit'}; raise the series resistor or buffer heavy loads with a logic-level MOSFET.`,
      });
    }
  }

  // Emit Resistor power dissipation warnings respecting parametric wattage rating (default 1/4 W = 0.25 W)
  for (const [, info] of resistorPowerW) {
    if (!isStandardQuarterWattResistor(info.res.comp.type)) continue;
    const ratedWatts = Math.max(0.125, Number(info.res.comp.props.wattage ?? 0.25));
    if (info.watts > ratedWatts) {
      const isCritical = info.watts >= ratedWatts * 2;
      const ratingLabel = ratedWatts === 0.25 ? '1/4 W (0.25 W)' : `${ratedWatts} W`;
      pushIssue({
        id: `erc-res-power-${info.res.comp.id}`,
        ruleId: 'resistor-power-rating',
        severity: isCritical ? 'critical' : 'warning',
        title: `Resistor exceeds ${ratingLabel} power rating`,
        componentId: info.res.comp.id,
        componentLabel: getComponentLabel(info.res.comp),
        metric: `${info.watts.toFixed(2)} W`,
        explanation: `This ${info.res.ohms}Ω resistor dissipates ~${info.watts.toFixed(2)} W ${info.context}, exceeding its ${ratingLabel} rating and risking overheating; increase resistance or upgrade its wattage rating in the inspector.`,
      });
    }
  }

  // =========================================================================
  // RULE 4: Floating Digital Inputs or Buttons Missing Pull-Up / Pull-Down
  // =========================================================================
  for (const c of components) {
    if (c.type !== 'pushbutton') continue;
    const net1 = strictNet.getNetRoot(c.id, '1A');
    const net2 = strictNet.getNetRoot(c.id, '2A');

    // Find which side connects to a digital input (MCU GPIO or logic gate input)
    for (const sideNet of [net1, net2]) {
      const otherSideNet = sideNet === net1 ? net2 : net1;
      const otherIsRail = powerNetVoltage.has(otherSideNet) || gndNets.has(otherSideNet);
      if (!otherIsRail) continue;

      // Check if sideNet has an external pull-up/pull-down resistor (>= 1kΩ) to VCC or GND
      const hasExternalPull = getResistorsOnNet(sideNet).some((r) => {
        if (r.ohms < 1000) return false;
        const far = r.net1 === sideNet ? r.net2 : r.net1;
        return powerNetVoltage.has(far) || gndNets.has(far);
      });
      if (hasExternalPull) continue;

      // Check if sideNet connects to an MCU GPIO
      const mcuSources = (strictSourcesByNet.get(sideNet) ?? []).filter((s) => s.kind === 'mcu-gpio');
      for (const mcuSrc of mcuSources) {
        const mode = codePinModes.get(mcuSrc.pinId);
        if (mode === 'INPUT_PULLUP' && gndNets.has(otherSideNet)) {
          continue; // Properly using internal INPUT_PULLUP to GND!
        }
        pushIssue({
          id: `erc-float-btn-${c.id}`,
          ruleId: 'floating-digital-input',
          severity: 'warning',
          title: 'Button input missing pull-up or pull-down resistor',
          componentId: c.id,
          componentLabel: getComponentLabel(c),
          metric: `Pin ${mcuSrc.pinId}`,
          explanation: `When released, this pushbutton leaves ${mcuSrc.label} electrically floating and vulnerable to random EMI triggers; wire a 10 kΩ pull-down resistor to GND or use pinMode(${mcuSrc.pinId}, INPUT_PULLUP) to GND.`,
        });
      }

      // Check if sideNet connects to a 74HC logic gate input (e.g. 1A, 1B, 2A, 2B...)
      for (const ic of components) {
        const icDef = COMPONENT_MAP[ic.type];
        if (!icDef?.dipIcSpec) continue;
        if (!ic.type.startsWith('ic-74hc') && !ic.type.startsWith('ic-cd40')) continue;
        const inputPin = icDef.pins.find(
          (p) =>
            (p.id.endsWith('A') || p.id.endsWith('B') || p.id === 'DS' || p.id === 'SHCP' || p.id === 'STCP') &&
            strictNet.getNetRoot(ic.id, p.id) === sideNet
        );
        if (inputPin) {
          pushIssue({
            id: `erc-float-btn-ic-${c.id}`,
            ruleId: 'floating-digital-input',
            severity: 'warning',
            title: 'Switch driving CMOS IC input without pull resistor',
            componentId: c.id,
            componentLabel: getComponentLabel(c),
            metric: `${icDef.shortName} ${inputPin.id}`,
            explanation: `Releasing this button leaves CMOS input ${icDef.shortName} ${inputPin.id} floating, which causes erratic oscillations and excess shoot-through current on a real breadboard; add a 10 kΩ pull-down resistor to GND.`,
          });
        }
      }
    }
  }

  // Also check explicit pinMode(pin, INPUT) in code that has no active source or pull resistor
  for (const mcu of mcuList) {
    const mcuDef = COMPONENT_MAP[mcu.type];
    if (!mcuDef) continue;
    for (const [pinId, mode] of codePinModes.entries()) {
      if (mode !== 'INPUT') continue;
      if (!mcuDef.pins.some((p) => p.id === pinId)) continue;
      const pinNet = strictNet.getNetRoot(mcu.id, pinId);
      const hasPull = getResistorsOnNet(pinNet).some((r) => {
        const far = r.net1 === pinNet ? r.net2 : r.net1;
        return powerNetVoltage.has(far) || gndNets.has(far);
      });
      const hasWire = wires.some(
        (w) =>
          (w.fromComponentId === mcu.id && w.fromPinId === pinId) ||
          (w.toComponentId === mcu.id && w.toPinId === pinId)
      );
      if (!hasWire && !hasPull) {
        pushIssue({
          id: `erc-float-pin-${mcu.id}-${pinId}`,
          ruleId: 'floating-digital-input',
          severity: 'warning',
          title: `Floating digital input on pin ${pinId}`,
          componentId: mcu.id,
          componentLabel: `${getComponentLabel(mcu)} · Pin ${pinId}`,
          metric: 'INPUT',
          explanation: `Pin ${pinId} is configured as INPUT in C++ with no pull-up/pull-down resistor or active sensor attached, causing unpredictable readings; switch to INPUT_PULLUP or tie via a 10 kΩ resistor.`,
        });
      }
    }
  }

  // =========================================================================
  // RULE 5: Bare Digital / Analog DIP ICs Missing 100 nF Decoupling Cap across VCC-GND
  // =========================================================================
  // Collect all decoupling capacitor (netA, netB) pairs on strict netlist
  const decouplingPairs: { netA: string; netB: string }[] = [];
  for (const c of components) {
    if (!isDecouplingCapacitorType(c.type)) continue;
    const def = COMPONENT_MAP[c.type];
    if (!def || def.pins.length < 2) continue;
    decouplingPairs.push({
      netA: strictNet.getNetRoot(c.id, def.pins[0].id),
      netB: strictNet.getNetRoot(c.id, def.pins[1].id),
    });
  }

  for (const c of components) {
    const def = COMPONENT_MAP[c.type];
    if (!def?.dipIcSpec) continue;
    const vccPin = def.pins.find((p) => p.role === 'power');
    const gndPin = def.pins.find((p) => p.role === 'gnd');
    if (!vccPin || !gndPin) continue;

    const vccNet = strictNet.getNetRoot(c.id, vccPin.id);
    const gndNet = strictNet.getNetRoot(c.id, gndPin.id);

    // Only flag ICs that are actually wired to power and ground
    const isPowered = powerNetVoltage.has(vccNet) && gndNets.has(gndNet);
    if (!isPowered) continue;

    const hasDecoupling = decouplingPairs.some(
      (cap) =>
        (cap.netA === vccNet && cap.netB === gndNet) ||
        (cap.netB === vccNet && cap.netA === gndNet)
    );

    if (!hasDecoupling) {
      pushIssue({
        id: `erc-decoupling-${c.id}`,
        ruleId: 'missing-decoupling-cap',
        severity: 'warning',
        title: 'IC missing 100 nF decoupling capacitor',
        componentId: c.id,
        componentLabel: getComponentLabel(c),
        metric: 'VCC–GND',
        explanation:
          'High-speed switching transients on breadboard jumper wires dip local VCC and cause glitches or resets; place a 100 nF (104) ceramic capacitor directly across this IC’s VCC and GND pins.',
      });
    }
  }

  // =========================================================================
  // RULE 6: Standard (Non-Logic-Level) MOSFET Driven by 5V or 3.3V GPIO Pin
  // =========================================================================
  for (const c of components) {
    if (!STANDARD_NON_LOGIC_MOSFETS.has(c.type)) continue;
    const def = COMPONENT_MAP[c.type];
    if (!def) continue;
    const gateNet = strictNet.getNetRoot(c.id, 'G');

    // Find driver either directly on Gate net OR across a series gate resistor
    const candidateDrivers: SupplySourceInfo[] = [...(strictSourcesByNet.get(gateNet) ?? [])];
    for (const r of getResistorsOnNet(gateNet)) {
      const other = r.net1 === gateNet ? r.net2 : r.net1;
      candidateDrivers.push(...(strictSourcesByNet.get(other) ?? []));
    }

    const lowVoltageDriver = candidateDrivers.find(
      (src) => (src.kind === 'mcu-gpio' || src.kind === 'ic-out') && src.voltage <= 5.5
    );

    if (lowVoltageDriver) {
      pushIssue({
        id: `erc-mosfet-vgs-${c.id}`,
        ruleId: 'non-logic-mosfet-gate',
        severity: 'warning',
        title: 'Non-logic-level MOSFET driven by 5V/3.3V GPIO',
        componentId: c.id,
        componentLabel: getComponentLabel(c),
        metric: `${lowVoltageDriver.voltage}V Gate`,
        explanation: `${def.partNumber || def.shortName} requires ~10V Vgs for full low-Rds(on) saturation and only partially turns on from ${lowVoltageDriver.voltage}V (${lowVoltageDriver.label}), causing overheating; swap to a logic-level MOSFET like IRLB8721 or IRL540N.`,
      });
    }
  }

  // Build final indexed report (critical issues first)
  issues.sort((a, b) => {
    if (a.severity === b.severity) return 0;
    return a.severity === 'critical' ? -1 : 1;
  });

  const byComponentId: Record<string, ErcIssue[]> = {};
  let criticalCount = 0;
  let warningCount = 0;

  for (const issue of issues) {
    if (issue.severity === 'critical') criticalCount++;
    else warningCount++;
    if (!byComponentId[issue.componentId]) byComponentId[issue.componentId] = [];
    byComponentId[issue.componentId].push(issue);
  }

  // Silence unused variable lint if closedSwitchNet is kept for future extensions
  void closedSwitchNet;

  return {
    issues,
    criticalCount,
    warningCount,
    byComponentId,
  };
}
