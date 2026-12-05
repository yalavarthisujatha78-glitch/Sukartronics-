import {
  ComponentCategory,
  ComponentDefinition,
  ComponentValueSpec,
  PackageVisualStyle,
  PinDefinition,
  PinRole,
} from '../types/circuit';
import { BREADBOARD_GEOMETRIES, buildBreadboardPins } from '../utils/breadboard';
import { formatOhms } from '../utils/componentValues';

function makeDipPins(pinNames: string[]): { width: number; height: number; pins: PinDefinition[] } {
  const half = Math.ceil(pinNames.length / 2);
  const spacing = 16;
  const width = Math.max(88, half * spacing + 24);
  const height = 68;
  const startX = (width - (half - 1) * spacing) / 2;
  const pins: PinDefinition[] = [];

  for (let i = 0; i < half; i++) {
    const label = pinNames[i] || `P${i + 1}`;
    const role: PinRole = /GND|VSS/i.test(label)
      ? 'gnd'
      : /VCC|VDD|V\+/i.test(label)
      ? 'power'
      : 'signal';
    pins.push({ id: label, label, x: Math.round(startX + i * spacing), y: height - 6, role });
  }
  for (let i = half; i < pinNames.length; i++) {
    const topIdx = half - 1 - (i - half);
    const label = pinNames[i] || `P${i + 1}`;
    const role: PinRole = /GND|VSS/i.test(label)
      ? 'gnd'
      : /VCC|VDD|V\+/i.test(label)
      ? 'power'
      : 'signal';
    pins.push({ id: label, label, x: Math.round(startX + topIdx * spacing), y: 6, role });
  }
  return { width, height, pins };
}

function makeDipPart(
  type: string,
  name: string,
  partNumber: string,
  sublabel: string,
  description: string,
  pinNames: string[],
  tags: string[],
  accentColor = '#F59E0B',
  category: ComponentCategory = 'ics',
  valueSpec?: ComponentValueSpec,
  defaultProps?: Record<string, string | number | boolean>
): ComponentDefinition {
  const layout = makeDipPins(pinNames);
  return {
    type,
    name,
    shortName: partNumber,
    partNumber,
    packageCode: `DIP-${pinNames.length}`,
    category,
    description,
    tags,
    width: layout.width,
    height: layout.height,
    pins: layout.pins,
    dipIcSpec: {
      marking: partNumber,
      sublabel,
      pinCount: pinNames.length,
      packageType: `DIP-${pinNames.length}`,
      accentColor,
    },
    valueSpec,
    defaultProps,
  };
}

function makeAxialPart(
  type: string,
  name: string,
  partNumber: string,
  badgeText: string,
  description: string,
  category: ComponentCategory,
  tags: string[],
  pcbColor: string,
  accentColor: string,
  pinLabels: [string, string] = ['1', '2'],
  bodyShape: 'rect' | 'glass' | 'can' = 'rect',
  valueSpec?: ComponentValueSpec,
  defaultProps?: Record<string, string | number | boolean>
): ComponentDefinition {
  return {
    type,
    name,
    shortName: badgeText,
    partNumber,
    packageCode: 'Axial',
    category,
    description,
    tags,
    width: 84,
    height: 32,
    pins: [
      { id: pinLabels[0], label: pinLabels[0], x: 6, y: 16, role: 'passive' },
      { id: pinLabels[1], label: pinLabels[1], x: 78, y: 16, role: 'passive' },
    ],
    packageSpec: {
      style: 'axial',
      pcbColor,
      accentColor,
      badgeText,
      bodyShape,
    },
    valueSpec,
    defaultProps,
  };
}

function makeRadialPart(
  type: string,
  name: string,
  partNumber: string,
  badgeText: string,
  sublabel: string,
  description: string,
  category: ComponentCategory,
  tags: string[],
  pcbColor: string,
  accentColor: string,
  bodyShape: 'can' | 'disc' | 'box' | 'round' = 'can',
  pinLabels: [string, string] = ['1', '2'],
  valueSpec?: ComponentValueSpec,
  defaultProps?: Record<string, string | number | boolean>
): ComponentDefinition {
  return {
    type,
    name,
    shortName: badgeText,
    partNumber,
    packageCode: bodyShape === 'disc' ? 'Radial Disc' : bodyShape === 'box' ? 'Box' : 'Radial',
    category,
    description,
    tags,
    width: 58,
    height: 62,
    pins: [
      { id: pinLabels[0], label: pinLabels[0], x: 20, y: 56, role: pinLabels[0] === '+' ? 'power' : 'passive' },
      { id: pinLabels[1], label: pinLabels[1], x: 38, y: 56, role: pinLabels[1] === '-' ? 'gnd' : 'passive' },
    ],
    packageSpec: {
      style: 'radial',
      pcbColor,
      accentColor,
      badgeText,
      sublabel,
      bodyShape,
    },
    valueSpec,
    defaultProps,
  };
}

function makeThreePinPart(
  type: string,
  name: string,
  partNumber: string,
  sublabel: string,
  description: string,
  category: ComponentCategory,
  style: 'to220' | 'to92',
  pinLabels: [string, string, string],
  tags: string[],
  accentColor = '#F59E0B',
  valueSpec?: ComponentValueSpec,
  defaultProps?: Record<string, string | number | boolean>
): ComponentDefinition {
  const isTo220 = style === 'to220';
  const w = isTo220 ? 58 : 48;
  const h = isTo220 ? 74 : 58;
  const xs = isTo220 ? [15, 29, 43] : [13, 24, 35];
  return {
    type,
    name,
    shortName: partNumber,
    partNumber,
    packageCode: isTo220 ? 'TO-220' : 'TO-92',
    category,
    description,
    tags,
    width: w,
    height: h,
    pins: pinLabels.map((lbl, idx) => ({
      id: lbl,
      label: lbl,
      x: xs[idx],
      y: h - 6,
      role: /GND|S|E/i.test(lbl) ? 'gnd' : /VIN|OUT|VOUT|D|C/i.test(lbl) ? 'power' : 'signal',
    })),
    packageSpec: {
      style,
      accentColor,
      badgeText: partNumber,
      sublabel,
    },
    valueSpec,
    defaultProps,
  };
}

function makeModulePart(
  type: string,
  name: string,
  partNumber: string,
  sublabel: string,
  description: string,
  category: ComponentCategory,
  pinNames: string[],
  pcbColor: string,
  accentColor: string,
  tags: string[],
  style: PackageVisualStyle = 'module',
  bodyShape: 'rect' | 'round' | 'can' = 'rect',
  valueSpec?: ComponentValueSpec,
  defaultProps?: Record<string, string | number | boolean>
): ComponentDefinition {
  const w = Math.max(82, pinNames.length * 16 + 22);
  const h = style === 'display' ? 88 : 68;
  const startX = (w - (pinNames.length - 1) * 15) / 2;
  const pins: PinDefinition[] = pinNames.map((lbl, idx) => ({
    id: lbl,
    label: lbl,
    x: Math.round(startX + idx * 15),
    y: h - 6,
    role: /GND|VSS/i.test(lbl) ? 'gnd' : /VCC|VIN|5V|3V3|V\+/i.test(lbl) ? 'power' : 'signal',
  }));
  return {
    type,
    name,
    shortName: partNumber,
    partNumber,
    packageCode: style === 'display' ? 'Display' : 'Breakout',
    category,
    description,
    tags,
    width: w,
    height: h,
    pins,
    packageSpec: {
      style,
      pcbColor,
      accentColor,
      badgeText: partNumber,
      sublabel,
      bodyShape,
    },
    valueSpec,
    defaultProps,
  };
}

function makeBoardPart(
  type: string,
  name: string,
  partNumber: string,
  sublabel: string,
  description: string,
  pcbColor: string,
  accentColor: string,
  topPins: string[],
  botPins: string[],
  tags: string[],
  chip: string,
  arch: 'AVR' | 'Xtensa' | 'RISC-V' | 'ARM-M0+' | 'ARM-M0' | 'ARM-M33',
  clockMHz: number,
  flashKB: number,
  sramKB: number
): ComponentDefinition {
  const cols = Math.max(topPins.length, botPins.length);
  const w = Math.max(150, cols * 16 + 34);
  const h = 92;
  const startX = 28;
  const pins: PinDefinition[] = [];
  topPins.forEach((lbl, i) => {
    pins.push({
      id: lbl,
      label: lbl,
      x: startX + i * 16,
      y: 8,
      role: /GND/i.test(lbl) ? 'gnd' : /5V|3V3|VIN|VCC/i.test(lbl) ? 'power' : 'digital',
    });
  });
  botPins.forEach((lbl, i) => {
    pins.push({
      id: lbl,
      label: lbl,
      x: startX + i * 16,
      y: h - 8,
      role: /GND/i.test(lbl) ? 'gnd' : /5V|3V3|VIN|VCC/i.test(lbl) ? 'power' : 'analog',
    });
  });

  return {
    type,
    name,
    shortName: partNumber,
    partNumber,
    packageCode: 'Dev Board',
    category: 'boards',
    description,
    tags,
    width: w,
    height: h,
    pins,
    isMicrocontroller: true,
    mcuSpec: {
      architecture: arch,
      chip,
      flashBytes: flashKB * 1024,
      sramBytes: sramKB * 1024,
      clockMHz,
      voltage: arch === 'AVR' ? 5 : 3.3,
      digitalPins: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
      analogPins: ['A0', 'A1', 'A2', 'A3', 'A4', 'A5'],
    },
    packageSpec: {
      style: 'board',
      pcbColor,
      accentColor,
      badgeText: partNumber,
      sublabel,
    },
    defaultProps: { clockMHz },
  };
}

// ============================================================================
// 1. UPGRADED BREADBOARD & PROTOTYPING FAMILY (3 NEW)
// ============================================================================
const BREADBOARD_FAMILY: ComponentDefinition[] = [
  {
    type: 'breadboard-full',
    name: 'Full-Size 830-Point Breadboard',
    shortName: 'Breadboard 830',
    partNumber: 'BB-830',
    packageCode: '830-Tie',
    category: 'passive',
    description:
      'Full-size 830 tie-point solderless breadboard with dual +/- power rails, 26 columns (A-J), center DIP ravine, auto pin contact, and built-in rail power option.',
    tags: ['breadboard', 'proto', '830', 'solderless', 'rails', 'board', 'passive'],
    width: BREADBOARD_GEOMETRIES['breadboard-full'].width,
    height: BREADBOARD_GEOMETRIES['breadboard-full'].height,
    pins: buildBreadboardPins('breadboard-full'),
    defaultProps: { bridgeRails: true, railPowerOn: false, boardFinish: 'ivory' },
  },
  {
    type: 'breadboard-tiny',
    name: 'Mini 170-Point Breadboard',
    shortName: 'Mini BB-170',
    partNumber: 'SYB-170',
    packageCode: '170-Tie',
    category: 'passive',
    description:
      'Compact 170 tie-point mini solderless breadboard with 10 dual 5-hole terminal columns across a center DIP ravine.',
    tags: ['breadboard', 'mini', '170', 'syb-170', 'proto', 'solderless', 'passive'],
    width: BREADBOARD_GEOMETRIES['breadboard-tiny'].width,
    height: BREADBOARD_GEOMETRIES['breadboard-tiny'].height,
    pins: buildBreadboardPins('breadboard-tiny'),
    defaultProps: { boardFinish: 'teal' },
  },
  makeModulePart(
    'breadboard-power-mb102',
    'MB102 Breadboard Power Supply (3.3V/5V)',
    'MB102',
    '3.3V / 5V Dual',
    'Snap-on dual-rail breadboard power supply module delivering regulated 5V and 3.3V up to 700mA.',
    'power',
    ['+5V', 'GND1', '+3V3', 'GND2'],
    '#18181B',
    '#EF4444',
    ['breadboard', 'mb102', 'power', '5v', '3.3v', 'supply', 'regulator'],
    'module',
    'rect',
    { propKey: 'voltage', label: 'Rail V', inputType: 'number', unit: 'V', min: 1.8, max: 12, step: 0.1, presets: [3.3, 5] },
    { voltage: 5 }
  ),
];

// ============================================================================
// 2. PRECISION E24 RESISTORS & POWER RESISTORS (92 PARTS)
// ============================================================================
const E24_OHM_VALUES: number[] = [
  1, 1.5, 2.2, 3.3, 4.7, 5.6, 6.8, 8.2,
  10, 12, 15, 18, 20, 22, 27, 33, 39, 47, 51, 56, 68, 75, 82,
  100, 120, 150, 180, 200, 220, 240, 270, 300, 330, 390, 470, 510, 560, 680, 750, 820,
  1000, 1200, 1500, 1800, 2000, 2200, 2700, 3300, 3900, 4700, 5100, 5600, 6800, 7500, 8200,
  10000, 12000, 15000, 18000, 20000, 22000, 27000, 33000, 39000, 47000, 51000, 56000, 68000, 75000, 82000,
  100000, 150000, 220000, 330000, 470000, 680000, 1000000, 2200000, 4700000, 10000000,
];

const RESISTOR_CATALOG: ComponentDefinition[] = [
  ...E24_OHM_VALUES.map((ohms) => {
    const label = formatOhms(ohms);
    const slug = String(ohms).replace('.', 'p');
    return makeAxialPart(
      `res-${slug}r`,
      `Resistor ${label} (1/4W 1%)`,
      `MF-${label}`,
      label,
      `Precision 1% metal-film axial resistor rated at ${label}, 0.25W.`,
      'passive',
      ['resistor', 'ohm', 'e24', 'metal-film', 'passive', label.toLowerCase()],
      '#2563EB',
      '#F59E0B',
      ['1', '2'],
      'rect',
      { propKey: 'ohms', label: 'Resistance', inputType: 'number', unit: 'Ω', min: 0.1, max: 10000000, step: 10, presets: [100, 220, 1000, 4700, 10000] },
      { ohms }
    );
  }),
  ...[
    { slug: '0p1-5w', ohms: 0.1, watts: '5W' },
    { slug: '0p22-5w', ohms: 0.22, watts: '5W' },
    { slug: '0p47-5w', ohms: 0.47, watts: '5W' },
    { slug: '1-5w', ohms: 1, watts: '5W' },
    { slug: '2p2-5w', ohms: 2.2, watts: '5W' },
    { slug: '4p7-5w', ohms: 4.7, watts: '5W' },
    { slug: '10-5w', ohms: 10, watts: '5W' },
    { slug: '22-5w', ohms: 22, watts: '5W' },
    { slug: '47-10w', ohms: 47, watts: '10W' },
    { slug: '100-10w', ohms: 100, watts: '10W' },
    { slug: '220-10w', ohms: 220, watts: '10W' },
    { slug: '1k-10w', ohms: 1000, watts: '10W' },
  ].map((pr) => {
    const label = formatOhms(pr.ohms);
    return makeAxialPart(
      `res-pw-${pr.slug}`,
      `Power Resistor ${label} ${pr.watts}`,
      `SQP-${pr.watts}`,
      `${label} ${pr.watts}`,
      `Cement ceramic wirewound power resistor rated ${label} at ${pr.watts} for current sensing and load banks.`,
      'passive',
      ['resistor', 'power-resistor', 'wirewound', 'cement', 'shunt', pr.watts.toLowerCase()],
      '#E2E8F0',
      '#0F172A',
      ['1', '2'],
      'rect',
      { propKey: 'ohms', label: 'Resistance', inputType: 'number', unit: 'Ω', min: 0.01, max: 10000, step: 0.1 },
      { ohms: pr.ohms }
    );
  }),
];

// ============================================================================
// 3. CAPACITORS — CERAMIC, ELECTROLYTIC, FILM, TANTALUM, SUPERCAP (96 PARTS)
// ============================================================================
const CERAMIC_VALUES: { val: number; unit: 'pF' | 'nF' | 'µF'; code: string }[] = [
  { val: 1, unit: 'pF', code: '1R0' }, { val: 2.2, unit: 'pF', code: '2R2' }, { val: 4.7, unit: 'pF', code: '4R7' },
  { val: 10, unit: 'pF', code: '100' }, { val: 12, unit: 'pF', code: '120' }, { val: 15, unit: 'pF', code: '150' },
  { val: 18, unit: 'pF', code: '180' }, { val: 22, unit: 'pF', code: '220' }, { val: 27, unit: 'pF', code: '270' },
  { val: 33, unit: 'pF', code: '330' }, { val: 47, unit: 'pF', code: '470' }, { val: 68, unit: 'pF', code: '680' },
  { val: 100, unit: 'pF', code: '101' }, { val: 150, unit: 'pF', code: '151' }, { val: 220, unit: 'pF', code: '221' },
  { val: 330, unit: 'pF', code: '331' }, { val: 470, unit: 'pF', code: '471' }, { val: 680, unit: 'pF', code: '681' },
  { val: 1, unit: 'nF', code: '102' }, { val: 2.2, unit: 'nF', code: '222' }, { val: 4.7, unit: 'nF', code: '472' },
  { val: 10, unit: 'nF', code: '103' }, { val: 22, unit: 'nF', code: '223' }, { val: 33, unit: 'nF', code: '333' },
  { val: 47, unit: 'nF', code: '473' }, { val: 68, unit: 'nF', code: '683' }, { val: 100, unit: 'nF', code: '104' },
  { val: 220, unit: 'nF', code: '224' }, { val: 470, unit: 'nF', code: '474' }, { val: 1, unit: 'µF', code: '105' },
  { val: 4.7, unit: 'µF', code: '475' }, { val: 10, unit: 'µF', code: '106' },
];

const ELECTROLYTIC_VALUES: { val: number; v: number }[] = [
  { val: 1, v: 50 }, { val: 2.2, v: 50 }, { val: 3.3, v: 50 }, { val: 4.7, v: 50 },
  { val: 10, v: 25 }, { val: 10, v: 50 }, { val: 22, v: 25 }, { val: 22, v: 50 },
  { val: 33, v: 25 }, { val: 47, v: 16 }, { val: 47, v: 25 }, { val: 47, v: 50 },
  { val: 68, v: 25 }, { val: 100, v: 16 }, { val: 100, v: 25 }, { val: 100, v: 50 },
  { val: 220, v: 16 }, { val: 220, v: 25 }, { val: 220, v: 50 }, { val: 330, v: 25 },
  { val: 470, v: 16 }, { val: 470, v: 25 }, { val: 470, v: 50 }, { val: 680, v: 25 },
  { val: 1000, v: 16 }, { val: 1000, v: 25 }, { val: 1000, v: 50 }, { val: 2200, v: 16 },
  { val: 2200, v: 25 }, { val: 3300, v: 25 }, { val: 4700, v: 16 }, { val: 10000, v: 16 },
];

const FILM_VALUES: { val: number; unit: 'nF' | 'µF'; v: number }[] = [
  { val: 10, unit: 'nF', v: 100 }, { val: 22, unit: 'nF', v: 100 }, { val: 47, unit: 'nF', v: 100 },
  { val: 100, unit: 'nF', v: 250 }, { val: 220, unit: 'nF', v: 250 }, { val: 330, unit: 'nF', v: 250 },
  { val: 470, unit: 'nF', v: 250 }, { val: 680, unit: 'nF', v: 250 }, { val: 1, unit: 'µF', v: 250 },
  { val: 2.2, unit: 'µF', v: 250 }, { val: 3.3, unit: 'µF', v: 250 }, { val: 4.7, unit: 'µF', v: 250 },
  { val: 100, unit: 'nF', v: 630 }, { val: 220, unit: 'nF', v: 630 }, { val: 470, unit: 'nF', v: 630 },
  { val: 1, unit: 'µF', v: 400 },
];

const TANTALUM_AND_SUPERCAP: ComponentDefinition[] = [
  ...[1, 2.2, 4.7, 10, 22, 33, 47, 100, 220].map((val) =>
    makeRadialPart(
      `cap-tant-${String(val).replace('.', 'p')}u`,
      `Tantalum Capacitor ${val}µF 16V`,
      `TANT-${val}uF`,
      `${val}µF`,
      '16V TANT',
      `Low-ESR solid dipped tantalum polarized capacitor (${val}µF / 16V).`,
      'passive',
      ['capacitor', 'tantalum', 'polarized', 'low-esr', 'passive'],
      '#CA8A04',
      '#FEF08A',
      'disc',
      ['+', '-'],
      { propKey: 'capacitance', label: 'Capacitance', inputType: 'number', unit: 'µF', units: ['µF', 'mF'], unitPropKey: 'unit', min: 0.1, max: 1000, step: 1 },
      { capacitance: val, unit: 'µF' }
    )
  ),
  ...[
    { slug: '0p22f', val: 0.22, v: '5.5V' },
    { slug: '0p47f', val: 0.47, v: '5.5V' },
    { slug: '1p5f', val: 1.5, v: '5.5V' },
    { slug: '2p7f', val: 2.7, v: '2.7V' },
    { slug: '5f', val: 5, v: '2.7V' },
    { slug: '10f', val: 10, v: '2.7V' },
    { slug: '25f', val: 25, v: '2.7V' },
  ].map((sc) =>
    makeRadialPart(
      `cap-super-${sc.slug}`,
      `Supercapacitor ${sc.val}F ${sc.v}`,
      `EDLC-${sc.val}F`,
      `${sc.val}F`,
      sc.v,
      `High-density electric double-layer supercapacitor (${sc.val}F @ ${sc.v}) for RTC backup and burst power.`,
      'passive',
      ['supercapacitor', 'capacitor', 'edlc', 'backup', 'farad', 'passive'],
      '#0F766E',
      '#5EEAD4',
      'can',
      ['+', '-'],
      { propKey: 'capacitance', label: 'Capacitance', inputType: 'number', unit: 'F', units: ['mF', 'F'], unitPropKey: 'unit', min: 0.1, max: 500, step: 0.1 },
      { capacitance: sc.val, unit: 'F' }
    )
  ),
];

const CAPACITOR_CATALOG: ComponentDefinition[] = [
  ...CERAMIC_VALUES.map((c) =>
    makeRadialPart(
      `cap-cer-${c.code}`,
      `Ceramic Capacitor ${c.val}${c.unit} (${c.code})`,
      `C-${c.code}`,
      `${c.val}${c.unit}`,
      c.code,
      `MLCC / ceramic disc capacitor rated ${c.val}${c.unit} (EIA code ${c.code}, 50V).`,
      'passive',
      ['capacitor', 'ceramic', 'mlcc', 'decoupling', c.code, 'passive'],
      '#D97706',
      '#FEF3C7',
      'disc',
      ['1', '2'],
      { propKey: 'capacitance', label: 'Capacitance', inputType: 'number', unit: c.unit, units: ['pF', 'nF', 'µF'], unitPropKey: 'unit', min: 0.5, max: 10000, step: 1 },
      { capacitance: c.val, unit: c.unit }
    )
  ),
  ...ELECTROLYTIC_VALUES.map((c) =>
    makeRadialPart(
      `cap-elec-${String(c.val).replace('.', 'p')}u-${c.v}v`,
      `Electrolytic Cap ${c.val}µF ${c.v}V`,
      `EL-${c.val}u/${c.v}V`,
      `${c.val}µF`,
      `${c.v}V`,
      `Polarized radial aluminum electrolytic bulk capacitor (${c.val}µF, ${c.v}V DC).`,
      'passive',
      ['capacitor', 'electrolytic', 'polarized', 'filter', 'bulk', 'passive'],
      '#1D4ED8',
      '#93C5FD',
      'can',
      ['+', '-'],
      { propKey: 'capacitance', label: 'Capacitance', inputType: 'number', unit: 'µF', units: ['µF', 'mF'], unitPropKey: 'unit', min: 0.47, max: 100000, step: 1 },
      { capacitance: c.val, unit: 'µF' }
    )
  ),
  ...FILM_VALUES.map((c) =>
    makeRadialPart(
      `cap-film-${String(c.val).replace('.', 'p')}${c.unit === 'nF' ? 'n' : 'u'}-${c.v}v`,
      `Polypropylene Film Cap ${c.val}${c.unit} ${c.v}V`,
      `MKP-${c.val}${c.unit}`,
      `${c.val}${c.unit}`,
      `${c.v}V MKP`,
      `Non-polarized metallized polypropylene film capacitor (${c.val}${c.unit} / ${c.v}V) for audio & snubbers.`,
      'passive',
      ['capacitor', 'film', 'mkp', 'audio', 'snubber', 'passive'],
      '#B91C1C',
      '#FCA5A5',
      'box',
      ['1', '2'],
      { propKey: 'capacitance', label: 'Capacitance', inputType: 'number', unit: c.unit, units: ['nF', 'µF'], unitPropKey: 'unit', min: 1, max: 1000, step: 1 },
      { capacitance: c.val, unit: c.unit }
    )
  ),
  ...TANTALUM_AND_SUPERCAP,
];

// ============================================================================
// 4. INDUCTORS, CHOKES, CRYSTALS & OSCILLATORS (70 PARTS)
// ============================================================================
const INDUCTOR_VALUES: { val: number; unit: 'µH' | 'mH' }[] = [
  { val: 1, unit: 'µH' }, { val: 2.2, unit: 'µH' }, { val: 3.3, unit: 'µH' }, { val: 4.7, unit: 'µH' },
  { val: 6.8, unit: 'µH' }, { val: 10, unit: 'µH' }, { val: 15, unit: 'µH' }, { val: 22, unit: 'µH' },
  { val: 33, unit: 'µH' }, { val: 47, unit: 'µH' }, { val: 68, unit: 'µH' }, { val: 100, unit: 'µH' },
  { val: 150, unit: 'µH' }, { val: 220, unit: 'µH' }, { val: 330, unit: 'µH' }, { val: 470, unit: 'µH' },
  { val: 680, unit: 'µH' }, { val: 1, unit: 'mH' }, { val: 2.2, unit: 'mH' }, { val: 3.3, unit: 'mH' },
  { val: 4.7, unit: 'mH' }, { val: 10, unit: 'mH' }, { val: 22, unit: 'mH' }, { val: 47, unit: 'mH' },
  { val: 100, unit: 'mH' },
];

const CRYSTAL_FREQS: { slug: string; mhz: number; label: string }[] = [
  { slug: '32k', mhz: 0.032768, label: '32.768kHz' },
  { slug: '1m', mhz: 1, label: '1.000MHz' },
  { slug: '3p579m', mhz: 3.579, label: '3.579MHz' },
  { slug: '4m', mhz: 4, label: '4.000MHz' },
  { slug: '6m', mhz: 6, label: '6.000MHz' },
  { slug: '7p3728m', mhz: 7.3728, label: '7.3728MHz' },
  { slug: '8m', mhz: 8, label: '8.000MHz' },
  { slug: '10m', mhz: 10, label: '10.000MHz' },
  { slug: '11p0592m', mhz: 11.0592, label: '11.0592MHz' },
  { slug: '12m', mhz: 12, label: '12.000MHz' },
  { slug: '14p318m', mhz: 14.318, label: '14.318MHz' },
  { slug: '14p7456m', mhz: 14.7456, label: '14.7456MHz' },
  { slug: '18p432m', mhz: 18.432, label: '18.432MHz' },
  { slug: '20m', mhz: 20, label: '20.000MHz' },
  { slug: '24m', mhz: 24, label: '24.000MHz' },
  { slug: '25m', mhz: 25, label: '25.000MHz' },
  { slug: '26m', mhz: 26, label: '26.000MHz' },
  { slug: '27m', mhz: 27, label: '27.000MHz' },
  { slug: '32m', mhz: 32, label: '32.000MHz' },
  { slug: '40m', mhz: 40, label: '40.000MHz' },
  { slug: '48m', mhz: 48, label: '48.000MHz' },
  { slug: '50m', mhz: 50, label: '50.000MHz' },
];

const INDUCTOR_AND_CRYSTAL_CATALOG: ComponentDefinition[] = [
  ...INDUCTOR_VALUES.map((l) =>
    makeAxialPart(
      `ind-${String(l.val).replace('.', 'p')}${l.unit === 'µH' ? 'uh' : 'mh'}`,
      `Inductor ${l.val}${l.unit}`,
      `L-${l.val}${l.unit}`,
      `${l.val}${l.unit}`,
      `Fixed axial/toroidal wirewound inductor rated at ${l.val}${l.unit} for DC-DC converters and LC filters.`,
      'passive',
      ['inductor', 'coil', 'choke', 'lc', 'filter', 'passive'],
      '#0F766E',
      '#F59E0B',
      ['1', '2'],
      'rect',
      { propKey: 'inductance', label: 'Inductance', inputType: 'number', unit: l.unit, units: ['nH', 'µH', 'mH', 'H'], unitPropKey: 'unit', min: 0.1, max: 10000, step: 1 },
      { inductance: l.val, unit: l.unit }
    )
  ),
  ...[
    { slug: 'fb-600r', name: 'Ferrite Bead 600Ω @ 100MHz', pn: 'FB-600R', sub: 'EMI 600Ω' },
    { slug: 'fb-1k', name: 'Ferrite Bead 1kΩ @ 100MHz', pn: 'FB-1K', sub: 'EMI 1kΩ' },
    { slug: 'fb-120r', name: 'Ferrite Bead 120Ω @ 100MHz', pn: 'FB-120R', sub: 'EMI 120Ω' },
    { slug: 'choke-tor-47u', name: 'Toroidal Power Choke 47µH 5A', pn: 'TOR-47uH', sub: '47µH 5A' },
    { slug: 'choke-tor-100u', name: 'Toroidal Power Choke 100µH 3A', pn: 'TOR-100uH', sub: '100µH 3A' },
    { slug: 'choke-tor-220u', name: 'Toroidal Power Choke 220µH 3A', pn: 'TOR-220uH', sub: '220µH 3A' },
    { slug: 'choke-cm-10m', name: 'Common-Mode Choke 10mH', pn: 'CMC-10mH', sub: 'AC EMI' },
    { slug: 'choke-cm-22m', name: 'Common-Mode Choke 22mH', pn: 'CMC-22mH', sub: 'AC EMI' },
    { slug: 'ptc-500ma', name: 'PTC Resettable Fuse 500mA', pn: 'RXEF050', sub: '500mA PTC' },
    { slug: 'ptc-1a', name: 'PTC Resettable Fuse 1A', pn: 'RXEF110', sub: '1A PTC' },
    { slug: 'ptc-2a', name: 'PTC Resettable Fuse 2A', pn: 'RXEF200', sub: '2A PTC' },
    { slug: 'fuse-5a', name: '5A Fast-Blow Glass Fuse', pn: 'F5A-250V', sub: '5A 250V' },
    { slug: 'fuse-10a', name: '10A Fast-Blow Glass Fuse', pn: 'F10A-250V', sub: '10A 250V' },
    { slug: 'ntc-100k', name: '100kΩ 3950 NTC Thermistor', pn: 'NTC-100K', sub: '3D Printer' },
    { slug: 'ntc-5d9', name: 'NTC Inrush Current Limiter 5Ω', pn: 'NTC-5D9', sub: 'Inrush 5Ω' },
  ].map((p) =>
    makeAxialPart(
      `pass-${p.slug}`,
      p.name,
      p.pn,
      p.sub,
      `${p.name} protection and EMI suppression passive component.`,
      'passive',
      ['passive', 'filter', 'emi', 'choke', 'fuse', 'protection', p.pn.toLowerCase()],
      '#334155',
      '#F59E0B',
      ['1', '2'],
      p.slug.includes('fuse') ? 'glass' : 'rect'
    )
  ),
  ...CRYSTAL_FREQS.map((c) =>
    makeRadialPart(
      `xtal-${c.slug}`,
      `Quartz Crystal ${c.label}`,
      `HC49-${c.slug.toUpperCase()}`,
      c.label.replace('MHz', 'M').replace('kHz', 'k'),
      'HC-49S',
      `High-stability quartz crystal resonator (${c.label}, 20pF load capacitance).`,
      'passive',
      ['crystal', 'quartz', 'clock', 'oscillator', 'mhz', c.label.toLowerCase()],
      '#CBD5E1',
      '#0F172A',
      'can',
      ['X1', 'X2'],
      { propKey: 'frequencyMHz', label: 'Frequency', inputType: 'number', unit: 'MHz', min: 0.01, max: 200, step: 0.5 },
      { frequencyMHz: c.mhz }
    )
  ),
  ...[
    { slug: 'osc-16m', name: '16MHz Active Clock Oscillator', pn: 'OSC-16M', mhz: 16 },
    { slug: 'osc-25m', name: '25MHz Active Clock Oscillator', pn: 'OSC-25M', mhz: 25 },
    { slug: 'osc-50m', name: '50MHz Active Clock Oscillator', pn: 'OSC-50M', mhz: 50 },
    { slug: 'osc-100m', name: '100MHz Active MEMS Oscillator', pn: 'OSC-100M', mhz: 100 },
    { slug: 'res-cer-4m', name: '4MHz Ceramic Resonator (3-Pin)', pn: 'ZTT-4.00', mhz: 4 },
    { slug: 'res-cer-8m', name: '8MHz Ceramic Resonator (3-Pin)', pn: 'ZTT-8.00', mhz: 8 },
    { slug: 'res-cer-16m', name: '16MHz Ceramic Resonator (3-Pin)', pn: 'ZTT-16.00', mhz: 16 },
    { slug: 'res-cer-20m', name: '20MHz Ceramic Resonator (3-Pin)', pn: 'ZTT-20.00', mhz: 20 },
  ].map((o) =>
    makeModulePart(
      `clk-${o.slug}`,
      o.name,
      o.pn,
      `${o.mhz} MHz`,
      `${o.name} precision timing source with TTL/CMOS square-wave output.`,
      'passive',
      ['EN', 'GND', 'OUT', 'VCC'],
      '#475569',
      '#38BDF8',
      ['oscillator', 'clock', 'resonator', 'timing', 'passive'],
      'module',
      'can',
      { propKey: 'frequencyMHz', label: 'Freq', inputType: 'number', unit: 'MHz', min: 1, max: 200, step: 1 },
      { frequencyMHz: o.mhz }
    )
  ),
];

// ============================================================================
// 5. 74HC / 74LS / 74HCT / CD4000 DIGITAL LOGIC IC FAMILIES (140 PARTS)
// ============================================================================
const LOGIC_14_PINS = ['1A', '1B', '1Y', '2A', '2B', '2Y', 'GND', '3Y', '3A', '3B', '4Y', '4A', '4B', 'VCC'];
const LOGIC_16_PINS = ['D0', 'D1', 'D2', 'D3', 'Q0', 'Q1', 'Q2', 'GND', 'Q3', 'CLK', 'EN', 'MR', 'A0', 'A1', 'A2', 'VCC'];
const LOGIC_20_PINS = ['OE', 'D0', 'Q0', 'D1', 'Q1', 'D2', 'Q2', 'D3', 'Q3', 'GND', 'CLK', 'Q4', 'D4', 'Q5', 'D5', 'Q6', 'D6', 'Q7', 'D7', 'VCC'];

const LOGIC_IC_SPECS: [string, string, string, number, string][] = [
  // 74HC Series
  ['74HC03', 'Quad 2-Input NAND (Open-Drain)', 'QUAD NAND OD', 14, '#38BDF8'],
  ['74HC05', 'Hex Inverter (Open-Drain)', 'HEX INV OD', 14, '#38BDF8'],
  ['74HC10', 'Triple 3-Input NAND Gate', '3x3 NAND', 14, '#38BDF8'],
  ['74HC11', 'Triple 3-Input AND Gate', '3x3 AND', 14, '#38BDF8'],
  ['74HC20', 'Dual 4-Input NAND Gate', '2x4 NAND', 14, '#38BDF8'],
  ['74HC21', 'Dual 4-Input AND Gate', '2x4 AND', 14, '#38BDF8'],
  ['74HC27', 'Triple 3-Input NOR Gate', '3x3 NOR', 14, '#38BDF8'],
  ['74HC30', '8-Input NAND Gate', '8-IN NAND', 14, '#38BDF8'],
  ['74HC42', 'BCD to Decimal Decoder', 'BCD DECODER', 16, '#38BDF8'],
  ['74HC73', 'Dual JK Flip-Flop w/ Reset', 'DUAL JK FF', 14, '#A78BFA'],
  ['74HC75', '4-Bit Bistable D Latch', '4B D LATCH', 16, '#A78BFA'],
  ['74HC85', '4-Bit Magnitude Comparator', '4B COMP', 16, '#38BDF8'],
  ['74HC107', 'Dual JK Flip-Flop', 'DUAL JK FF', 14, '#A78BFA'],
  ['74HC109', 'Dual J-Kbar Flip-Flop', 'DUAL JK FF', 16, '#A78BFA'],
  ['74HC112', 'Dual Neg-Edge JK Flip-Flop', 'DUAL JK FF', 16, '#A78BFA'],
  ['74HC123', 'Dual Retriggerable Monostable', 'DUAL ONESHOT', 16, '#F59E0B'],
  ['74HC125', 'Quad Tri-State Buffer (Act Low)', 'QUAD BUF', 14, '#38BDF8'],
  ['74HC126', 'Quad Tri-State Buffer (Act High)', 'QUAD BUF', 14, '#38BDF8'],
  ['74HC132', 'Quad 2-Input Schmitt NAND', 'SCHMITT NAND', 14, '#38BDF8'],
  ['74HC139', 'Dual 2-to-4 Line Decoder', 'DUAL 2-4 DEC', 16, '#38BDF8'],
  ['74HC147', '10-to-4 Priority Encoder', 'PRI ENCODER', 16, '#38BDF8'],
  ['74HC148', '8-to-3 Priority Encoder', '8-3 ENCODER', 16, '#38BDF8'],
  ['74HC151', '8-to-1 Data Selector / MUX', '8-1 MUX', 16, '#2DD4BF'],
  ['74HC153', 'Dual 4-to-1 Line Multiplexer', 'DUAL 4-1 MUX', 16, '#2DD4BF'],
  ['74HC154', '4-to-16 Line Decoder/Demux', '4-16 DECODER', 20, '#2DD4BF'],
  ['74HC157', 'Quad 2-to-1 Line Multiplexer', 'QUAD 2-1 MUX', 16, '#2DD4BF'],
  ['74HC158', 'Quad 2-to-1 Inverting MUX', 'QUAD INV MUX', 16, '#2DD4BF'],
  ['74HC160', 'Synchronous BCD Decade Counter', 'BCD COUNTER', 16, '#A78BFA'],
  ['74HC161', '4-Bit Synchronous Binary Counter', '4B COUNTER', 16, '#A78BFA'],
  ['74HC162', 'Sync Decade Counter w/ Sync Clr', 'DEC COUNTER', 16, '#A78BFA'],
  ['74HC163', '4-Bit Sync Binary Counter', '4B COUNTER', 16, '#A78BFA'],
  ['74HC165', '8-Bit Parallel-In Shift Register', 'PISO 8B SR', 16, '#14B8A6'],
  ['74HC166', '8-Bit Parallel-Load Shift Reg', 'PISO SHIFT', 16, '#14B8A6'],
  ['74HC173', '4-Bit D-Type Register (3-State)', '4B D REG', 16, '#A78BFA'],
  ['74HC174', 'Hex D-Type Flip-Flop w/ Clear', 'HEX D FF', 16, '#A78BFA'],
  ['74HC175', 'Quad D-Type Flip-Flop w/ Clear', 'QUAD D FF', 16, '#A78BFA'],
  ['74HC191', '4-Bit Up/Down Binary Counter', 'UP/DN CNTR', 16, '#A78BFA'],
  ['74HC192', 'BCD Up/Down Counter', 'BCD UP/DN', 16, '#A78BFA'],
  ['74HC193', '4-Bit Binary Up/Down Counter', 'BIN UP/DN', 16, '#A78BFA'],
  ['74HC194', '4-Bit Bidirectional Shift Reg', 'BIDIR SHIFT', 16, '#14B8A6'],
  ['74HC238', '3-to-8 Line Decoder (Act High)', '3-8 DECODER', 16, '#2DD4BF'],
  ['74HC240', 'Octal Inverting Buffer/Driver', 'OCTAL INV', 20, '#38BDF8'],
  ['74HC244', 'Octal Non-Inverting Buffer', 'OCTAL BUF', 20, '#38BDF8'],
  ['74HC251', '8-Input Tri-State Multiplexer', '8-1 3S MUX', 16, '#2DD4BF'],
  ['74HC257', 'Quad 2-to-1 Tri-State MUX', 'QUAD 3S MUX', 16, '#2DD4BF'],
  ['74HC259', '8-Bit Addressable Latch', '8B LATCH', 16, '#A78BFA'],
  ['74HC273', 'Octal D Flip-Flop w/ Master Clr', 'OCTAL D FF', 20, '#A78BFA'],
  ['74HC280', '9-Bit Odd/Even Parity Generator', 'PARITY GEN', 14, '#38BDF8'],
  ['74HC283', '4-Bit Binary Full Adder', '4B FULL ADD', 16, '#F59E0B'],
  ['74HC373', 'Octal Transparent D Latch', 'OCTAL LATCH', 20, '#A78BFA'],
  ['74HC374', 'Octal Edge-Triggered D Flip-Flop', 'OCTAL D FF', 20, '#A78BFA'],
  ['74HC390', 'Dual Decade Ripple Counter', 'DUAL DEC CNT', 16, '#A78BFA'],
  ['74HC393', 'Dual 4-Bit Binary Ripple Counter', 'DUAL 4B CNT', 14, '#A78BFA'],
  ['74HC541', 'Octal Non-Inverting Buffer', 'OCTAL BUF', 20, '#38BDF8'],
  ['74HC573', 'Octal Transparent D Latch (Flow)', 'OCTAL LATCH', 20, '#A78BFA'],
  ['74HC574', 'Octal D Flip-Flop (Flow-Through)', 'OCTAL D FF', 20, '#A78BFA'],
  ['74HC688', '8-Bit Magnitude Comparator', '8B COMP', 20, '#38BDF8'],
  ['74HC4017', 'High-Speed Decade Counter', 'DECADE 10', 16, '#A78BFA'],
  ['74HC4020', '14-Stage Binary Ripple Counter', '14B COUNTER', 16, '#A78BFA'],
  ['74HC4040', '12-Stage Binary Ripple Counter', '12B COUNTER', 16, '#A78BFA'],
  ['74HC4052', 'Dual 4-Channel Analog MUX', '2x4 AMUX', 16, '#2DD4BF'],
  ['74HC4053', 'Triple 2-Channel Analog MUX', '3x2 AMUX', 16, '#2DD4BF'],
  ['74HC4060', '14-Stage Counter & Oscillator', '14B OSC CNT', 16, '#A78BFA'],
  ['74HC4066', 'Quad Bilateral Analog Switch', 'QUAD ASW', 14, '#2DD4BF'],
  ['74HC4511', 'BCD to 7-Segment Latch/Driver', '7-SEG DRV', 16, '#F59E0B'],
  // 74LS Classic TTL Series
  ['74LS00', 'TTL Quad 2-Input NAND Gate', 'TTL NAND', 14, '#F59E0B'],
  ['74LS02', 'TTL Quad 2-Input NOR Gate', 'TTL NOR', 14, '#F59E0B'],
  ['74LS04', 'TTL Hex Inverter', 'TTL HEX INV', 14, '#F59E0B'],
  ['74LS08', 'TTL Quad 2-Input AND Gate', 'TTL AND', 14, '#F59E0B'],
  ['74LS10', 'TTL Triple 3-Input NAND Gate', 'TTL 3x3 NAND', 14, '#F59E0B'],
  ['74LS14', 'TTL Hex Schmitt Trigger Inv', 'TTL SCHMITT', 14, '#F59E0B'],
  ['74LS20', 'TTL Dual 4-Input NAND Gate', 'TTL 2x4 NAND', 14, '#F59E0B'],
  ['74LS32', 'TTL Quad 2-Input OR Gate', 'TTL OR', 14, '#F59E0B'],
  ['74LS47', 'BCD to 7-Segment Decoder (CA)', 'BCD 7SEG CA', 16, '#F59E0B'],
  ['74LS48', 'BCD to 7-Segment Decoder (CC)', 'BCD 7SEG CC', 16, '#F59E0B'],
  ['74LS73', 'TTL Dual JK Flip-Flop', 'TTL JK FF', 14, '#F59E0B'],
  ['74LS74', 'TTL Dual D Flip-Flop', 'TTL D FF', 14, '#F59E0B'],
  ['74LS76', 'TTL Dual JK FF w/ Preset & Clr', 'TTL JK FF', 16, '#F59E0B'],
  ['74LS83', 'TTL 4-Bit Binary Full Adder', 'TTL 4B ADD', 16, '#F59E0B'],
  ['74LS85', 'TTL 4-Bit Magnitude Comparator', 'TTL 4B COMP', 16, '#F59E0B'],
  ['74LS86', 'TTL Quad 2-Input XOR Gate', 'TTL XOR', 14, '#F59E0B'],
  ['74LS90', 'TTL Decade Counter (Divide-by-10)', 'TTL DEC CNT', 14, '#F59E0B'],
  ['74LS93', 'TTL 4-Bit Binary Counter', 'TTL 4B CNT', 14, '#F59E0B'],
  ['74LS123', 'TTL Dual Monostable Multivib', 'TTL ONESHOT', 16, '#F59E0B'],
  ['74LS138', 'TTL 3-to-8 Line Decoder', 'TTL 3-8 DEC', 16, '#F59E0B'],
  ['74LS139', 'TTL Dual 2-to-4 Decoder', 'TTL 2-4 DEC', 16, '#F59E0B'],
  ['74LS151', 'TTL 8-to-1 Multiplexer', 'TTL 8-1 MUX', 16, '#F59E0B'],
  ['74LS157', 'TTL Quad 2-to-1 Multiplexer', 'TTL 2-1 MUX', 16, '#F59E0B'],
  ['74LS161', 'TTL 4-Bit Synchronous Counter', 'TTL 4B CNT', 16, '#F59E0B'],
  ['74LS164', 'TTL 8-Bit SIPO Shift Register', 'TTL SIPO SR', 14, '#F59E0B'],
  ['74LS165', 'TTL 8-Bit PISO Shift Register', 'TTL PISO SR', 16, '#F59E0B'],
  ['74LS173', 'TTL 4-Bit D Register (8-Bit CPU)', 'TTL 4B REG', 16, '#F59E0B'],
  ['74LS181', 'TTL 4-Bit Arithmetic Logic Unit', '4-BIT ALU', 20, '#EF4444'],
  ['74LS193', 'TTL Binary Up/Down Counter', 'TTL UP/DN', 16, '#F59E0B'],
  ['74LS244', 'TTL Octal Buffer / Line Driver', 'TTL OCT BUF', 20, '#F59E0B'],
  ['74LS245', 'TTL Octal Bus Transceiver', 'TTL BUS XCVR', 20, '#F59E0B'],
  ['74LS273', 'TTL Octal D Flip-Flop', 'TTL OCT DFF', 20, '#F59E0B'],
  ['74LS283', 'TTL 4-Bit Binary Full Adder', 'TTL FULL ADD', 16, '#F59E0B'],
  ['74LS373', 'TTL Octal Transparent Latch', 'TTL LATCH', 20, '#F59E0B'],
  ['74LS374', 'TTL Octal Edge D Flip-Flop', 'TTL D FF', 20, '#F59E0B'],
  // 74HCT Level-Shifting TTL-Compatible CMOS
  ['74HCT04', 'TTL-Compat Hex Inverter (3.3→5V)', 'HCT HEX INV', 14, '#14B8A6'],
  ['74HCT08', 'TTL-Compat Quad AND Gate', 'HCT AND', 14, '#14B8A6'],
  ['74HCT14', 'TTL-Compat Schmitt Inverter', 'HCT SCHMITT', 14, '#14B8A6'],
  ['74HCT125', 'Quad Level-Shifter Buffer', 'LVL SHIFT', 14, '#14B8A6'],
  ['74HCT245', 'Octal 3.3V-to-5V Level Transceiver', '8CH LVL SHFT', 20, '#14B8A6'],
  // CD4000 Wide-Voltage (3V-15V) CMOS Logic Series
  ['CD4001', 'CMOS Quad 2-Input NOR Gate', 'CMOS NOR', 14, '#22C55E'],
  ['CD4002', 'CMOS Dual 4-Input NOR Gate', 'CMOS 2x4 NOR', 14, '#22C55E'],
  ['CD4007', 'Dual Complementary MOSFET Pair', 'MOSFET PAIR', 14, '#22C55E'],
  ['CD4012', 'CMOS Dual 4-Input NAND Gate', 'CMOS NAND', 14, '#22C55E'],
  ['CD4014', 'CMOS 8-Stage Static Shift Reg', '8B SHIFT', 16, '#22C55E'],
  ['CD4015', 'CMOS Dual 4-Stage Shift Register', '2x4 SHIFT', 16, '#22C55E'],
  ['CD4016', 'CMOS Quad Bilateral Switch', 'QUAD SWITCH', 14, '#22C55E'],
  ['CD4018', 'CMOS Presettable Divide-by-N', 'DIV-BY-N', 16, '#22C55E'],
  ['CD4020', 'CMOS 14-Stage Binary Counter', '14B COUNTER', 16, '#22C55E'],
  ['CD4021', 'CMOS 8-Stage PISO Shift Register', '8B PISO SR', 16, '#22C55E'],
  ['CD4022', 'CMOS Octal Counter / Divider', 'OCTAL CNT', 16, '#22C55E'],
  ['CD4023', 'CMOS Triple 3-Input NAND Gate', '3x3 NAND', 14, '#22C55E'],
  ['CD4024', 'CMOS 7-Stage Binary Counter', '7B COUNTER', 14, '#22C55E'],
  ['CD4025', 'CMOS Triple 3-Input NOR Gate', '3x3 NOR', 14, '#22C55E'],
  ['CD4027', 'CMOS Dual JK Master-Slave FF', 'DUAL JK FF', 16, '#22C55E'],
  ['CD4028', 'CMOS BCD to Decimal Decoder', 'BCD DECODER', 16, '#22C55E'],
  ['CD4029', 'CMOS Presettable Up/Down Counter', 'UP/DN CNT', 16, '#22C55E'],
  ['CD4030', 'CMOS Quad Exclusive-OR Gate', 'CMOS XOR', 14, '#22C55E'],
  ['CD4040', 'CMOS 12-Stage Binary Counter', '12B COUNTER', 16, '#22C55E'],
  ['CD4042', 'CMOS Quad Clocked D Latch', 'QUAD D LTCH', 16, '#22C55E'],
  ['CD4046', 'CMOS Micropower Phase-Locked Loop', 'PLL SYNTH', 16, '#F59E0B'],
  ['CD4047', 'CMOS Low-Power Monostable/Astable', 'OSC / MULTI', 14, '#F59E0B'],
  ['CD4049', 'CMOS Hex Inverting Buffer', 'HEX INV BUF', 16, '#22C55E'],
  ['CD4050', 'CMOS Hex Non-Inverting Buffer', 'HEX BUF', 16, '#22C55E'],
  ['CD4051', 'CMOS 8-Channel Analog MUX/Demux', '8CH AMUX', 16, '#2DD4BF'],
  ['CD4052', 'CMOS Dual 4-Ch Analog MUX', '2x4 AMUX', 16, '#2DD4BF'],
  ['CD4053', 'CMOS Triple 2-Ch Analog MUX', '3x2 AMUX', 16, '#2DD4BF'],
  ['CD4066', 'CMOS Quad Bilateral Analog Switch', 'QUAD ASW', 14, '#2DD4BF'],
  ['CD4069', 'CMOS Hex Inverter', 'HEX INV', 14, '#22C55E'],
  ['CD4070', 'CMOS Quad 2-Input XOR Gate', 'QUAD XOR', 14, '#22C55E'],
  ['CD4071', 'CMOS Quad 2-Input OR Gate', 'QUAD OR', 14, '#22C55E'],
  ['CD4072', 'CMOS Dual 4-Input OR Gate', '2x4 OR', 14, '#22C55E'],
  ['CD4073', 'CMOS Triple 3-Input AND Gate', '3x3 AND', 14, '#22C55E'],
  ['CD4075', 'CMOS Triple 3-Input OR Gate', '3x3 OR', 14, '#22C55E'],
  ['CD4077', 'CMOS Quad 2-Input XNOR Gate', 'QUAD XNOR', 14, '#22C55E'],
  ['CD4081', 'CMOS Quad 2-Input AND Gate', 'QUAD AND', 14, '#22C55E'],
  ['CD4094', 'CMOS 8-Stage Shift-and-Store Bus', '8B SHIFT REG', 16, '#22C55E'],
  ['CD4510', 'CMOS BCD Up/Down Counter', 'BCD UP/DN', 16, '#22C55E'],
  ['CD4511', 'CMOS BCD to 7-Segment Decoder', '7-SEG DRV', 16, '#F59E0B'],
  ['CD4514', 'CMOS 4-to-16 Line Decoder (High)', '4-16 DECODER', 20, '#22C55E'],
  ['CD4516', 'CMOS Binary Up/Down Counter', 'BIN UP/DN', 16, '#22C55E'],
  ['CD4518', 'CMOS Dual BCD Up Counter', 'DUAL BCD', 16, '#22C55E'],
  ['CD4520', 'CMOS Dual Binary Up Counter', 'DUAL BIN', 16, '#22C55E'],
  ['CD4538', 'CMOS Dual Precision Monostable', 'DUAL ONESHOT', 16, '#F59E0B'],
  ['CD4543', 'CMOS BCD to 7-Seg LCD Driver', 'LCD 7SEG', 16, '#22C55E'],
];

const LOGIC_IC_CATALOG: ComponentDefinition[] = LOGIC_IC_SPECS.map(([pn, desc, sub, pinCount, color]) => {
  const pins = pinCount === 20 ? LOGIC_20_PINS : pinCount === 16 ? LOGIC_16_PINS : LOGIC_14_PINS;
  return makeDipPart(
    `ic-${pn.toLowerCase()}`,
    `${pn} ${desc}`,
    pn,
    sub,
    `${pn} integrated circuit (${desc}) in standard JEDEC DIP-${pinCount} package.`,
    pins,
    ['ic', 'logic', 'digital', pn.toLowerCase(), sub.toLowerCase()],
    color,
    'ics'
  );
});

// ============================================================================
// 6. ANALOG, AUDIO, DRIVER, MEMORY, OPTO & INTERFACE ICs (115 PARTS)
// ============================================================================
const DIP8_OPAMP = ['OFF1', 'IN-', 'IN+', 'V-', 'OFF2', 'OUT', 'V+', 'NC'];
const DIP8_DUAL = ['OUT1', 'IN1-', 'IN1+', 'V-', 'IN2+', 'IN2-', 'OUT2', 'V+'];
const DIP8_SPI = ['CS', 'DO', 'WP', 'GND', 'DI', 'CLK', 'HOLD', 'VCC'];
const DIP8_I2C = ['A0', 'A1', 'A2', 'GND', 'SDA', 'SCL', 'WP', 'VCC'];

const SPECIAL_IC_SPECS: [string, string, string, string[], string][] = [
  // Op-Amps & Analog
  ['uA741', 'Classic General-Purpose Op-Amp', 'OP-AMP', DIP8_OPAMP, '#F59E0B'],
  ['LM741', 'General-Purpose Operational Amp', 'OP-AMP', DIP8_OPAMP, '#F59E0B'],
  ['OP07', 'Ultra-Low Offset Precision Op-Amp', 'PREC OPAMP', DIP8_OPAMP, '#F59E0B'],
  ['OP27', 'Low-Noise High-Speed Op-Amp', 'LOW NOISE', DIP8_OPAMP, '#F59E0B'],
  ['OPA2134', 'Hi-Fi Audio FET Dual Op-Amp', 'AUDIO OPAMP', DIP8_DUAL, '#14B8A6'],
  ['OPA2132', 'High-Speed FET-Input Dual Op-Amp', 'FET OPAMP', DIP8_DUAL, '#14B8A6'],
  ['OPA2604', 'Dual FET-Input Low-Distortion Op-Amp', 'AUDIO FET', DIP8_DUAL, '#14B8A6'],
  ['LM2904', 'Automotive Dual Op-Amp', 'DUAL OPAMP', DIP8_DUAL, '#F59E0B'],
  ['LM2902', 'Automotive Quad Op-Amp', 'QUAD OPAMP', LOGIC_14_PINS, '#F59E0B'],
  ['TL071', 'Low-Noise JFET Single Op-Amp', 'JFET OPAMP', DIP8_OPAMP, '#14B8A6'],
  ['TL074', 'Low-Noise JFET Quad Op-Amp', 'QUAD JFET', LOGIC_14_PINS, '#14B8A6'],
  ['TL081', 'JFET-Input Single Op-Amp', 'JFET OPAMP', DIP8_OPAMP, '#14B8A6'],
  ['TL082', 'JFET-Input Dual Op-Amp', 'DUAL JFET', DIP8_DUAL, '#14B8A6'],
  ['MCP6002', 'Rail-to-Rail 1MHz Dual Op-Amp', 'R2R OPAMP', DIP8_DUAL, '#38BDF8'],
  ['MCP602', 'Single-Supply 2.8MHz Dual Op-Amp', 'SS OPAMP', DIP8_DUAL, '#38BDF8'],
  ['LF353', 'Wide-Bandwidth Dual JFET Op-Amp', 'JFET OPAMP', DIP8_DUAL, '#14B8A6'],
  ['LF356', 'JFET Input Monolithic Op-Amp', 'JFET OPAMP', DIP8_OPAMP, '#14B8A6'],
  ['CA3140', 'BiMOS MOSFET-Input Op-Amp', 'BIMOS AMP', DIP8_OPAMP, '#F59E0B'],
  ['LM308', 'Precision Low-Bias Op-Amp', 'PREC OPAMP', DIP8_OPAMP, '#F59E0B'],
  ['LM311', 'High-Speed Differential Comparator', 'COMPARATOR', DIP8_OPAMP, '#F59E0B'],
  ['AD620', 'Low-Power Instrumentation Amp', 'INST AMP', DIP8_OPAMP, '#A78BFA'],
  ['INA122', 'Single-Supply Instrumentation Amp', 'INST AMP', DIP8_OPAMP, '#A78BFA'],
  ['LM13700', 'Dual Operational Transconductance Amp', 'DUAL OTA', LOGIC_16_PINS, '#A78BFA'],
  ['XR2206', 'Monolithic Function Generator IC', 'FUNC GEN', LOGIC_16_PINS, '#EF4444'],
  ['ICL8038', 'Precision Waveform Generator IC', 'WAVE GEN', LOGIC_14_PINS, '#EF4444'],
  ['LM2917', 'Frequency-to-Voltage Converter', 'F-TO-V IC', DIP8_OPAMP, '#F59E0B'],
  ['LM3914', '10-LED Linear Bar/Dot Display Driver', 'BAR DRIVER', LOGIC_20_PINS, '#22C55E'],
  ['LM3915', '10-LED Logarithmic VU Meter Driver', 'VU DRIVER', LOGIC_20_PINS, '#22C55E'],
  // Audio & Signal
  ['TDA2030', '18W Hi-Fi Class-AB Audio Amplifier', '18W AUDIO', ['IN+', 'IN-', 'VS-', 'OUT', 'VS+'], '#EF4444'],
  ['TDA2050', '32W Hi-Fi Audio Power Amplifier', '32W AUDIO', ['IN+', 'IN-', 'VS-', 'OUT', 'VS+'], '#EF4444'],
  ['TDA2822M', 'Dual Low-Voltage Audio Amplifier', 'STEREO AMP', DIP8_DUAL, '#14B8A6'],
  ['LM380', '2.5W Fixed-Gain Audio Amplifier', '2.5W AUDIO', DIP8_OPAMP, '#14B8A6'],
  ['PT2399', 'CMOS Echo / Delay Audio Processor', 'ECHO DSP', LOGIC_16_PINS, '#A78BFA'],
  ['MT8870', 'DTMF Dual-Tone Telephone Decoder', 'DTMF DEC', LOGIC_16_PINS, '#38BDF8'],
  // Power Control, Gate Drivers & Transistor Arrays
  ['MC34063', '1.5A Buck/Boost/Inverting DC-DC IC', 'DC-DC CTRL', DIP8_OPAMP, '#EF4444'],
  ['TL494', 'Switchmode PWM Power Controller', 'PWM CTRL', LOGIC_16_PINS, '#EF4444'],
  ['SG3525', 'Regulating Pulse Width Modulator', 'SMPS PWM', LOGIC_16_PINS, '#EF4444'],
  ['UC3842', 'Current-Mode PWM SMPS Controller', 'SMPS CTRL', DIP8_OPAMP, '#EF4444'],
  ['UC3843', 'Low-Voltage Current-Mode PWM IC', 'SMPS CTRL', DIP8_OPAMP, '#EF4444'],
  ['UC3845', '50% Max Duty Current-Mode PWM', 'SMPS CTRL', DIP8_OPAMP, '#EF4444'],
  ['IR2110', '500V High & Low Side MOSFET Driver', 'GATE DRV', LOGIC_14_PINS, '#F59E0B'],
  ['IR2104', '600V Half-Bridge MOSFET Driver', 'HALF-BRG', DIP8_OPAMP, '#F59E0B'],
  ['IR2153', 'Self-Oscillating Half-Bridge Driver', 'HB OSC DRV', DIP8_OPAMP, '#F59E0B'],
  ['TC4427', 'Dual 1.5A High-Speed MOSFET Driver', 'DUAL DRV', DIP8_DUAL, '#F59E0B'],
  ['TC4420', '6A High-Speed Low-Side Gate Driver', '6A GATE DRV', DIP8_OPAMP, '#F59E0B'],
  ['ICL7660', 'CMOS Switched-Cap Voltage Inverter', '-5V CHARGE', DIP8_OPAMP, '#38BDF8'],
  ['MAX1044', 'Switched-Capacitor Voltage Converter', 'CHARGE PUMP', DIP8_OPAMP, '#38BDF8'],
  ['ULN2003A', '7-Channel 500mA Darlington Array', '7CH DARL', LOGIC_16_PINS, '#F59E0B'],
  ['ULN2803A', '8-Channel 500mA Darlington Array', '8CH DARL', LOGIC_20_PINS, '#F59E0B'],
  ['UDN2981', '8-Channel High-Side Source Driver', '8CH SOURCE', LOGIC_20_PINS, '#F59E0B'],
  ['SN754410', 'Quad Half-H 1A Motor Driver IC', '1A H-BRIDGE', LOGIC_16_PINS, '#F59E0B'],
  ['L297', 'Stepper Motor Controller IC', 'STEP CTRL', LOGIC_20_PINS, '#F59E0B'],
  ['ICM7555', 'CMOS Low-Power 555 Timer IC', 'CMOS 555', ['GND', 'TRIG', 'OUT', 'RST', 'CTRL', 'THR', 'DIS', 'VCC'], '#14B8A6'],
  ['TLC555', 'LinCMOS High-Speed 2MHz Timer', '2MHz 555', ['GND', 'TRIG', 'OUT', 'RST', 'CTRL', 'THR', 'DIS', 'VCC'], '#14B8A6'],
  // Data Converters, I/O Expanders, Memory, RTC & Display Drivers
  ['MCP3008', '8-Channel 10-Bit SPI ADC', '10B SPI ADC', LOGIC_16_PINS, '#38BDF8'],
  ['MCP3004', '4-Channel 10-Bit SPI ADC', '4CH ADC', LOGIC_14_PINS, '#38BDF8'],
  ['MCP3208', '8-Channel 12-Bit SPI ADC', '12B SPI ADC', LOGIC_16_PINS, '#38BDF8'],
  ['MCP4822', 'Dual 12-Bit SPI DAC w/ Internal Ref', '12B SPI DAC', DIP8_SPI, '#38BDF8'],
  ['MCP4922', 'Dual 12-Bit SPI DAC', 'DUAL DAC', LOGIC_14_PINS, '#38BDF8'],
  ['PCF8574', '8-Bit I2C Remote I/O Expander', '8B I2C IO', LOGIC_16_PINS, '#2DD4BF'],
  ['PCF8575', '16-Bit I2C I/O Expander', '16B I2C IO', LOGIC_20_PINS, '#2DD4BF'],
  ['PCF8591', '8-Bit I2C 4-Ch ADC + 1-Ch DAC', 'I2C ADC/DAC', LOGIC_16_PINS, '#2DD4BF'],
  ['MCP23017', '16-Bit I2C GPIO Expander', '16B I2C GPIO', LOGIC_20_PINS, '#2DD4BF'],
  ['MCP23S17', '16-Bit SPI GPIO Expander', '16B SPI GPIO', LOGIC_20_PINS, '#2DD4BF'],
  ['MCP23008', '8-Bit I2C GPIO Expander', '8B I2C GPIO', LOGIC_16_PINS, '#2DD4BF'],
  ['AT24C02', '2Kbit (256B) I2C Serial EEPROM', '2K EEPROM', DIP8_I2C, '#A78BFA'],
  ['AT24C16', '16Kbit (2KB) I2C Serial EEPROM', '16K EEPROM', DIP8_I2C, '#A78BFA'],
  ['AT24C32', '32Kbit (4KB) I2C Serial EEPROM', '32K EEPROM', DIP8_I2C, '#A78BFA'],
  ['AT24C64', '64Kbit (8KB) I2C Serial EEPROM', '64K EEPROM', DIP8_I2C, '#A78BFA'],
  ['AT24C256', '256Kbit (32KB) I2C Serial EEPROM', '256K EEPROM', DIP8_I2C, '#A78BFA'],
  ['W25Q64', '64Mbit (8MB) SPI NOR Flash IC', '64M FLASH', DIP8_SPI, '#A78BFA'],
  ['W25Q128', '128Mbit (16MB) SPI NOR Flash IC', '128M FLASH', DIP8_SPI, '#A78BFA'],
  ['23LC1024', '1Mbit (128KB) SPI Serial SRAM', '1M SPI SRAM', DIP8_SPI, '#A78BFA'],
  ['DS1307', 'I2C Real-Time Clock IC w/ 56B RAM', 'I2C RTC', ['X1', 'X2', 'VBAT', 'GND', 'SDA', 'SCL', 'SQW', 'VCC'], '#14B8A6'],
  ['PCF8563', 'Low-Power I2C Real-Time Clock', 'LP I2C RTC', ['OSCI', 'OSCO', 'INT', 'VSS', 'SDA', 'SCL', 'CLK', 'VDD'], '#14B8A6'],
  ['MAX7219', '8-Digit LED / 8x8 Matrix SPI Driver', 'LED MATRIX', LOGIC_20_PINS, '#EF4444'],
  ['TM1637', '4-Digit 7-Segment LED & Key Driver', '7SEG DRV', LOGIC_20_PINS, '#EF4444'],
  ['TLC5940', '16-Channel 12-Bit PWM LED Driver', '16CH PWM', LOGIC_20_PINS, '#EF4444'],
  ['WS2811', '3-Channel Constant-Current NeoPixel IC', 'RGB PIXEL', ['OUTR', 'OUTG', 'OUTB', 'GND', 'DO', 'DIN', 'SET', 'VDD'], '#EC4899'],
  // Optocouplers & Isolation
  ['PC817', '4-Pin Phototransistor Optocoupler', 'OPTO 5kV', ['ANOD', 'CATH', 'EMIT', 'COLL'], '#22C55E'],
  ['4N25', '6-Pin General Purpose Optocoupler', 'OPTO 4N25', ['A', 'K', 'NC', 'E', 'C', 'B'], '#22C55E'],
  ['4N35', 'High-CTR 6-Pin Optocoupler', 'OPTO 4N35', ['A', 'K', 'NC', 'E', 'C', 'B'], '#22C55E'],
  ['6N137', '10Mbps High-Speed Logic Optocoupler', '10M OPTO', ['NC1', 'A', 'K', 'NC2', 'GND', 'VO', 'VE', 'VCC'], '#22C55E'],
  ['TLP250', 'Optically Isolated IGBT/MOSFET Driver', 'ISO GATE', ['NC1', 'A', 'K', 'NC2', 'GND', 'VO', 'NC3', 'VCC'], '#22C55E'],
  ['MOC3041', 'Zero-Cross TRIAC Optocoupler', 'ZERO-X OPTO', ['A', 'K', 'NC', 'MT1', 'NC2', 'MT2'], '#22C55E'],
  ['MOC3063', '600V Zero-Cross TRIAC Driver Opto', '600V OPTO', ['A', 'K', 'NC', 'MT1', 'NC2', 'MT2'], '#22C55E'],
  // Interface Transceivers
  ['MAX3232', '3.3V/5V Dual RS-232 Transceiver', 'RS-232', LOGIC_16_PINS, '#38BDF8'],
  ['SP3485', '3.3V Half-Duplex RS-485 Transceiver', '3.3V RS485', ['RO', 'RE', 'DE', 'DI', 'GND', 'A', 'B', 'VCC'], '#38BDF8'],
  ['SN65HVD230', '3.3V CAN Bus Transceiver', '3.3V CAN', ['D', 'GND', 'VCC', 'R', 'VREF', 'CANL', 'CANH', 'RS'], '#38BDF8'],
  ['TJA1050', 'High-Speed 5V CAN Transceiver', '5V CAN', ['TXD', 'GND', 'VCC', 'RXD', 'VREF', 'CANL', 'CANH', 'S'], '#38BDF8'],
  ['SN75176', 'Differential RS-485 Bus Transceiver', 'RS-485', ['R', 'RE', 'DE', 'D', 'GND', 'A', 'B', 'VCC'], '#38BDF8'],
];

const SPECIAL_IC_MODULES: ComponentDefinition[] = [
  makeModulePart('drv-l298n', 'L298N Dual H-Bridge Motor Driver Module', 'L298N', '2A Dual DC', 'High-current dual H-bridge module for 2 DC motors or 1 bipolar stepper (5V-35V).', 'ics', ['ENA', 'IN1', 'IN2', 'IN3', 'IN4', 'ENB', '12V', 'GND'], '#991B1B', '#F59E0B', ['l298n', 'motor', 'driver', 'h-bridge', 'stepper']),
  makeModulePart('drv-a4988', 'A4988 Microstepping Stepper Driver', 'A4988', '1/16 Step', 'Pololu-style bipolar stepper motor driver with adjustable current limit up to 2A.', 'ics', ['EN', 'MS1', 'MS2', 'STEP', 'DIR', 'VMOT', 'GND'], '#B91C1C', '#FDE047', ['a4988', 'stepper', 'driver', 'cnc', '3d-printer']),
  makeModulePart('drv-drv8825', 'DRV8825 1/32 Microstepping Driver', 'DRV8825', '1/32 Step', 'High-current 2.5A 45V bipolar stepper motor driver breakout.', 'ics', ['EN', 'M0', 'M1', 'STEP', 'DIR', 'VMOT', 'GND'], '#581C87', '#E9D5FF', ['drv8825', 'stepper', 'driver', 'cnc']),
  makeModulePart('drv-tmc2208', 'TMC2208 SilentStepStick Driver', 'TMC2208', 'StealthChop', 'Ultra-quiet 256-microstep UART stepper driver for silent motion control.', 'ics', ['EN', 'UART', 'STEP', 'DIR', 'VM', 'VIO', 'GND'], '#1E3A8A', '#93C5FD', ['tmc2208', 'silent', 'stepper', 'driver']),
  makeModulePart('drv-tmc2209', 'TMC2209 StallGuard Stepper Driver', 'TMC2209', 'Sensorless', '2.8A silent stepper driver with StallGuard4 sensorless homing.', 'ics', ['EN', 'DIAG', 'UART', 'STEP', 'DIR', 'VM', 'GND'], '#18181B', '#F59E0B', ['tmc2209', 'stepper', 'stallguard', 'driver']),
  makeModulePart('drv-tb6612', 'TB6612FNG Dual MOSFET Motor Driver', 'TB6612FNG', '1.2A Dual', 'Efficient low-drop dual H-bridge MOSFET motor driver breakout.', 'ics', ['VM', 'VCC', 'GND', 'PWMA', 'AIN1', 'AIN2', 'STBY'], '#991B1B', '#FCA5A5', ['tb6612', 'motor', 'driver', 'robot']),
  makeModulePart('drv-bts7960', 'BTS7960 43A High-Power H-Bridge', 'BTS7960', '43A Motor', 'Heavy-duty 43A half-bridge motor driver module for robotics and e-bikes.', 'ics', ['RPWM', 'LPWM', 'R_EN', 'L_EN', 'VCC', 'GND'], '#1E293B', '#F59E0B', ['bts7960', '43a', 'motor', 'high-power']),
  makeModulePart('amp-pam8403', 'PAM8403 2×3W Class-D Stereo Amp', 'PAM8403', '2x3W 5V', 'Filterless 5V Class-D stereo audio amplifier module.', 'ics', ['5V', 'GND', 'L_IN', 'R_IN', 'L+', 'R+'], '#15803D', '#86EFAC', ['pam8403', 'audio', 'amp', 'class-d', 'stereo']),
  makeModulePart('amp-tpa3116', 'TPA3116D2 2×50W Class-D Audio Amp', 'TPA3116D2', '2x50W Amp', 'High-efficiency 12V-24V Class-D stereo amplifier board.', 'ics', ['VCC', 'GND', 'LIN', 'RIN', 'LOUT', 'ROUT'], '#1E3A8A', '#38BDF8', ['tpa3116', 'audio', '50w', 'amplifier']),
  makeModulePart('amp-max98357', 'MAX98357A I2S 3W Class-D Audio Amp', 'MAX98357A', 'I2S Audio', 'Digital I2S input mono 3.2W Class-D amplifier for ESP32 & Raspberry Pi.', 'ics', ['VIN', 'GND', 'SD', 'GAIN', 'DIN', 'BCLK', 'LRC'], '#3B0764', '#D8B4FE', ['max98357', 'i2s', 'audio', 'esp32']),
  makeModulePart('dac-mcp4725', 'MCP4725 12-Bit I2C DAC Breakout', 'MCP4725', '12B I2C DAC', 'Single-channel 12-bit voltage-output DAC with onboard EEPROM.', 'ics', ['VCC', 'GND', 'SCL', 'SDA', 'OUT'], '#991B1B', '#FDE047', ['mcp4725', 'dac', 'i2c', 'analog']),
  makeModulePart('mux-cd74hc4067', 'CD74HC4067 16-Channel Analog MUX', 'HC4067', '16-Ch MUX', '16-channel analog/digital multiplexer breakout board.', 'ics', ['VCC', 'GND', 'SIG', 'S0', 'S1', 'S2', 'S3', 'EN'], '#1D4ED8', '#93C5FD', ['4067', 'mux', '16ch', 'analog']),
  makeModulePart('usb-cp2102', 'CP2102 USB-to-TTL Serial Module', 'CP2102', 'USB UART', 'Silicon Labs USB-to-UART bridge with 3.3V/5V outputs and DTR auto-reset.', 'comms', ['DTR', 'RXD', 'TXD', 'VCC', '3V3', 'GND'], '#991B1B', '#F59E0B', ['cp2102', 'usb', 'uart', 'serial', 'ttl']),
  makeModulePart('usb-ch340g', 'CH340G USB-to-Serial Programmer', 'CH340G', 'USB TTL', 'Compact USB-to-UART programmer module for Arduino Pro Mini & ESP8266.', 'comms', ['5V', '3V3', 'TXD', 'RXD', 'GND'], '#1E3A8A', '#38BDF8', ['ch340', 'usb', 'uart', 'programmer']),
  makeModulePart('usb-ft232h', 'FT232H Multi-Protocol USB-SPI/I2C', 'FT232H', 'USB MPSSE', 'High-speed USB 2.0 to JTAG/SPI/I2C/UART/GPIO bridge breakout.', 'comms', ['5V', '3V3', 'GND', 'D0', 'D1', 'D2', 'D3'], '#18181B', '#14B8A6', ['ft232h', 'usb', 'spi', 'i2c', 'jtag']),
  makeModulePart('i2c-ht16k33', 'HT16K33 16×8 LED Matrix I2C Driver', 'HT16K33', 'I2C Matrix', 'I2C LED matrix and 16-segment display driver breakout.', 'ics', ['VCC', 'GND', 'SDA', 'SCL', 'A0', 'A1'], '#1E3A8A', '#FDE047', ['ht16k33', 'led', 'matrix', 'i2c']),
  makeModulePart('lvl-txs0108e', 'TXS0108E 8-Channel Logic Level Shifter', 'TXS0108E', '8Ch 1.8-5V', '8-bit bidirectional auto-direction voltage level translator.', 'ics', ['VA', 'A1', 'A2', 'OE', 'GND', 'B1', 'B2', 'VB'], '#1E40AF', '#93C5FD', ['txs0108e', 'level-shifter', '3.3v', '5v']),
  makeModulePart('lvl-bss138-4ch', '4-Channel I2C Bi-Directional Level Shifter', 'LVL-4CH', '3.3V ↔ 5V', '4-channel MOSFET bidirectional logic level converter for I2C/SPI/UART.', 'ics', ['HV', 'HV1', 'HV2', 'GND', 'LV', 'LV1', 'LV2'], '#1D4ED8', '#F59E0B', ['level-shifter', 'i2c', 'bss138', '3.3v', '5v']),
  makeModulePart('ic-ads1015', 'ADS1015 12-Bit 3.3kSPS I2C ADC', 'ADS1015', '12B 4Ch ADC', 'High-speed 12-bit 4-channel I2C ADC with programmable gain amplifier.', 'ics', ['VDD', 'GND', 'SCL', 'SDA', 'A0', 'A1', 'A2', 'A3'], '#1E3A8A', '#38BDF8', ['ads1015', 'adc', 'i2c', '12bit']),
  makeModulePart('ic-hx710b', 'HX710B 24-Bit Barometric Pressure ADC', 'HX710B', '24B Press', '24-bit precision ADC module for differential air pressure sensors.', 'ics', ['VCC', 'GND', 'SCK', 'OUT'], '#0F766E', '#5EEAD4', ['hx710b', '24bit', 'pressure', 'adc']),
  makeModulePart('ic-tca9548a', 'TCA9548A 8-Channel I2C Multiplexer', 'TCA9548A', '8x I2C Bus', 'Expand 1 I2C bus to 8 isolated channels for identical-address sensors.', 'ics', ['VIN', 'GND', 'SDA', 'SCL', 'RST', 'SD0', 'SC0'], '#581C87', '#D8B4FE', ['tca9548a', 'i2c', 'mux', 'expander']),
  makeModulePart('ic-ina3221', 'INA3221 Triple-Channel Current Monitor', 'INA3221', '3Ch I2C V/I', '3-channel high-side shunt and bus voltage monitor over I2C.', 'sensors', ['VCC', 'GND', 'SCL', 'SDA', 'IN1+', 'IN2+', 'IN3+'], '#581C87', '#F59E0B', ['ina3221', 'current', 'voltage', 'power', 'i2c']),
  makeModulePart('ic-ad9833', 'AD9833 Programmable DDS Signal Generator', 'AD9833', '0-12.5MHz', 'SPI-controlled sine, triangle, and square wave DDS waveform generator.', 'ics', ['VCC', 'GND', 'SDAT', 'SCLK', 'FSY', 'OUT'], '#065F46', '#6EE7B7', ['ad9833', 'dds', 'waveform', 'signal-gen']),
  makeModulePart('ic-si5351', 'Si5351A 3-Channel I2C Clock Generator', 'Si5351A', '8kHz-160MHz', 'Programmable I2C PLL clock generator with 3 independent RF outputs.', 'ics', ['VIN', 'GND', 'SCL', 'SDA', 'CLK0', 'CLK1', 'CLK2'], '#1E3A8A', '#38BDF8', ['si5351', 'clock', 'pll', 'rf', 'i2c']),
];

const SPECIAL_IC_CATALOG: ComponentDefinition[] = [
  ...SPECIAL_IC_SPECS.map(([pn, desc, sub, pins, color]) =>
    makeDipPart(
      `ic-${pn.toLowerCase()}`,
      `${pn} ${desc}`,
      pn,
      sub,
      `${pn} integrated circuit (${desc}).`,
      pins,
      ['ic', 'analog', pn.toLowerCase(), sub.toLowerCase()],
      color,
      'ics'
    )
  ),
  ...SPECIAL_IC_MODULES,
];

// ============================================================================
// 7. TRANSISTORS, MOSFETS, IGBTS, DIODES, ZENERS, TRIACS & REGULATORS (140 PARTS)
// ============================================================================
const TRANSISTOR_SPECS: [string, string, string, 'to92' | 'to220', [string, string, string], string][] = [
  // Small-Signal BJTs (TO-92)
  ['2N2222A', 'NPN General Switching BJT (800mA)', 'NPN 40V', 'to92', ['E', 'B', 'C'], '#38BDF8'],
  ['2N3904', 'NPN Low-Power Amplifier BJT (200mA)', 'NPN 40V', 'to92', ['E', 'B', 'C'], '#38BDF8'],
  ['2N3906', 'PNP Low-Power Amplifier BJT (200mA)', 'PNP 40V', 'to92', ['E', 'B', 'C'], '#EC4899'],
  ['2N2907A', 'PNP Switching Transistor (600mA)', 'PNP 60V', 'to92', ['E', 'B', 'C'], '#EC4899'],
  ['2N4401', 'NPN High-Current Switch (600mA)', 'NPN 40V', 'to92', ['E', 'B', 'C'], '#38BDF8'],
  ['2N4403', 'PNP High-Current Switch (600mA)', 'PNP 40V', 'to92', ['E', 'B', 'C'], '#EC4899'],
  ['S8050', 'NPN High-Current Driver (700mA)', 'NPN 25V', 'to92', ['E', 'B', 'C'], '#38BDF8'],
  ['S8550', 'PNP High-Current Driver (700mA)', 'PNP 25V', 'to92', ['E', 'B', 'C'], '#EC4899'],
  ['S9013', 'NPN Audio Output Transistor (500mA)', 'NPN 40V', 'to92', ['E', 'B', 'C'], '#38BDF8'],
  ['S9014', 'NPN Low-Noise Preamp Transistor', 'NPN 45V', 'to92', ['C', 'B', 'E'], '#38BDF8'],
  ['S9018', 'NPN RF High-Frequency BJT (1.1GHz)', 'RF 1.1GHz', 'to92', ['E', 'B', 'C'], '#A78BFA'],
  ['BC337', 'NPN Medium-Current BJT (800mA)', 'NPN 45V', 'to92', ['C', 'B', 'E'], '#38BDF8'],
  ['BC327', 'PNP Medium-Current BJT (800mA)', 'PNP 45V', 'to92', ['C', 'B', 'E'], '#EC4899'],
  ['BC548', 'NPN General-Purpose Audio BJT', 'NPN 30V', 'to92', ['C', 'B', 'E'], '#38BDF8'],
  ['BC549', 'NPN Ultra-Low-Noise Audio BJT', 'LOW NOISE', 'to92', ['C', 'B', 'E'], '#38BDF8'],
  ['BC558', 'PNP General-Purpose Audio BJT', 'PNP 30V', 'to92', ['C', 'B', 'E'], '#EC4899'],
  ['BC517', 'NPN Darlington Pair (1A, hFE 30k)', 'DARL 30k', 'to92', ['C', 'B', 'E'], '#F59E0B'],
  ['MPSA42', 'NPN High-Voltage Transistor (300V)', 'NPN 300V', 'to92', ['E', 'B', 'C'], '#EF4444'],
  ['MPSA92', 'PNP High-Voltage Transistor (300V)', 'PNP 300V', 'to92', ['E', 'B', 'C'], '#EF4444'],
  ['MPSA13', 'NPN Darlington Amplifier (500mA)', 'DARL 30V', 'to92', ['E', 'B', 'C'], '#F59E0B'],
  ['2SC1815', 'NPN Classic Audio Amplifier BJT', 'NPN 50V', 'to92', ['E', 'C', 'B'], '#38BDF8'],
  ['2SA1015', 'PNP Classic Audio Amplifier BJT', 'PNP 50V', 'to92', ['E', 'C', 'B'], '#EC4899'],
  ['J201', 'N-Channel Low-Noise Audio JFET', 'N-JFET', 'to92', ['D', 'S', 'G'], '#14B8A6'],
  ['2N5457', 'N-Channel General-Purpose JFET', 'N-JFET', 'to92', ['D', 'S', 'G'], '#14B8A6'],
  ['MPF102', 'N-Channel RF Amplifier JFET', 'RF JFET', 'to92', ['D', 'S', 'G'], '#14B8A6'],
  ['BS170', 'N-Channel Small-Signal MOSFET (500mA)', 'NMOS 60V', 'to92', ['D', 'G', 'S'], '#F59E0B'],
  ['BS250', 'P-Channel Small-Signal MOSFET', 'PMOS 45V', 'to92', ['D', 'G', 'S'], '#EC4899'],
  ['TL431', 'Programmable Precision Shunt Reference', '2.5-36V REF', 'to92', ['REF', 'A', 'K'], '#14B8A6'],
  ['MCR100-6', 'Sensitive-Gate 0.8A 400V SCR', 'SCR 400V', 'to92', ['K', 'G', 'A'], '#EF4444'],
  // Power BJTs, MOSFETs, IGBTs, TRIACs & SCRs (TO-220)
  ['BD139', 'NPN Medium-Power Driver (80V 1.5A)', 'NPN 1.5A', 'to220', ['E', 'C', 'B'], '#38BDF8'],
  ['BD140', 'PNP Medium-Power Driver (80V 1.5A)', 'PNP 1.5A', 'to220', ['E', 'C', 'B'], '#EC4899'],
  ['TIP32C', 'PNP Power Transistor (100V 3A)', 'PNP 3A', 'to220', ['B', 'C', 'E'], '#EC4899'],
  ['TIP41C', 'NPN Power Amplifier BJT (100V 6A)', 'NPN 6A', 'to220', ['B', 'C', 'E'], '#38BDF8'],
  ['TIP42C', 'PNP Power Amplifier BJT (100V 6A)', 'PNP 6A', 'to220', ['B', 'C', 'E'], '#EC4899'],
  ['TIP122', 'NPN Power Darlington (100V 5A)', 'DARL 5A', 'to220', ['B', 'C', 'E'], '#F59E0B'],
  ['TIP127', 'PNP Power Darlington (100V 5A)', 'PNP DARL', 'to220', ['B', 'C', 'E'], '#EC4899'],
  ['2N3055', 'High-Power NPN Audio/PSU BJT (15A)', 'NPN 15A', 'to220', ['B', 'C', 'E'], '#F59E0B'],
  ['MJ2955', 'High-Power PNP Complementary BJT (15A)', 'PNP 15A', 'to220', ['B', 'C', 'E'], '#EC4899'],
  ['IRF510', 'N-Ch Power MOSFET (100V 5.6A)', 'NMOS 100V', 'to220', ['G', 'D', 'S'], '#F59E0B'],
  ['IRF520', 'N-Ch Power MOSFET (100V 9.2A)', 'NMOS 9A', 'to220', ['G', 'D', 'S'], '#F59E0B'],
  ['IRF530', 'N-Ch Power MOSFET (100V 14A)', 'NMOS 14A', 'to220', ['G', 'D', 'S'], '#F59E0B'],
  ['IRF540N', 'N-Ch Power MOSFET (100V 33A)', 'NMOS 33A', 'to220', ['G', 'D', 'S'], '#F59E0B'],
  ['IRF640N', 'N-Ch Power MOSFET (200V 18A)', 'NMOS 200V', 'to220', ['G', 'D', 'S'], '#F59E0B'],
  ['IRF740', 'N-Ch High-Voltage MOSFET (400V 10A)', 'NMOS 400V', 'to220', ['G', 'D', 'S'], '#EF4444'],
  ['IRF840', 'N-Ch High-Voltage MOSFET (500V 8A)', 'NMOS 500V', 'to220', ['G', 'D', 'S'], '#EF4444'],
  ['IRF3205', 'Ultra-Low RDS(on) N-MOSFET (55V 110A)', 'NMOS 110A', 'to220', ['G', 'D', 'S'], '#22C55E'],
  ['IRF3710', 'High-Current N-MOSFET (100V 57A)', 'NMOS 57A', 'to220', ['G', 'D', 'S'], '#22C55E'],
  ['IRL540N', 'Logic-Level N-MOSFET (100V 36A)', 'LOGIC 36A', 'to220', ['G', 'D', 'S'], '#14B8A6'],
  ['IRLB8721', 'Logic-Level 3.3V/5V N-MOSFET (30V 62A)', 'LOGIC 62A', 'to220', ['G', 'D', 'S'], '#14B8A6'],
  ['FQP30N06L', 'Logic-Level N-MOSFET (60V 32A)', 'LOGIC 32A', 'to220', ['G', 'D', 'S'], '#14B8A6'],
  ['IRF4905', 'High-Current P-MOSFET (-55V -74A)', 'PMOS 74A', 'to220', ['G', 'D', 'S'], '#EC4899'],
  ['FQP27P06', 'P-Channel Power MOSFET (-60V -27A)', 'PMOS 27A', 'to220', ['G', 'D', 'S'], '#EC4899'],
  ['IRG4PC50U', 'UltraFast 600V 55A Power IGBT', 'IGBT 600V', 'to220', ['G', 'C', 'E'], '#EF4444'],
  ['FGA25N120', '1200V 25A Induction Heater IGBT', 'IGBT 1200V', 'to220', ['G', 'C', 'E'], '#EF4444'],
  ['BT137', '8A 600V AC Switching TRIAC', 'TRIAC 8A', 'to220', ['MT1', 'MT2', 'G'], '#A78BFA'],
  ['BT138', '12A 600V AC Switching TRIAC', 'TRIAC 12A', 'to220', ['MT1', 'MT2', 'G'], '#A78BFA'],
  ['BT139', '16A 600V Heavy-Duty TRIAC', 'TRIAC 16A', 'to220', ['MT1', 'MT2', 'G'], '#A78BFA'],
  ['BTA16-600B', '16A 600V Snubberless Isolated TRIAC', 'TRIAC 16A', 'to220', ['MT1', 'MT2', 'G'], '#A78BFA'],
  ['BTA41-600B', '40A 600V Industrial Power TRIAC', 'TRIAC 40A', 'to220', ['MT1', 'MT2', 'G'], '#A78BFA'],
  ['BT151', '12A 650V Silicon Controlled Rectifier', 'SCR 12A', 'to220', ['K', 'A', 'G'], '#EF4444'],
  ['TYN612', '12A 600V Power Thyristor SCR', 'SCR 12A', 'to220', ['K', 'A', 'G'], '#EF4444'],
  // Voltage Regulators (TO-220 & TO-92)
  ['LM7806', '+6V 1.5A Linear Voltage Regulator', '+6V 1.5A', 'to220', ['IN', 'GND', 'OUT'], '#22C55E'],
  ['LM7808', '+8V 1.5A Linear Voltage Regulator', '+8V 1.5A', 'to220', ['IN', 'GND', 'OUT'], '#22C55E'],
  ['LM7815', '+15V 1.5A Linear Voltage Regulator', '+15V 1.5A', 'to220', ['IN', 'GND', 'OUT'], '#22C55E'],
  ['LM7818', '+18V 1.5A Linear Voltage Regulator', '+18V 1.5A', 'to220', ['IN', 'GND', 'OUT'], '#22C55E'],
  ['LM7824', '+24V 1.5A Linear Voltage Regulator', '+24V 1.5A', 'to220', ['IN', 'GND', 'OUT'], '#22C55E'],
  ['LM7909', '-9V 1.5A Negative Linear Regulator', '-9V 1.5A', 'to220', ['GND', 'IN', 'OUT'], '#38BDF8'],
  ['LM7912', '-12V 1.5A Negative Linear Regulator', '-12V 1.5A', 'to220', ['GND', 'IN', 'OUT'], '#38BDF8'],
  ['LM7915', '-15V 1.5A Negative Linear Regulator', '-15V 1.5A', 'to220', ['GND', 'IN', 'OUT'], '#38BDF8'],
  ['LM78L05', '+5V 100mA Mini Linear Regulator', '+5V 100mA', 'to92', ['OUT', 'GND', 'IN'], '#22C55E'],
  ['LM78L12', '+12V 100mA Mini Linear Regulator', '+12V 100mA', 'to92', ['OUT', 'GND', 'IN'], '#22C55E'],
  ['LM337', 'Adjustable Negative Regulator (-1.25 to -37V)', 'ADJ -1.5A', 'to220', ['ADJ', 'IN', 'OUT'], '#38BDF8'],
  ['LM350', '3A Adjustable Positive Linear Regulator', 'ADJ 3A', 'to220', ['ADJ', 'OUT', 'IN'], '#22C55E'],
  ['LM338', '5A High-Current Adjustable Regulator', 'ADJ 5A', 'to220', ['ADJ', 'OUT', 'IN'], '#22C55E'],
  ['AMS1117-3.3', '+3.3V 1A Low-Dropout Regulator', '3.3V LDO', 'to220', ['GND', 'OUT', 'IN'], '#14B8A6'],
  ['AMS1117-5.0', '+5.0V 1A Low-Dropout Regulator', '5.0V LDO', 'to220', ['GND', 'OUT', 'IN'], '#14B8A6'],
  ['AMS1117-1.8', '+1.8V 1A Low-Dropout Regulator', '1.8V LDO', 'to220', ['GND', 'OUT', 'IN'], '#14B8A6'],
  ['LD1117V33', '+3.3V 800mA TO-220 LDO Regulator', '3.3V LDO', 'to220', ['GND', 'OUT', 'IN'], '#14B8A6'],
  ['MCP1700-33', 'Ultra-Low Quiescent 3.3V 250mA LDO', '1.6uA LDO', 'to92', ['GND', 'IN', 'OUT'], '#14B8A6'],
];

const DIODE_SPECS: [string, string, string, string, 'rect' | 'glass'][] = [
  ['1N4001', '1A 50V Standard Rectifier Diode', '1N4001', '#CBD5E1', 'rect'],
  ['1N4002', '1A 100V Standard Rectifier Diode', '1N4002', '#CBD5E1', 'rect'],
  ['1N4004', '1A 400V Standard Rectifier Diode', '1N4004', '#CBD5E1', 'rect'],
  ['1N5400', '3A 50V High-Current Rectifier', '1N5400', '#CBD5E1', 'rect'],
  ['1N5404', '3A 400V High-Current Rectifier', '1N5404', '#CBD5E1', 'rect'],
  ['1N5408', '3A 1000V High-Current Rectifier', '1N5408', '#CBD5E1', 'rect'],
  ['UF4007', '1A 1000V Ultra-Fast Recovery Diode', 'UF4007', '#F59E0B', 'rect'],
  ['FR107', '1A 1000V Fast Recovery Diode', 'FR107', '#F59E0B', 'rect'],
  ['HER208', '2A 1000V High-Efficiency Rectifier', 'HER208', '#F59E0B', 'rect'],
  ['1N5817', '1A 20V Low-Vf Schottky Diode', '1N5817', '#38BDF8', 'rect'],
  ['1N5818', '1A 30V Low-Vf Schottky Diode', '1N5818', '#38BDF8', 'rect'],
  ['1N5822', '3A 40V Power Schottky Diode', '1N5822', '#38BDF8', 'rect'],
  ['SS14', '1A 40V Schottky Barrier Diode', 'SS14', '#38BDF8', 'rect'],
  ['SS34', '3A 40V Schottky Barrier Diode', 'SS34', '#38BDF8', 'rect'],
  ['BAT54', '200mA 30V Small-Signal Schottky', 'BAT54', '#38BDF8', 'glass'],
  ['BAT85', '200mA 30V Glass Schottky Diode', 'BAT85', '#38BDF8', 'glass'],
  ['1N60', 'Germanium RF Detector Diode (0.3V Vf)', '1N60 Ge', '#F97316', 'glass'],
  ['1N34A', 'Germanium Point-Contact Audio Diode', '1N34A', '#F97316', 'glass'],
  ['DB3', '32V Bidirectional Trigger DIAC', 'DB3 DIAC', '#3B82F6', 'glass'],
  // Zener Voltage Family
  ['1N4728A', '3.3V 1W Zener Voltage Reference', '3.3V ZNR', '#EF4444', 'glass'],
  ['1N4731A', '4.3V 1W Zener Diode', '4.3V ZNR', '#EF4444', 'glass'],
  ['1N4732A', '4.7V 1W Zener Diode', '4.7V ZNR', '#EF4444', 'glass'],
  ['1N4733A', '5.1V 1W Zener Diode', '5.1V ZNR', '#EF4444', 'glass'],
  ['1N4735A', '6.2V 1W Zener Diode', '6.2V ZNR', '#EF4444', 'glass'],
  ['1N4737A', '7.5V 1W Zener Diode', '7.5V ZNR', '#EF4444', 'glass'],
  ['1N4739A', '9.1V 1W Zener Diode', '9.1V ZNR', '#EF4444', 'glass'],
  ['1N4740A', '10V 1W Zener Diode', '10V ZNR', '#EF4444', 'glass'],
  ['1N4742A', '12V 1W Zener Diode', '12V ZNR', '#EF4444', 'glass'],
  ['1N4744A', '15V 1W Zener Diode', '15V ZNR', '#EF4444', 'glass'],
  ['1N4746A', '18V 1W Zener Diode', '18V ZNR', '#EF4444', 'glass'],
  ['1N4749A', '24V 1W Zener Diode', '24V ZNR', '#EF4444', 'glass'],
  ['1N4751A', '30V 1W Zener Diode', '30V ZNR', '#EF4444', 'glass'],
  ['1N4753A', '36V 1W Zener Diode', '36V ZNR', '#EF4444', 'glass'],
  ['1N4756A', '47V 1W Zener Diode', '47V ZNR', '#EF4444', 'glass'],
  // TVS Surge Protection Diodes
  ['P6KE6.8A', '6.8V 600W Unidirectional TVS Diode', 'TVS 6.8V', '#14B8A6', 'rect'],
  ['P6KE15A', '15V 600W Unidirectional TVS Diode', 'TVS 15V', '#14B8A6', 'rect'],
  ['P6KE18CA', '18V 600W Bidirectional TVS Diode', 'TVS 18V', '#14B8A6', 'rect'],
  ['P6KE24CA', '24V 600W Bidirectional TVS Diode', 'TVS 24V', '#14B8A6', 'rect'],
  ['1.5KE33CA', '33V 1500W Heavy Surge TVS Diode', 'TVS 33V', '#14B8A6', 'rect'],
];

const POWER_MODULES_EXTRA: ComponentDefinition[] = [
  makeModulePart('pwr-mp1584', 'MP1584EN Ultra-Mini 3A Buck Converter', 'MP1584EN', '3A Mini Buck', 'Compact 4.5-28V to 0.8-20V step-down DC-DC converter.', 'power', ['IN+', 'IN-', 'OUT+', 'OUT-'], '#15803D', '#F59E0B', ['mp1584', 'buck', 'step-down', 'power'], 'module', 'rect', { propKey: 'voltage', label: 'Vout', inputType: 'number', unit: 'V', min: 0.8, max: 20, step: 0.1 }, { voltage: 5 }),
  makeModulePart('pwr-xl4015', 'XL4015 5A CC/CV Buck Converter', 'XL4015', '5A CC/CV', 'High-current 5A constant-current/constant-voltage DC-DC buck & battery charger.', 'power', ['IN+', 'IN-', 'OUT+', 'OUT-'], '#1D4ED8', '#F59E0B', ['xl4015', '5a', 'buck', 'charger', 'power'], 'module', 'rect', { propKey: 'voltage', label: 'Vout', inputType: 'number', unit: 'V', min: 1.25, max: 36, step: 0.1 }, { voltage: 12 }),
  makeModulePart('pwr-xl4016', 'XL4016 8A 200W Power Buck Module', 'XL4016', '8A 200W', 'High-power 8A step-down voltage regulator with dual heatsinks.', 'power', ['IN+', 'IN-', 'OUT+', 'OUT-'], '#1E3A8A', '#FDE047', ['xl4016', '8a', 'buck', 'power'], 'module', 'rect', { propKey: 'voltage', label: 'Vout', inputType: 'number', unit: 'V', min: 1.25, max: 36, step: 0.1 }, { voltage: 12 }),
  makeModulePart('pwr-sx1308', 'SX1308 2A Step-Up Boost Module', 'SX1308', '2A Boost', 'Compact 2V-24V to 28V step-up boost DC-DC converter.', 'power', ['IN+', 'IN-', 'OUT+', 'OUT-'], '#991B1B', '#F59E0B', ['sx1308', 'boost', 'step-up', 'power'], 'module', 'rect', { propKey: 'voltage', label: 'Vout', inputType: 'number', unit: 'V', min: 2, max: 28, step: 0.1 }, { voltage: 12 }),
  makeModulePart('pwr-bms-2s', '2S 7.4V 20A Li-Ion BMS Protection', 'BMS-2S', '7.4V 20A', '2-cell lithium-ion balance & overcurrent protection board.', 'power', ['B+', 'BM', 'B-', 'P+', 'P-'], '#14532D', '#4ADE80', ['bms', '2s', 'li-ion', '18650', 'battery', 'power']),
  makeModulePart('pwr-bms-3s', '3S 11.1V 20A Li-Ion BMS Protection', 'BMS-3S', '11.1V 20A', '3-cell lithium-ion BMS with cell balancing and short protection.', 'power', ['B+', 'B2', 'B1', 'B-', 'P+', 'P-'], '#14532D', '#4ADE80', ['bms', '3s', '12v', 'li-ion', 'battery', 'power']),
  makeModulePart('pwr-bms-4s', '4S 14.8V 30A Li-Ion BMS Protection', 'BMS-4S', '14.8V 30A', '4-cell high-current Li-Ion/LiFePO4 battery management system.', 'power', ['B+', 'B3', 'B2', 'B1', 'B-', 'P+', 'P-'], '#14532D', '#4ADE80', ['bms', '4s', 'battery', 'power']),
  makeModulePart('pwr-pd-trigger', 'USB-C PD Trigger Module (5V–20V)', 'USB-C PD', '20V 5A PD', 'USB Power Delivery decoy trigger module selectable for 5V, 9V, 12V, 15V, or 20V.', 'power', ['VBUS', 'GND', 'CC1', 'CC2'], '#18181B', '#38BDF8', ['usb-c', 'pd', 'power', '20v', 'trigger'], 'module', 'rect', { propKey: 'voltage', label: 'PD V', inputType: 'number', unit: 'V', min: 5, max: 20, step: 1, presets: [5, 9, 12, 15, 20] }, { voltage: 12 }),
  makeModulePart('pwr-rail-24v', '+24V Industrial DC Power Rail', '+24V DC', '24V Rail', 'Regulated 24V industrial DC power rail for PLCs, solenoids, and steppers.', 'power', ['+24V', 'GND'], '#7C2D12', '#F59E0B', ['24v', 'power', 'rail', 'supply'], 'module', 'rect', { propKey: 'voltage', label: 'Voltage', inputType: 'number', unit: 'V', min: 1, max: 48, step: 0.5 }, { voltage: 24 }),
  makeModulePart('pwr-lipo-3v7', '3.7V 2000mAh LiPo Battery Pack', 'LiPo 3.7V', '2000mAh', 'Rechargeable single-cell lithium-polymer battery pack with JST-PH connector.', 'power', ['+', '-'], '#334155', '#FDE047', ['lipo', 'battery', '3.7v', 'power'], 'radial', 'rect', { propKey: 'voltage', label: 'Voltage', inputType: 'number', unit: 'V', min: 3, max: 4.2, step: 0.1 }, { voltage: 3.7 }),
  makeModulePart('pwr-aa-4x', '4×AA 6V Battery Holder Pack', '4xAA 6V', '6.0V Pack', '4-cell alkaline/NiMH AA battery pack for portable robotics.', 'power', ['+', '-'], '#18181B', '#EF4444', ['aa', 'battery', '6v', 'power'], 'radial', 'rect', { propKey: 'voltage', label: 'Voltage', inputType: 'number', unit: 'V', min: 4.8, max: 6.4, step: 0.1 }, { voltage: 6 }),
  makeModulePart('pwr-bridge-kbpc', 'KBPC5010 50A 1000V Bridge Rectifier', 'KBPC5010', '50A 1000V', 'Heavy-duty metal-case 50A single-phase full-wave bridge rectifier.', 'power', ['AC1', 'AC2', '+', '-'], '#475569', '#EF4444', ['bridge', 'rectifier', '50a', 'ac-dc', 'power'], 'bridge'),
  makeModulePart('pwr-bridge-kbl406', 'KBL406 4A 600V Inline Bridge Rectifier', 'KBL406', '4A 600V', '4A single-in-line full-wave AC-to-DC bridge rectifier.', 'power', ['+', 'AC1', 'AC2', '-'], '#18181B', '#38BDF8', ['bridge', 'rectifier', '4a', 'power'], 'bridge'),
  makeModulePart('pwr-ina-solar', 'CN3791 12V MPPT Solar Charger', 'CN3791', 'MPPT Solar', 'Maximum power point tracking lithium battery solar panel charger.', 'power', ['PV+', 'PV-', 'BAT+', 'BAT-'], '#065F46', '#FDE047', ['solar', 'mppt', 'charger', 'power']),
];

const SEMICONDUCTOR_AND_POWER_CATALOG: ComponentDefinition[] = [
  ...TRANSISTOR_SPECS.map(([pn, desc, sub, pkg, pins, color]) =>
    makeThreePinPart(
      `semi-${pn.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
      `${pn} ${desc}`,
      pn,
      sub,
      `${pn} (${desc}) in ${pkg.toUpperCase()} package.`,
      'power',
      pkg,
      pins,
      ['transistor', 'mosfet', 'regulator', 'power', pn.toLowerCase(), sub.toLowerCase()],
      color
    )
  ),
  ...DIODE_SPECS.map(([pn, desc, badge, color, shape]) =>
    makeAxialPart(
      `dio-${pn.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
      `${pn} ${desc}`,
      pn,
      badge,
      `${pn} (${desc}).`,
      'power',
      ['diode', 'rectifier', 'zener', 'schottky', 'tvs', pn.toLowerCase()],
      '#18181B',
      color,
      ['A', 'K'],
      shape
    )
  ),
  ...POWER_MODULES_EXTRA,
];

// ============================================================================
// 8. MICROCONTROLLERS, BARE CHIPS & CONNECTORS (68 PARTS)
// ============================================================================
const EXTRA_MCUS_AND_CONNECTORS: ComponentDefinition[] = [
  // Extra Dev Boards
  makeBoardPart('mcu-uno-r4', 'Arduino Uno R4 WiFi (RA4M1 + ESP32-S3)', 'UNO R4 WiFi', '48MHz 32-bit', '32-bit Renesas RA4M1 + ESP32-S3 with built-in 12x8 LED matrix & CAN bus.', '#0F766E', '#38BDF8', ['D13', 'D12', 'D11', 'D10', 'D9', 'D8', 'D7', 'D6', 'D5', 'D4'], ['5V', '3V3', 'GND', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5'], ['arduino', 'uno-r4', 'wifi', 'renesas', 'mcu'], 'RA4M1', 'ARM-M33', 48, 256, 32),
  makeBoardPart('mcu-nano-every', 'Arduino Nano Every (ATmega4809)', 'Nano Every', 'ATmega4809', 'Compact 5V AVR Nano board with 48KB flash and 6KB SRAM.', '#0369A1', '#F59E0B', ['D13', 'D12', 'D11', 'D10', 'D9', 'D8', 'D7', 'D6'], ['VIN', '5V', 'GND', 'A0', 'A1', 'A2', 'A3', 'A4'], ['arduino', 'nano', 'avr', 'mcu'], 'ATmega4809', 'AVR', 20, 48, 6),
  makeBoardPart('mcu-nano-33-iot', 'Arduino Nano 33 IoT (SAMD21 + WiFi)', 'Nano 33 IoT', 'SAMD21 WiFi', 'ARM Cortex-M0+ board with u-blox WiFi/BLE and 6-axis IMU.', '#0284C7', '#38BDF8', ['D13', 'D12', 'D11', 'D10', 'D9', 'D8', 'D7', 'D6'], ['3V3', 'GND', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5'], ['arduino', 'iot', 'samd21', 'wifi', 'mcu'], 'SAMD21G18', 'ARM-M0+', 48, 256, 32),
  makeBoardPart('mcu-nano-33-ble', 'Arduino Nano 33 BLE Sense (nRF52840)', 'Nano 33 BLE', 'nRF52840', 'Bluetooth 5.0 Cortex-M4F board with onboard AI/sensor suite.', '#0369A1', '#2DD4BF', ['D13', 'D12', 'D11', 'D10', 'D9', 'D8', 'D7', 'D6'], ['3V3', 'GND', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5'], ['arduino', 'ble', 'nrf52840', 'mcu'], 'nRF52840', 'ARM-M33', 64, 1024, 256),
  makeBoardPart('mcu-mkr-wifi', 'Arduino MKR WiFi 1010', 'MKR 1010', 'SAMD21+LiPo', 'IoT form-factor board with LiPo charger, WiFi, and BLE.', '#0F766E', '#5EEAD4', ['D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7'], ['5V', '3V3', 'GND', 'A0', 'A1', 'A2', 'A3', 'A4'], ['arduino', 'mkr', 'wifi', 'iot', 'mcu'], 'SAMD21', 'ARM-M0+', 48, 256, 32),
  makeBoardPart('mcu-pico-2', 'Raspberry Pi Pico 2 (RP2350)', 'Pi Pico 2', 'RP2350 150M', 'Dual Cortex-M33 / Hazard3 RISC-V MCU with 520KB SRAM and 4MB Flash.', '#15803D', '#86EFAC', ['GP0', 'GP1', 'GP2', 'GP3', 'GP4', 'GP5', 'GP6', 'GP7', 'GND'], ['VBUS', '3V3', 'GND2', 'GP26', 'GP27', 'GP28', 'GP15', 'GP14', 'GP13'], ['raspberry-pi', 'pico2', 'rp2350', 'mcu'], 'RP2350', 'ARM-M33', 150, 4096, 520),
  makeBoardPart('mcu-rp2040-zero', 'Waveshare RP2040-Zero Mini Board', 'RP2040-Zero', '133MHz Mini', 'Stamp-sized RP2040 board with USB-C and onboard WS2812 RGB LED.', '#1E3A8A', '#38BDF8', ['GP0', 'GP1', 'GP2', 'GP3', 'GP4', 'GP5', 'GP6'], ['5V', 'GND', '3V3', 'GP29', 'GP28', 'GP27', 'GP26'], ['rp2040', 'zero', 'mini', 'mcu'], 'RP2040', 'ARM-M0+', 133, 2048, 264),
  makeBoardPart('mcu-xiao-rp2040', 'Seeed Studio XIAO RP2040', 'XIAO RP2040', 'Thumb MCU', 'Thumb-sized USB-C RP2040 development board for wearables.', '#18181B', '#22C55E', ['D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6'], ['5V', 'GND', '3V3', 'D10', 'D9', 'D8', 'D7'], ['xiao', 'seeed', 'rp2040', 'mcu'], 'RP2040', 'ARM-M0+', 133, 2048, 264),
  makeBoardPart('mcu-xiao-esp32c3', 'Seeed Studio XIAO ESP32-C3', 'XIAO C3', 'WiFi+BLE5', 'Thumb-sized RISC-V WiFi + BLE 5.0 board with battery charging.', '#18181B', '#F59E0B', ['D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6'], ['5V', 'GND', '3V3', 'D10', 'D9', 'D8', 'D7'], ['xiao', 'esp32c3', 'wifi', 'ble', 'mcu'], 'ESP32-C3', 'RISC-V', 160, 4096, 400),
  makeBoardPart('mcu-xiao-esp32s3', 'Seeed Studio XIAO ESP32-S3', 'XIAO S3', 'Dual 240MHz', 'Ultra-compact ESP32-S3 with 8MB PSRAM and camera/ML support.', '#18181B', '#38BDF8', ['D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6'], ['5V', 'GND', '3V3', 'D10', 'D9', 'D8', 'D7'], ['xiao', 'esp32s3', 'ai', 'wifi', 'mcu'], 'ESP32-S3', 'Xtensa', 240, 8192, 512),
  makeBoardPart('mcu-esp32-cam', 'ESP32-CAM AI-Thinker Camera Board', 'ESP32-CAM', 'OV2640 WiFi', 'ESP32 board with OV2640 2MP camera, flash LED, and microSD slot.', '#18181B', '#F59E0B', ['5V', 'GND', 'IO12', 'IO13', 'IO15', 'IO14', 'IO2', 'IO4'], ['3V3', 'IO16', 'IO0', 'GND2', 'U0R', 'U0T', 'VCC'], ['esp32', 'camera', 'ov2640', 'wifi', 'mcu'], 'ESP32-S', 'Xtensa', 240, 4096, 520),
  makeBoardPart('mcu-esp01s', 'ESP-01S WiFi Serial Transceiver MCU', 'ESP-01S', 'ESP8266 1MB', 'Classic 8-pin ESP8266 WiFi module for IoT sensor nodes.', '#111827', '#38BDF8', ['3V3', 'RX', 'RST', 'IO0'], ['TX', 'EN', 'IO2', 'GND'], ['esp01', 'esp8266', 'wifi', 'mcu'], 'ESP8266', 'Xtensa', 80, 1024, 80),
  makeBoardPart('mcu-teensy-40', 'Teensy 4.0 (600MHz Cortex-M7)', 'Teensy 4.0', '600MHz M7', 'Ultra-fast 600MHz ARM Cortex-M7 board with CAN FD and DSP audio.', '#065F46', '#4ADE80', ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'], ['VIN', 'GND', '3V3', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5'], ['teensy', 'cortex-m7', '600mhz', 'mcu'], 'i.MX RT1062', 'ARM-M33', 600, 2048, 1024),
  makeBoardPart('mcu-stm32-f407', 'STM32F407VET6 Dev Board (168MHz)', 'STM32F407', '168MHz FPU', 'ARM Cortex-M4F board with 512KB flash, Ethernet MAC, and SDIO.', '#18181B', '#38BDF8', ['PA0', 'PA1', 'PA2', 'PA3', 'PA4', 'PA5', 'PA6', 'PA7', 'PB0'], ['5V', '3V3', 'GND', 'PB6', 'PB7', 'PB8', 'PB9', 'PC13'], ['stm32', 'f407', 'arm', 'cortex-m4', 'mcu'], 'STM32F407', 'ARM-M33', 168, 512, 192),
  makeBoardPart('mcu-stm32-h743', 'STM32H743VIT6 High-Perf Board (480MHz)', 'STM32H743', '480MHz M7', '480MHz ARM Cortex-M7 board with 2MB Flash and 1MB RAM.', '#1E293B', '#F59E0B', ['PA0', 'PA1', 'PA2', 'PA3', 'PA4', 'PA5', 'PB0', 'PB1'], ['5V', '3V3', 'GND', 'PC0', 'PC1', 'PD0', 'PD1', 'PE0'], ['stm32', 'h743', '480mhz', 'mcu'], 'STM32H743', 'ARM-M33', 480, 2048, 1024),
  makeBoardPart('mcu-stm32-g030', 'STM32G030F6P6 Minimal Cortex-M0+ Board', 'STM32G030', '64MHz M0+', 'Low-cost 64MHz ARM Cortex-M0+ breakout board.', '#1E3A8A', '#93C5FD', ['PA0', 'PA1', 'PA2', 'PA3', 'PA4', 'PA5'], ['3V3', 'GND', 'PA9', 'PA10', 'PB0', 'PB1'], ['stm32', 'g030', 'arm', 'mcu'], 'STM32G030', 'ARM-M0+', 64, 32, 8),
  makeBoardPart('mcu-ch32v003', 'CH32V003 10-Cent RISC-V Dev Board', 'CH32V003', '48MHz RV32', 'Ultra-low-cost 48MHz 32-bit QingKe RISC-V microcontroller board.', '#0F766E', '#5EEAD4', ['PA1', 'PA2', 'PC0', 'PC1', 'PC2', 'PC3', 'PC4'], ['5V', '3V3', 'GND', 'PD0', 'PD1', 'PD4', 'PD5'], ['ch32v003', 'riscv', 'mcu'], 'CH32V003', 'RISC-V', 48, 16, 2),
  makeBoardPart('mcu-nrf52840-supermini', 'nRF52840 Pro Micro SuperMini BLE', 'nRF52840', 'BLE 5.0 ZMK', 'Low-power Bluetooth 5.0 Pro Micro footprint board for wireless keyboards.', '#1E3A8A', '#38BDF8', ['TX', 'RX', 'GND', 'D2', 'D3', 'D4', 'D5', 'D6'], ['RAW', 'GND2', 'VCC', 'A3', 'A2', 'A1', 'A0', 'D15'], ['nrf52840', 'ble', 'keyboard', 'mcu'], 'nRF52840', 'ARM-M33', 64, 1024, 256),
  makeBoardPart('mcu-msp430', 'TI MSP430G2553 LaunchPad Mini', 'MSP430G2', '16-Bit ULP', 'Ultra-low-power 16-bit mixed-signal Texas Instruments MCU board.', '#991B1B', '#FCA5A5', ['P1.0', 'P1.1', 'P1.2', 'P1.3', 'P1.4', 'P1.5', 'P1.6'], ['VCC', 'GND', 'P2.0', 'P2.1', 'P2.2', 'P2.3', 'P2.4'], ['msp430', 'ti', 'low-power', 'mcu'], 'MSP430G2553', 'AVR', 16, 16, 1),
  makeBoardPart('mcu-digispark', 'Digispark ATtiny85 USB Dev Board', 'Digispark', 'USB Tiny85', 'Direct USB plug-in ATtiny85 miniature Arduino-compatible board.', '#18181B', '#F59E0B', ['P0', 'P1', 'P2', 'P3', 'P4', 'P5'], ['5V', 'GND', 'VIN'], ['digispark', 'attiny85', 'usb', 'mcu'], 'ATtiny85', 'AVR', 16, 8, 1),
  // Bare DIP Microcontroller Chips
  makeDipPart('chip-atmega8a', 'ATmega8A-PU 8-Bit AVR Microcontroller', 'ATmega8A', 'AVR 8KB', 'Classic 28-pin 8-bit AVR MCU with 8KB Flash and 1KB SRAM.', LOGIC_20_PINS, ['avr', 'atmega8', 'mcu', 'dip', 'microcontroller'], '#14B8A6', 'boards'),
  makeDipPart('chip-atmega16a', 'ATmega16A-PU 8-Bit AVR Microcontroller', 'ATmega16A', 'AVR 16KB', '40-pin AVR MCU with 16KB Flash, JTAG, and 32 I/O lines.', LOGIC_20_PINS, ['avr', 'atmega16', 'mcu', 'dip'], '#14B8A6', 'boards'),
  makeDipPart('chip-atmega32a', 'ATmega32A-PU 8-Bit AVR Microcontroller', 'ATmega32A', 'AVR 32KB', '40-pin AVR MCU with 32KB Flash and 2KB SRAM.', LOGIC_20_PINS, ['avr', 'atmega32', 'mcu', 'dip'], '#14B8A6', 'boards'),
  makeDipPart('chip-atmega1284p', 'ATmega1284P-PU High-RAM AVR MCU', 'ATmega1284P', '128KB/16KB', 'Powerhouse DIP AVR MCU with 128KB Flash and 16KB SRAM.', LOGIC_20_PINS, ['avr', 'atmega1284p', 'mcu', 'dip'], '#14B8A6', 'boards'),
  makeDipPart('chip-attiny13a', 'ATtiny13A-PU 8-Pin AVR MCU', 'ATtiny13A', '1KB AVR', 'Ultra-tiny 8-pin AVR microcontroller with 1KB Flash and 4-ch ADC.', ['PB5', 'PB3', 'PB4', 'GND', 'PB0', 'PB1', 'PB2', 'VCC'], ['attiny13', 'avr', 'mcu', 'dip8'], '#14B8A6', 'boards'),
  makeDipPart('chip-attiny2313', 'ATtiny2313A-PU 20-Pin AVR MCU', 'ATtiny2313', '2KB UART', '20-pin DIP AVR microcontroller with hardware USART.', LOGIC_20_PINS, ['attiny2313', 'avr', 'mcu', 'dip'], '#14B8A6', 'boards'),
  makeDipPart('chip-pic12f675', 'PIC12F675 8-Pin Microchip MCU', 'PIC12F675', 'PIC 8-Pin', '8-pin PIC microcontroller with 10-bit ADC and internal 4MHz oscillator.', ['VDD', 'GP5', 'GP4', 'GP3', 'GP2', 'GP1', 'GP0', 'VSS'], ['pic', 'microchip', 'pic12f675', 'mcu'], '#EF4444', 'boards'),
  makeDipPart('chip-pic16f84a', 'PIC16F84A 18-Pin Classic PIC MCU', 'PIC16F84A', 'PIC 18-Pin', 'Legendary 18-pin Microchip PIC microcontroller for learning embedded assembly/C.', LOGIC_16_PINS, ['pic', 'pic16f84a', 'microchip', 'mcu'], '#EF4444', 'boards'),
  makeDipPart('chip-pic16f628a', 'PIC16F628A 18-Pin PIC MCU w/ UART', 'PIC16F628A', 'PIC UART', 'Enhanced 18-pin PIC microcontroller with USART, PWM, and dual comparators.', LOGIC_16_PINS, ['pic', 'pic16f628a', 'microchip', 'mcu'], '#EF4444', 'boards'),
  makeDipPart('chip-pic18f2550', 'PIC18F2550 USB Full-Speed PIC MCU', 'PIC18F2550', 'PIC USB', '28-pin Microchip PIC18 MCU with built-in USB 2.0 full-speed transceiver.', LOGIC_20_PINS, ['pic', 'pic18f2550', 'usb', 'mcu'], '#EF4444', 'boards'),
  makeDipPart('chip-pic18f4550', 'PIC18F4550 40-Pin USB PIC MCU', 'PIC18F4550', '40P USB', '40-pin Microchip PIC18 microcontroller with USB 2.0 and 13-ch ADC.', LOGIC_20_PINS, ['pic', 'pic18f4550', 'usb', 'mcu'], '#EF4444', 'boards'),
  makeDipPart('chip-8051', 'AT89S52 8051-Architecture 8-Bit MCU', 'AT89S52', '8051 ISP', 'Classic Intel 8051-compatible microcontroller with 8KB ISP Flash.', LOGIC_20_PINS, ['8051', 'at89s52', 'mcu', 'dip'], '#F59E0B', 'boards'),
  makeDipPart('chip-z80', 'Z80 CPU Classic 8-Bit Microprocessor', 'Z84C00', 'Z80 8-Bit', 'Iconic Zilog Z80 8-bit microprocessor for retro computer builds.', LOGIC_20_PINS, ['z80', 'cpu', 'retro', 'microprocessor'], '#F59E0B', 'boards'),
  makeDipPart('chip-6502', 'W65C02S 8-Bit Microprocessor', 'W65C02S', '6502 CPU', 'Modern static CMOS 6502 8-bit CPU for breadboard retro computers.', LOGIC_20_PINS, ['6502', 'cpu', 'retro', 'microprocessor'], '#F59E0B', 'boards'),
  // Connectors, Headers, Terminals & Sockets (30 parts)
  ...[
    { slug: 'term-2p', name: '2-Pin 5.08mm Screw Terminal Block', pn: 'KF301-2P', pins: ['1', '2'], color: '#15803D' },
    { slug: 'term-3p', name: '3-Pin 5.08mm Screw Terminal Block', pn: 'KF301-3P', pins: ['1', '2', '3'], color: '#15803D' },
    { slug: 'term-4p', name: '4-Pin 5.08mm Screw Terminal Block', pn: 'KF301-4P', pins: ['1', '2', '3', '4'], color: '#15803D' },
    { slug: 'term-6p', name: '6-Pin 5.08mm Screw Terminal Block', pn: 'KF301-6P', pins: ['1', '2', '3', '4', '5', '6'], color: '#15803D' },
    { slug: 'jst-xh-2p', name: 'JST-XH 2.54mm 2-Pin Connector', pn: 'XH-2P', pins: ['1', '2'], color: '#CBD5E1' },
    { slug: 'jst-xh-3p', name: 'JST-XH 2.54mm 3-Pin Connector', pn: 'XH-3P', pins: ['1', '2', '3'], color: '#CBD5E1' },
    { slug: 'jst-xh-4p', name: 'JST-XH 2.54mm 4-Pin Connector', pn: 'XH-4P', pins: ['1', '2', '3', '4'], color: '#CBD5E1' },
    { slug: 'jst-ph-2p', name: 'JST-PH 2.0mm LiPo Battery Jack', pn: 'PH-2P', pins: ['+', '-'], color: '#CBD5E1' },
    { slug: 'hdr-1x4', name: '1×4 Pin Male Header (2.54mm)', pn: 'HDR-1x4', pins: ['1', '2', '3', '4'], color: '#18181B' },
    { slug: 'hdr-1x6', name: '1×6 Pin Male Header (2.54mm)', pn: 'HDR-1x6', pins: ['1', '2', '3', '4', '5', '6'], color: '#18181B' },
    { slug: 'hdr-1x8', name: '1×8 Pin Male Header (2.54mm)', pn: 'HDR-1x8', pins: ['1', '2', '3', '4', '5', '6', '7', '8'], color: '#18181B' },
    { slug: 'hdr-2x3-isp', name: '2×3 AVR ICSP Programming Header', pn: 'ICSP-6P', pins: ['MISO', 'VCC', 'SCK', 'MOSI', 'RST', 'GND'], color: '#18181B' },
    { slug: 'hdr-swd', name: '4-Pin ARM SWD Debug Header', pn: 'SWD-4P', pins: ['3V3', 'SWDIO', 'SWCLK', 'GND'], color: '#18181B' },
    { slug: 'usb-c-brk', name: 'USB Type-C 16-Pin Breakout Board', pn: 'USB-C', pins: ['VBUS', 'GND', 'D+', 'D-', 'CC1', 'CC2'], color: '#1E3A8A' },
    { slug: 'usb-micro-brk', name: 'Micro-USB 5-Pin Breakout Board', pn: 'uUSB', pins: ['VBUS', 'D-', 'D+', 'ID', 'GND'], color: '#1E3A8A' },
    { slug: 'usb-a-brk', name: 'USB Type-A Female Breakout', pn: 'USB-A', pins: ['5V', 'D-', 'D+', 'GND'], color: '#1E3A8A' },
    { slug: 'dc-jack-5521', name: 'DC-005 5.5×2.1mm Barrel Power Jack', pn: 'DC-005', pins: ['V+', 'GND', 'SW'], color: '#18181B' },
    { slug: 'audio-trs', name: '3.5mm Stereo TRS Audio Jack', pn: 'PJ-320A', pins: ['TIP', 'RING', 'SLV'], color: '#18181B' },
    { slug: 'audio-635', name: '6.35mm (1/4") Guitar Mono Jack', pn: 'TRS-6.35', pins: ['TIP', 'SLV', 'SW'], color: '#334155' },
    { slug: 'xlr-3p', name: '3-Pin Balanced Audio XLR Connector', pn: 'XLR-3P', pins: ['GND', 'HOT', 'COLD'], color: '#334155' },
    { slug: 'midi-din5', name: '5-Pin DIN MIDI Connector', pn: 'DIN-5', pins: ['1', '2', '3', '4', '5'], color: '#18181B' },
    { slug: 'rj45-brk', name: 'RJ45 8P8C Ethernet Jack Breakout', pn: 'RJ45', pins: ['1', '2', '3', '4', '5', '6', '7', '8'], color: '#1E3A8A' },
    { slug: 'db9-rs232', name: 'DB9 Male RS-232 Serial Connector', pn: 'DB9-M', pins: ['DCD', 'RXD', 'TXD', 'DTR', 'GND'], color: '#334155' },
    { slug: 'sma-rf', name: '50Ω SMA Female RF Antenna Jack', pn: 'SMA-50', pins: ['RF', 'GND1', 'GND2'], color: '#CA8A04' },
    { slug: 'bnc-rf', name: '50Ω BNC Oscilloscope Probe Jack', pn: 'BNC-50', pins: ['SIG', 'GND'], color: '#64748B' },
    { slug: 'xt60-pwr', name: 'XT60 High-Current 60A Battery Connector', pn: 'XT60', pins: ['+', '-'], color: '#CA8A04' },
    { slug: 'qwiic-conn', name: 'Qwiic / STEMMA QT 4-Pin I2C Header', pn: 'QWIIC', pins: ['GND', '3V3', 'SDA', 'SCL'], color: '#18181B' },
    { slug: 'dip8-sock', name: '8-Pin Machined IC DIP Socket', pn: 'SOCK-8', pins: ['1', '2', '3', '4', '5', '6', '7', '8'], color: '#18181B' },
    { slug: 'dip16-sock', name: '16-Pin IC DIP Socket', pn: 'SOCK-16', pins: ['1', '2', '3', '4', '5', '6', '7', '8'], color: '#18181B' },
    { slug: 'test-point', name: 'Gold Oscilloscope Test Point Loop', pn: 'TP-LOOP', pins: ['TP', 'GND'], color: '#F59E0B' },
  ].map((c) =>
    makeModulePart(
      `conn-${c.slug}`,
      c.name,
      c.pn,
      'Connector',
      `${c.name} PCB interface connector.`,
      'passive',
      c.pins,
      c.color,
      '#F59E0B',
      ['connector', 'header', 'terminal', 'jack', 'passive', c.pn.toLowerCase()],
      'module',
      'rect'
    )
  ),
];

// ============================================================================
// 9. SENSORS, LEDS, DISPLAYS, ACTUATORS, SWITCHES, POTS & RF COMMS (155 PARTS)
// ============================================================================
const EXTRA_SENSORS: ComponentDefinition[] = [
  // MQ Gas Sensor Family
  ...[
    ['mq3', 'MQ-3', 'Alcohol / Ethanol'],
    ['mq4', 'MQ-4', 'Methane / CNG'],
    ['mq5', 'MQ-5', 'Natural Gas / LPG'],
    ['mq6', 'MQ-6', 'LPG / Butane'],
    ['mq7', 'MQ-7', 'Carbon Monoxide CO'],
    ['mq8', 'MQ-8', 'Hydrogen H2'],
    ['mq9', 'MQ-9', 'CO & Flammable Gas'],
    ['mq135', 'MQ-135', 'Air Quality NH3/CO2'],
  ].map(([slug, pn, gas]) =>
    makeModulePart(`sens-${slug}`, `${pn} ${gas} Gas Sensor`, pn, gas.slice(0, 12), `Semiconductor gas detector module sensitive to ${gas}.`, 'sensors', ['VCC', 'GND', 'DO', 'AO'], '#1E3A8A', '#F59E0B', ['gas', 'sensor', slug, gas.toLowerCase()], 'module', 'round', { propKey: 'gasPpm', label: 'PPM', inputType: 'number', unit: 'ppm', min: 0, max: 2000, step: 10 }, { gasPpm: 180 })
  ),
  // Environmental, Temperature, IMU, Optical, Water & Industrial Sensors
  ...[
    ['bme280', 'BME280', 'Temp/Hum/Baro', 'I2C/SPI environmental sensor for temperature, humidity, and barometric pressure.', ['VCC', 'GND', 'SCL', 'SDA'], '#581C87', '#D8B4FE'],
    ['sht40', 'SHT40', '±0.1°C/1% RH', 'Sensirion 4th-gen ultra-accurate I2C temperature & humidity sensor.', ['VIN', 'GND', 'SCL', 'SDA'], '#1E3A8A', '#38BDF8'],
    ['sgp30', 'SGP30', 'TVOC & eCO2', 'I2C indoor air quality sensor measuring TVOC and equivalent CO2.', ['VIN', 'GND', 'SCL', 'SDA'], '#065F46', '#6EE7B7'],
    ['ccs811', 'CCS811', 'eCO2 / VOC', 'Digital gas sensor for indoor air quality monitoring over I2C.', ['VCC', 'GND', 'SCL', 'SDA', 'WAK'], '#581C87', '#F59E0B'],
    ['scd40', 'SCD40', 'True CO2 NDIR', 'Photoacoustic true CO2 sensor (400–2000 ppm) over I2C.', ['VIN', 'GND', 'SCL', 'SDA'], '#1E293B', '#22C55E'],
    ['dht11', 'DHT11', 'Temp & Hum', 'Entry-level single-wire digital temperature (0-50°C) & humidity sensor.', ['VCC', 'DATA', 'GND'], '#0284C7', '#E0F2FE'],
    ['tmp36', 'TMP36', '10mV/°C Temp', 'Low-voltage analog temperature sensor (-40°C to +125°C).', ['VS', 'VOUT', 'GND'], '#18181B', '#F59E0B'],
    ['mcp9808', 'MCP9808', '±0.25°C I2C', 'High-accuracy I2C digital temperature sensor.', ['VDD', 'GND', 'SCL', 'SDA', 'ALT'], '#1E3A8A', '#93C5FD'],
    ['mlx90614', 'MLX90614', 'IR Non-Contact', 'Contactless infrared medical/industrial thermometer over I2C.', ['VIN', 'GND', 'SCL', 'SDA'], '#581C87', '#F472B6'],
    ['max31855', 'MAX31855', 'K-Type SPI', 'Cold-junction compensated K-type thermocouple amplifier (-200 to 1350°C).', ['VIN', 'GND', 'DO', 'CS', 'CLK'], '#1E3A8A', '#F59E0B'],
    ['mpu9250', 'MPU-9250', '9-DOF IMU', '9-axis gyroscope, accelerometer, and AK8963 magnetometer over I2C/SPI.', ['VCC', 'GND', 'SCL', 'SDA', 'INT'], '#1E3A8A', '#38BDF8'],
    ['bno055', 'BNO055', '9-DOF Fusion', 'Absolute orientation IMU with onboard Cortex-M0 quaternion fusion.', ['VIN', 'GND', 'SDA', 'SCL', 'ADR'], '#1E40AF', '#FDE047'],
    ['icm20948', 'ICM-20948', '9-Axis IMU', 'Low-power next-gen 9-axis motion tracking IMU breakout.', ['VIN', 'GND', 'SCL', 'SDA', 'CS'], '#991B1B', '#FCA5A5'],
    ['adxl345', 'ADXL345', '3-Axis ±16g', 'Digital 3-axis accelerometer with tap/free-fall detection.', ['VCC', 'GND', 'CS', 'INT1', 'SDO', 'SDA', 'SCL'], '#1D4ED8', '#93C5FD'],
    ['lis3dh', 'LIS3DH', 'Triple Accel', 'Low-power 3-axis accelerometer with built-in 10-bit ADC.', ['VIN', 'GND', 'SCL', 'SDA', 'INT'], '#18181B', '#38BDF8'],
    ['qmc5883l', 'QMC5883L', '3-Axis Compass', 'High-sensitivity 3-axis digital magnetometer compass module.', ['VCC', 'GND', 'SCL', 'SDA', 'DRDY'], '#1E3A8A', '#5EEAD4'],
    ['lsm6ds3', 'LSM6DS3', '6-DOF IMU', 'Always-on 3D accelerometer and 3D gyroscope sensor breakout.', ['VCC', 'GND', 'SCL', 'SDA', 'INT1'], '#065F46', '#6EE7B7'],
    ['vl53l1x', 'VL53L1X', '4m Laser ToF', 'Long-range 4-meter laser Time-of-Flight ranging sensor over I2C.', ['VIN', 'GND', 'SCL', 'SDA', 'XSH'], '#581C87', '#F472B6'],
    ['gp2y0a21', 'GP2Y0A21', '10-80cm IR', 'Sharp analog infrared distance measuring sensor (10 to 80 cm).', ['VO', 'GND', 'VCC'], '#18181B', '#EF4444'],
    ['tsl2561', 'TSL2561', 'IR+Vis Lux', 'Broadband and infrared luminosity light sensor over I2C.', ['VIN', 'GND', 'SCL', 'SDA', 'INT'], '#1E3A8A', '#FDE047'],
    ['veml7700', 'VEML7700', '120k Lux I2C', 'High-accuracy 16-bit ambient light sensor (0 to 120,000 lux).', ['VIN', 'GND', 'SCL', 'SDA'], '#18181B', '#FDE047'],
    ['tcs34725', 'TCS34725', 'RGB Color', 'RGB + Clear color sensor with IR blocking filter and white LED.', ['VIN', 'GND', 'SCL', 'SDA', 'LED'], '#1E3A8A', '#EC4899'],
    ['apds9960', 'APDS-9960', 'Gesture/RGB', 'Proximity, RGB color, and directional hand gesture sensor.', ['VCC', 'GND', 'SCL', 'SDA', 'INT'], '#581C87', '#38BDF8'],
    ['tcrt5000', 'TCRT5000', 'Line Track IR', 'Reflective optical IR line-following and obstacle sensor.', ['VCC', 'GND', 'DO', 'AO'], '#1E3A8A', '#EF4444'],
    ['ky032', 'KY-032', 'IR Obstacle', 'Adjustable 2–40cm infrared obstacle avoidance module.', ['GND', 'VCC', 'OUT', 'EN'], '#18181B', '#F59E0B'],
    ['ina226', 'INA226', '36V 16B V/I', 'Precision 16-bit bi-directional current and power monitor over I2C.', ['VCC', 'GND', 'SCL', 'SDA', 'IN+', 'IN-'], '#581C87', '#F59E0B'],
    ['zmpt101b', 'ZMPT101B', '250V AC Volt', 'Isolated single-phase AC mains voltage transformer sensor module.', ['VCC', 'GND', 'OUT', 'AC1', 'AC2'], '#1D4ED8', '#EF4444'],
    ['sct013', 'SCT-013', '30A AC Clamp', 'Non-invasive split-core AC current transformer sensor.', ['S+', 'S-'], '#1E40AF', '#38BDF8'],
    ['ad8232', 'AD8232', 'ECG Heart', 'Single-lead heart rate / ECG analog front-end sensor module.', ['3V3', 'GND', 'OUT', 'LO-', 'LO+'], '#991B1B', '#FCA5A5'],
    ['pulse-xd58', 'XD-58C', 'Optical Pulse', 'Plug-and-play optical fingertip heart-rate pulse sensor.', ['SIG', 'VCC', 'GND'], '#18181B', '#EF4444'],
    ['water-lvl', 'WL-01', 'Water Level', 'Analog water depth & leak detection trace sensor.', ['S', '+', '-'], '#991B1B', '#38BDF8'],
    ['rain-drop', 'YL-83', 'Rain Sensor', 'Weather raindrop & moisture detection sensor plate + comparator.', ['VCC', 'GND', 'DO', 'AO'], '#1E3A8A', '#38BDF8'],
    ['soil-cap', 'SOIL-CAP', 'Capacitive', 'Corrosion-resistant capacitive soil moisture probe.', ['AUOT', 'VCC', 'GND'], '#18181B', '#22C55E'],
    ['ph-4502c', 'PH-4502C', 'Liquid pH', 'Analog liquid acidity/alkalinity pH probe interface module (0–14 pH).', ['V+', 'G', 'PO', 'DO', 'TO'], '#1E3A8A', '#A78BFA'],
    ['tds-v1', 'TDS-V1', 'Water TDS', 'Total dissolved solids water quality conductivity sensor (0–1000 ppm).', ['A', '+', '-'], '#18181B', '#2DD4BF'],
    ['flow-yfs201', 'YF-S201', 'Water Flow', 'Hall-effect turbine liquid flow rate sensor (1–30 L/min).', ['VCC', 'GND', 'PULSE'], '#18181B', '#38BDF8'],
    ['loadcell-5kg', 'HX-5KG', '5kg Load Cell', 'Aluminum bar strain-gauge Wheatstone bridge weight sensor (5kg).', ['E+', 'E-', 'A+', 'A-'], '#475569', '#F59E0B'],
    ['ky037-snd', 'KY-037', 'High-Sens Mic', 'Electret microphone sound detector with digital threshold & analog out.', ['AO', 'GND', '+', 'DO'], '#991B1B', '#F59E0B'],
    ['sw420-vib', 'SW-420', 'Vibration', 'Normally-closed seismic/impact vibration switch sensor module.', ['VCC', 'GND', 'DO'], '#1E3A8A', '#F59E0B'],
    ['piezo-knock', 'PZ-KNOCK', 'Piezo Knock', 'Piezoelectric disc impact and drum trigger vibration sensor.', ['S', 'GND'], '#CA8A04', '#FEF08A'],
    ['uv-guva', 'GUVA-S12SD', 'UV Index', 'Ultraviolet light intensity photodiode sensor (240–370nm).', ['VCC', 'GND', 'OUT'], '#581C87', '#D8B4FE'],
    ['emg-myo', 'MyoWare', 'Muscle EMG', 'Surface electromyography (EMG) muscle contraction sensor.', ['+', '-', 'SIG'], '#18181B', '#22C55E'],
    ['speed-lm393', 'FC-03', 'Optical RPM', 'Slotted optical opto-interrupter wheel encoder for motor RPM.', ['VCC', 'GND', 'DO', 'AO'], '#1E3A8A', '#38BDF8'],
    ['r307-fp', 'R307', 'Fingerprint', 'Optical biometric fingerprint scanner with UART storage for 1000 templates.', ['5V', 'GND', 'TX', 'RX'], '#18181B', '#22C55E'],
  ].map(([slug, pn, sub, desc, pins, bg, accent]) =>
    makeModulePart(`sens-${slug}`, `${pn} ${sub} Sensor`, pn as string, sub as string, desc as string, 'sensors', pins as string[], bg as string, accent as string, ['sensor', slug as string, (pn as string).toLowerCase()])
  ),
];

const EXTRA_LEDS_AND_DISPLAYS: ComponentDefinition[] = [
  // Specialty LEDs
  ...[
    ['led-5mm-red', '5mm Red Diffused LED', 'LED-5R', '2.0V 630nm', '#DC2626'],
    ['led-5mm-grn', '5mm Green Diffused LED', 'LED-5G', '2.2V 525nm', '#16A34A'],
    ['led-5mm-blu', '5mm Super-Bright Blue LED', 'LED-5B', '3.2V 470nm', '#2563EB'],
    ['led-5mm-yel', '5mm Amber/Yellow LED', 'LED-5Y', '2.1V 590nm', '#EAB308'],
    ['led-5mm-wht', '5mm Cool White LED', 'LED-5W', '3.2V 6000K', '#F8FAFC'],
    ['led-5mm-ww', '5mm Warm White LED', 'LED-5WW', '3.1V 3000K', '#FEF08A'],
    ['led-5mm-uv', '5mm Ultraviolet 395nm LED', 'LED-UV', '3.4V 395nm', '#9333EA'],
    ['led-10mm-jumbo', '10mm Jumbo High-Output LED', 'LED-10MM', '10mm High', '#F59E0B'],
    ['led-cob-3w', '3W High-Power Star LED', 'LED-3W', '3W 700mA', '#FEF3C7'],
    ['led-cob-10w', '10W 12V COB LED Array', 'COB-10W', '12V 900mA', '#FDE047'],
    ['led-bicolor-rg', 'Bi-Color Red/Green 3-Pin LED', 'LED-RG', 'Red/Green', '#22C55E'],
    ['led-smd-5050', '5050 SMD RGB LED Breakout', 'SMD-5050', 'RGB SMD', '#EC4899'],
    ['led-ws2812-8', 'WS2812B 8-LED NeoPixel Stick', 'WS2812-8', '8x ARGB', '#EC4899'],
    ['led-ws2812-64', 'WS2812B 8×8 NeoPixel Matrix', 'WS2812-64', '64x ARGB', '#EC4899'],
    ['led-apa102', 'APA102 DotStar SPI RGB Strip', 'APA102', 'SPI ARGB', '#38BDF8'],
  ].map(([slug, name, pn, sub, accent]) =>
    makeRadialPart(
      slug,
      name,
      pn,
      pn,
      sub,
      `${name} optoelectronic emitter (${sub}).`,
      'outputs',
      ['led', 'light', 'output', slug],
      '#18181B',
      accent,
      'round',
      ['A', 'C'],
      { propKey: 'forwardV', label: 'Vf', inputType: 'number', unit: 'V', min: 1.2, max: 14, step: 0.1 },
      { forwardV: 2.2 }
    )
  ),
  // Additional Displays
  ...[
    ['disp-oled-091', '0.91" 128×32 OLED I2C Display', 'OLED 0.91"', '128x32 I2C', ['GND', 'VCC', 'SCL', 'SDA'], '#1E3A8A', '#38BDF8'],
    ['disp-ips-154', '1.54" 240×240 IPS ST7789 Display', 'ST7789', '240x240 IPS', ['GND', 'VCC', 'SCL', 'SDA', 'RES', 'DC', 'BLK'], '#18181B', '#F472B6'],
    ['disp-tft-18', '1.8" 128×160 ST7735 SPI TFT', 'ST7735', '128x160 TFT', ['VCC', 'GND', 'CS', 'RST', 'A0', 'SDA', 'SCK'], '#991B1B', '#38BDF8'],
    ['disp-tft-35', '3.5" 480×320 ILI9488 Touch TFT', 'ILI9488', '3.5" Touch', ['VCC', 'GND', 'CS', 'RST', 'DC', 'MOSI', 'SCK'], '#991B1B', '#F59E0B'],
    ['disp-lcd-1602-i2c', 'LCD 16×2 I2C Backpack Module', 'LCD 16x2', 'I2C 0x27', ['GND', 'VCC', 'SDA', 'SCL'], '#15803D', '#BEF264'],
    ['disp-lcd-12864', 'ST7920 128×64 Graphic LCD', 'LCD 12864', 'Graphic LCD', ['GND', 'VCC', 'RS', 'RW', 'E', 'PSB'], '#1E40AF', '#93C5FD'],
    ['disp-nokia-5110', 'Nokia 5110 84×48 PCD8544 LCD', 'NOKIA 5110', '84x48 SPI', ['RST', 'CE', 'DC', 'DIN', 'CLK', 'VCC', 'GND'], '#991B1B', '#BAE6FD'],
    ['disp-nextion-28', 'Nextion 2.8" Smart UART HMI Touch', 'NX3224T', 'UART HMI', ['+5V', 'TX', 'RX', 'GND'], '#18181B', '#38BDF8'],
    ['disp-7seg-ca', '7-Segment Display (Common Anode)', '7SEG-CA', 'Common +', ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'COM'], '#18181B', '#EF4444'],
    ['disp-14seg', '14-Segment Alphanumeric LED', '14-SEG', 'Alpha LED', ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'COM'], '#18181B', '#22C55E'],
    ['disp-tm1638', 'TM1638 8-Digit LED + 8-Key Panel', 'TM1638', '8-Dig + Keys', ['VCC', 'GND', 'STB', 'CLK', 'DIO'], '#18181B', '#EF4444'],
    ['disp-max7219-4x', 'MAX7219 32×8 Dot-Matrix Marquee', 'MAX7219 4x', '32x8 Matrix', ['VCC', 'GND', 'DIN', 'CS', 'CLK'], '#15803D', '#EF4444'],
  ].map(([slug, name, pn, sub, pins, bg, accent]) =>
    makeModulePart(slug as string, name as string, pn as string, sub as string, `${name} display module.`, 'displays', pins as string[], bg as string, accent as string, ['display', 'screen', 'lcd', 'oled', 'tft', slug as string], 'display')
  ),
];

const EXTRA_ACTUATORS_SWITCHES_COMMS: ComponentDefinition[] = [
  // Actuators, Motors & Relays
  ...[
    ['act-nema17', 'NEMA 17 Bipolar Stepper Motor (1.8°)', 'NEMA 17', '1.8° 1.7A', ['A+', 'A-', 'B+', 'B-'], '#1E293B', '#F59E0B', 'can'],
    ['act-nema23', 'NEMA 23 High-Torque CNC Stepper', 'NEMA 23', '3A 2.2Nm', ['A+', 'A-', 'B+', 'B-'], '#18181B', '#EF4444', 'can'],
    ['act-28byj48', '28BYJ-48 5V Geared Stepper Motor', '28BYJ-48', '5V Geared', ['IN1', 'IN2', 'IN3', 'IN4', '5V'], '#475569', '#38BDF8', 'round'],
    ['act-mg996r', 'MG996R Metal-Gear High-Torque Servo', 'MG996R', '10kg·cm', ['SIG', 'VCC', 'GND'], '#18181B', '#F59E0B', 'rect'],
    ['act-ds3218', 'DS3218 20kg Waterproof Servo', 'DS3218', '20kg·cm', ['SIG', 'VCC', 'GND'], '#991B1B', '#F59E0B', 'rect'],
    ['act-tt-motor', 'Yellow TT Geared Robot DC Motor', 'TT-MOTOR', '3-6V Gear', ['M+', 'M-'], '#CA8A04', '#FEF08A', 'rect'],
    ['act-n20-gear', 'N20 Micro Metal Gearmotor (6V 300RPM)', 'N20-300', '6V Metal', ['M+', 'M-'], '#475569', '#F59E0B', 'can'],
    ['act-relay-2ch', '2-Channel 5V Opto-Isolated Relay', 'RELAY-2CH', '2x 10A AC', ['VCC', 'GND', 'IN1', 'IN2'], '#1E3A8A', '#38BDF8', 'rect'],
    ['act-relay-4ch', '4-Channel 5V Opto-Isolated Relay', 'RELAY-4CH', '4x 10A AC', ['VCC', 'GND', 'IN1', 'IN2', 'IN3', 'IN4'], '#1E3A8A', '#38BDF8', 'rect'],
    ['act-relay-8ch', '8-Channel 5V Industrial Relay Board', 'RELAY-8CH', '8x 10A AC', ['VCC', 'GND', 'IN1', 'IN2', 'IN3', 'IN4', 'IN5', 'IN6'], '#1E3A8A', '#F59E0B', 'rect'],
    ['act-relay-12v', '12V 30A High-Power Automotive Relay', 'SLA-12V', '12V 30A', ['COIL+', 'COIL-', 'COM', 'NO', 'NC'], '#18181B', '#EF4444', 'rect'],
    ['act-linear', '12V Electric Linear Actuator (100mm)', 'LIN-100', '12V 500N', ['M+', 'M-'], '#334155', '#38BDF8', 'can'],
    ['act-valve-12v', '12V Solenoid Water Valve (NC)', 'VALVE-12V', '12V Water', ['+', '-'], '#1E3A8A', '#38BDF8', 'can'],
    ['act-buzzer-act', '5V Active Continuous Piezo Buzzer', 'BUZ-ACT', '5V 2.3kHz', ['+', '-'], '#18181B', '#F59E0B', 'round'],
    ['act-siren-12v', '12V 110dB Piezo Alarm Siren', 'SIREN-12V', '110dB 12V', ['+', '-'], '#991B1B', '#FCA5A5', 'round'],
    ['act-mist-maker', '113kHz Ultrasonic Mist Atomizer Disc', 'MIST-113K', '113kHz Fog', ['+', '-'], '#475569', '#38BDF8', 'round'],
    ['act-heater-12v', '12V 40W Cartridge Heater Element', 'HTR-40W', '12V 40W', ['1', '2'], '#991B1B', '#F59E0B', 'can'],
    ['act-fan-5v', '5V 40mm Brushless Cooling Fan', 'FAN-5V', '5V 40mm', ['+', '-', 'TACH'], '#18181B', '#38BDF8', 'round'],
  ].map(([slug, name, pn, sub, pins, bg, accent, shape]) =>
    makeModulePart(slug as string, name as string, pn as string, sub as string, `${name} electromechanical actuator.`, 'outputs', pins as string[], bg as string, accent as string, ['actuator', 'motor', 'relay', 'output', slug as string], 'actuator', shape as 'rect' | 'round' | 'can')
  ),
  // Extra Switches, Pots & Input Devices
  ...[
    ['inp-pot-1k', '1kΩ Linear Rotary Potentiometer', 'B1K', '1kΩ Lin', ['1', 'W', '3'], 1000],
    ['inp-pot-5k', '5kΩ Linear Rotary Potentiometer', 'B5K', '5kΩ Lin', ['1', 'W', '3'], 5000],
    ['inp-pot-20k', '20kΩ Linear Rotary Potentiometer', 'B20K', '20kΩ Lin', ['1', 'W', '3'], 20000],
    ['inp-pot-50k', '50kΩ Linear Rotary Potentiometer', 'B50K', '50kΩ Lin', ['1', 'W', '3'], 50000],
    ['inp-pot-100k', '100kΩ Linear Rotary Potentiometer', 'B100K', '100kΩ Lin', ['1', 'W', '3'], 100000],
    ['inp-pot-250k', '250kΩ Audio Log Potentiometer', 'A250K', '250kΩ Log', ['1', 'W', '3'], 250000],
    ['inp-pot-500k', '500kΩ Guitar Tone Potentiometer', 'A500K', '500kΩ Log', ['1', 'W', '3'], 500000],
    ['inp-pot-1m', '1MΩ High-Impedance Potentiometer', 'B1M', '1MΩ Lin', ['1', 'W', '3'], 1000000],
    ['inp-pot-dual', '10kΩ Dual-Gang Stereo Potentiometer', 'B10Kx2', 'Stereo 10k', ['L1', 'LW', 'L3', 'R1', 'RW', 'R3'], 10000],
    ['inp-dip-2', '2-Position Red DIP Switch', 'DIP-2', '2-Pos SW', ['A1', 'A2', 'B1', 'B2'], 0],
    ['inp-dip-6', '6-Position Red DIP Switch', 'DIP-6', '6-Pos SW', ['A1', 'A2', 'A3', 'B1', 'B2', 'B3'], 0],
    ['inp-dip-8', '8-Position Red DIP Switch', 'DIP-8', '8-Pos SW', ['1', '2', '3', '4', '5', '6', '7', '8'], 0],
    ['inp-rocker', 'SPST Rocker Power Switch (10A)', 'KCD1', 'ON/OFF', ['IN', 'OUT'], 0],
    ['inp-dpdt', 'DPDT 6-Pin Toggle Switch', 'MTS-202', 'DPDT SW', ['A1', 'AC', 'A2', 'B1', 'BC', 'B2'], 0],
    ['inp-keylock', '2-Position Metal Keylock Switch', 'KEY-SW', 'Security', ['COM', 'NO'], 0],
    ['inp-tact-12mm', '12×12mm Large Tactile Pushbutton', 'TACT-12', 'Momentary', ['1A', '1B', '2A', '2B'], 0],
    ['inp-arcade-btn', '30mm Illuminated Arcade Pushbutton', 'ARC-30', 'Arcade SW', ['COM', 'NO', 'LED+', 'LED-'], 0],
    ['inp-keypad-3x4', '3×4 Telephone Matrix Keypad (12-Key)', 'KEY-3x4', '12 Keys', ['R1', 'R2', 'R3', 'R4', 'C1', 'C2', 'C3'], 0],
    ['inp-keypad-1x4', '1×4 Membrane 4-Button Strip', 'KEY-1x4', '4 Keys', ['COM', 'K1', 'K2', 'K3', 'K4'], 0],
    ['inp-ttp229', 'TTP229 16-Key Capacitive Touch Pad', 'TTP229', '16-Key I2C', ['VCC', 'GND', 'SCL', 'SDO'], 0],
    ['inp-mpr121', 'MPR121 12-Key Capacitive Touch I2C', 'MPR121', '12Ch Touch', ['VIN', 'GND', 'SCL', 'SDA', 'IRQ'], 0],
    ['inp-thumb-pot', '10kΩ Thumbwheel Potentiometer', 'WHEEL-10K', 'Thumb 10k', ['1', 'W', '3'], 10000],
  ].map(([slug, name, pn, sub, pins, ohms]) =>
    makeModulePart(
      slug as string,
      name as string,
      pn as string,
      sub as string,
      `${name} manual user input control.`,
      'inputs',
      pins as string[],
      (slug as string).includes('dip') ? '#B91C1C' : '#1E293B',
      '#F59E0B',
      ['input', 'switch', 'potentiometer', 'button', slug as string],
      'actuator',
      (slug as string).includes('pot') ? 'round' : 'rect',
      (ohms as number) > 0
        ? { propKey: 'maxOhms', label: 'Resistance', inputType: 'number', unit: 'Ω', min: 100, max: 2000000, step: 100 }
        : undefined,
      (ohms as number) > 0 ? { maxOhms: ohms as number } : undefined
    )
  ),
  // Extra RF, Wireless & Comms Modules
  ...[
    ['rf-hc06', 'HC-06 Bluetooth 2.0 Slave Module', 'HC-06', 'BT UART', ['VCC', 'GND', 'TXD', 'RXD'], '#0369A1', '#38BDF8'],
    ['rf-hm10', 'HM-10 Bluetooth 4.0 BLE Module', 'HM-10', 'BLE 4.0', ['VCC', 'GND', 'TXD', 'RXD', 'STATE'], '#0284C7', '#5EEAD4'],
    ['rf-sx1262', 'SX1262 LoRa 868/915MHz Transceiver', 'SX1262', 'LoRa 22dBm', ['VCC', 'GND', 'SCK', 'MISO', 'MOSI', 'NSS', 'BUSY'], '#18181B', '#F59E0B'],
    ['rf-rfm95w', 'RFM95W LoRa 915MHz Breakout', 'RFM95W', 'LoRa SPI', ['VIN', 'GND', 'SCK', 'MISO', 'MOSI', 'CS', 'G0'], '#1E3A8A', '#F59E0B'],
    ['rf-cc1101', 'CC1101 433MHz Sub-GHz Transceiver', 'CC1101', '433MHz SPI', ['VCC', 'GND', 'SI', 'SCLK', 'SO', 'CSN', 'GDO0'], '#065F46', '#4ADE80'],
    ['rf-fs1000a', 'FS1000A 433MHz ASK RF Transmitter', 'FS1000A', '433MHz TX', ['DATA', 'VCC', 'GND'], '#15803D', '#FDE047'],
    ['rf-xymk5v', 'XY-MK-5V 433MHz ASK RF Receiver', 'XY-MK-5V', '433MHz RX', ['VCC', 'DATA1', 'DATA2', 'GND'], '#15803D', '#FDE047'],
    ['rf-enc28j60', 'ENC28J60 SPI Ethernet LAN Module', 'ENC28J60', 'SPI LAN', ['VCC', 'GND', 'CS', 'SI', 'SO', 'SCK', 'INT'], '#1D4ED8', '#93C5FD'],
    ['rf-sim7600', 'SIM7600G 4G LTE + GNSS Cellular', 'SIM7600', '4G LTE', ['VIN', 'GND', 'TX', 'RX', 'PWR'], '#18181B', '#22C55E'],
    ['rf-a7670', 'A7670C 4G Cat-1 IoT Modem', 'A7670', '4G IoT', ['VIN', 'GND', 'TX', 'RX', 'PEN'], '#1E293B', '#38BDF8'],
    ['rf-pn532', 'PN532 13.56MHz NFC / RFID Module', 'PN532', 'NFC I2C/SPI', ['VCC', 'GND', 'SDA', 'SCL', 'IRQ'], '#991B1B', '#FDE047'],
    ['rf-rdm6300', 'RDM6300 125kHz EM4100 RFID Reader', 'RDM6300', '125kHz UART', ['5V', 'GND', 'TX', 'RX'], '#15803D', '#86EFAC'],
    ['rf-neo-m8n', 'u-blox NEO-M8N High-Precision GPS', 'NEO-M8N', 'GPS/GLONASS', ['VCC', 'GND', 'TX', 'RX', 'PPS'], '#1E3A8A', '#5EEAD4'],
    ['rf-rs485-mod', 'TTL-to-RS485 Auto-Flow Module', 'TTL-485', 'RS485 Mod', ['VCC', 'GND', 'TX', 'RX', 'A+', 'B-'], '#1E40AF', '#F59E0B'],
    ['rf-zigbee-cc2530', 'CC2530 2.4GHz Zigbee Mesh Module', 'CC2530', 'Zigbee 2.4G', ['VCC', 'GND', 'TX', 'RX', 'RST'], '#18181B', '#A78BFA'],
    ['rf-uwb-dw1000', 'DW1000 Ultra-Wideband 10cm Ranging', 'DW1000', 'UWB 10cm', ['VCC', 'GND', 'SCK', 'MISO', 'MOSI', 'CS'], '#581C87', '#D8B4FE'],
    ['rf-irda-tx', '38kHz Infrared Transmitter Module', 'KY-005', '38kHz IR TX', ['SIG', 'VCC', 'GND'], '#18181B', '#EF4444'],
    ['rf-sd-full', 'Full-Size SD Card SPI Reader Module', 'SD-SPI', 'SPI Storage', ['VCC', 'GND', 'CS', 'MOSI', 'SCK', 'MISO'], '#1E3A8A', '#38BDF8'],
    ['rf-i2c-eeprom-mod', 'AT24C256 I2C EEPROM Storage Module', '24C256 MOD', '32KB I2C', ['VCC', 'GND', 'SCL', 'SDA'], '#1E3A8A', '#A78BFA'],
    ['rf-mp3-yq', 'JQ6500 Voice Prompt MP3 Player', 'JQ6500', 'UART MP3', ['VCC', 'GND', 'TX', 'RX', 'SPK+', 'SPK-'], '#1E3A8A', '#F472B6'],
  ].map(([slug, name, pn, sub, pins, bg, accent]) =>
    makeModulePart(slug as string, name as string, pn as string, sub as string, `${name} wireless & communication module.`, 'comms', pins as string[], bg as string, accent as string, ['comms', 'rf', 'wireless', 'module', slug as string], 'module', 'can')
  ),
];

// ============================================================================
// 10. PRECISION SMD 0805 / 1206 & SPECIALTY SILICON PACKS (65 PARTS -> REACHING ~1000)
// ============================================================================
const SMD_AND_LAB_EXTRAS: ComponentDefinition[] = [
  // Standard SMD 0805 Resistors (24 values)
  ...[10, 22, 47, 100, 220, 330, 470, 680, 1000, 1500, 2200, 3300, 4700, 6800, 10000, 15000, 22000, 33000, 47000, 68000, 100000, 220000, 470000, 1000000].map(
    (ohms) => {
      const label = formatOhms(ohms);
      return makeAxialPart(
        `smd-r0805-${ohms}`,
        `SMD 0805 Resistor ${label} (1%)`,
        `0805-${label}`,
        label,
        `Surface-mount 0805 thick-film chip resistor (${label}, 1/8W, 1%).`,
        'passive',
        ['smd', '0805', 'resistor', 'chip', 'passive', label.toLowerCase()],
        '#18181B',
        '#CBD5E1',
        ['1', '2'],
        'rect',
        { propKey: 'ohms', label: 'Resistance', inputType: 'number', unit: 'Ω', min: 1, max: 10000000, step: 10 },
        { ohms }
      );
    }
  ),
  // Standard SMD 0805 MLCC Capacitors (16 values)
  ...[
    { val: 10, unit: 'pF' as const }, { val: 22, unit: 'pF' as const }, { val: 47, unit: 'pF' as const },
    { val: 100, unit: 'pF' as const }, { val: 1, unit: 'nF' as const }, { val: 10, unit: 'nF' as const },
    { val: 22, unit: 'nF' as const }, { val: 47, unit: 'nF' as const }, { val: 100, unit: 'nF' as const },
    { val: 220, unit: 'nF' as const }, { val: 470, unit: 'nF' as const }, { val: 1, unit: 'µF' as const },
    { val: 2.2, unit: 'µF' as const }, { val: 4.7, unit: 'µF' as const }, { val: 10, unit: 'µF' as const },
    { val: 22, unit: 'µF' as const },
  ].map((c) =>
    makeAxialPart(
      `smd-c0805-${String(c.val).replace('.', 'p')}${c.unit === 'µF' ? 'u' : c.unit.toLowerCase()}`,
      `SMD 0805 MLCC Cap ${c.val}${c.unit}`,
      `C0805-${c.val}${c.unit}`,
      `${c.val}${c.unit}`,
      `Surface-mount 0805 X7R/C0G ceramic decoupling capacitor (${c.val}${c.unit}).`,
      'passive',
      ['smd', '0805', 'capacitor', 'mlcc', 'passive'],
      '#92400E',
      '#CBD5E1',
      ['1', '2'],
      'rect',
      { propKey: 'capacitance', label: 'Capacitance', inputType: 'number', unit: c.unit, units: ['pF', 'nF', 'µF'], unitPropKey: 'unit', min: 1, max: 1000, step: 1 },
      { capacitance: c.val, unit: c.unit }
    )
  ),
  // Specialty Bench Instruments, Audio Transformers & Lab Blocks (19 parts)
  ...[
    ['lab-voltmeter', 'DC Panel Voltmeter (0–100V)', 'VOLT-MTR', '0-100V DC', ['+', '-'], 'displays', '#18181B', '#EF4444'],
    ['lab-ammeter', 'DC Panel Ammeter (0–10A)', 'AMP-MTR', '0-10A DC', ['IN+', 'OUT-', 'GND'], 'displays', '#18181B', '#38BDF8'],
    ['lab-logic-probe', 'Digital Logic Probe (HI/LO/CLK)', 'LOGIC-PRB', 'TTL/CMOS', ['PROBE', 'GND'], 'displays', '#1E293B', '#22C55E'],
    ['lab-pwm-gen', 'XY-LPWM Signal Generator Module', 'XY-LPWM', '1Hz-150kHz', ['VIN+', 'VIN-', 'PWM', 'GND'], 'inputs', '#18181B', '#F59E0B'],
    ['lab-func-gen', 'Bench Function Generator (Sine/Sq)', 'FUNC-GEN', '1Hz-1MHz', ['OUT', 'GND'], 'inputs', '#1E293B', '#14B8A6'],
    ['lab-ac-220v', '230V / 12V Step-Down Transformer', 'XFMR-12V', '12V AC 2A', ['P1', 'P2', 'S1', 'S2'], 'power', '#334155', '#F59E0B'],
    ['lab-xfmr-ct', '12-0-12V Center-Tap Transformer', 'XFMR-CT', '12-0-12V', ['P1', 'P2', '12A', 'CT', '12B'], 'power', '#334155', '#F59E0B'],
    ['lab-xfmr-audio', '600Ω:600Ω Audio Isolation Transformer', 'EI14-600', '600Ω ISO', ['P1', 'P2', 'S1', 'S2'], 'passive', '#92400E', '#FDE047'],
    ['lab-mic-cond', '2-Pin Electret Condenser Microphone', 'MIC-9767', 'Electret', ['+', '-'], 'sensors', '#475569', '#CBD5E1'],
    ['lab-spkr-4ohm', '4Ω 3W Full-Range Mini Speaker', 'SPK-4R3W', '4Ω 3W', ['+', '-'], 'outputs', '#18181B', '#F59E0B'],
    ['lab-lamp-12v', '12V Incandescent Pilot Lamp', 'LAMP-12V', '12V Bulb', ['1', '2'], 'outputs', '#CA8A04', '#FEF08A'],
    ['lab-neon-ind', 'NE-2 Neon Indicator Lamp', 'NE-2', '90V Neon', ['1', '2'], 'outputs', '#EA580C', '#FED7AA'],
    ['lab-vactrol', 'VTL5C1 Optical Vactrol (LED+LDR)', 'VTL5C1', 'Opto-LDR', ['LED+', 'LED-', 'R1', 'R2'], 'ics', '#18181B', '#22C55E'],
    ['lab-photodiode', 'BPW34 Fast PIN Photodiode', 'BPW34', 'PIN Photo', ['A', 'K'], 'sensors', '#1E293B', '#38BDF8'],
    ['lab-phototrans', 'L14G2 NPN Phototransistor', 'BPW77', 'Opto-NPN', ['C', 'E'], 'sensors', '#1E293B', '#F59E0B'],
    ['lab-varactor', 'BB910 RF Tuning Varactor Diode', 'BB910', '2-45pF RF', ['A', 'K'], 'passive', '#18181B', '#A78BFA'],
    ['lab-spark-gap', '230V Gas Discharge Tube Arrester', 'GDT-230V', 'Surge 5kA', ['1', '2'], 'passive', '#CBD5E1', '#F59E0B'],
    ['lab-gnd-symbol', 'Reference Ground Terminal (0V)', 'GND-REF', '0V Common', ['GND', 'GND2'], 'power', '#18181B', '#94A3B8'],
    ['lab-vcc-adj', 'Bench Variable DC PSU (0–30V)', 'PSU-ADJ', '0-30V 3A', ['V+', 'GND'], 'power', '#1E293B', '#22C55E'],
  ].map(([slug, name, pn, sub, pins, cat, bg, accent]) =>
    makeModulePart(
      slug as string,
      name as string,
      pn as string,
      sub as string,
      `${name} laboratory bench & instrumentation component.`,
      cat as ComponentCategory,
      pins as string[],
      bg as string,
      accent as string,
      ['lab', 'bench', 'instrument', slug as string, (pn as string).toLowerCase()],
      cat === 'displays' ? 'display' : 'module',
      'rect'
    )
  ),
];

export const MEGA_CATALOG_COMPONENTS: ComponentDefinition[] = [
  ...BREADBOARD_FAMILY,
  ...RESISTOR_CATALOG,
  ...CAPACITOR_CATALOG,
  ...INDUCTOR_AND_CRYSTAL_CATALOG,
  ...LOGIC_IC_CATALOG,
  ...SPECIAL_IC_CATALOG,
  ...SEMICONDUCTOR_AND_POWER_CATALOG,
  ...EXTRA_MCUS_AND_CONNECTORS,
  ...EXTRA_SENSORS,
  ...EXTRA_LEDS_AND_DISPLAYS,
  ...EXTRA_ACTUATORS_SWITCHES_COMMS,
  ...SMD_AND_LAB_EXTRAS,
];
