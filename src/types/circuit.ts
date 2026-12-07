export type ComponentCategory =
  | 'boards'
  | 'ics'
  | 'power'
  | 'outputs'
  | 'displays'
  | 'inputs'
  | 'sensors'
  | 'comms'
  | 'passive';

export type PinRole = 'digital' | 'analog' | 'pwm' | 'power' | 'gnd' | 'i2c' | 'signal' | 'passive';

export interface PinDefinition {
  id: string;
  label: string;
  x: number; // local coordinate relative to component top-left
  y: number;
  role: PinRole;
}

export interface DipIcSpec {
  marking: string;
  sublabel: string;
  pinCount: number;
  packageType: string; // e.g. DIP-8, DIP-14, DIP-16
  accentColor?: string;
}

export type PackageVisualStyle =
  | 'board'
  | 'module'
  | 'to220'
  | 'to92'
  | 'axial'
  | 'radial'
  | 'actuator'
  | 'bridge'
  | 'display'
  | 'connector';

export interface PackageVisualSpec {
  style: PackageVisualStyle;
  pcbColor?: string;
  accentColor?: string;
  badgeText?: string;
  sublabel?: string;
  bodyShape?: 'rect' | 'round' | 'can' | 'disc' | 'glass' | 'coil' | 'box';
}

export interface ComponentValueSpec {
  propKey: string; // primary property key edited in custom value input (e.g. 'ohms', 'customValue', 'voltage')
  label: string; // e.g. 'Resistance', 'Capacitance', 'Voltage', 'Frequency', 'Value'
  inputType: 'number' | 'text';
  unit?: string; // primary unit e.g. 'Ω', 'µF', 'V', 'MHz'
  units?: string[]; // selectable units e.g. ['pF', 'nF', 'µF', 'mF']
  unitPropKey?: string;
  min?: number;
  max?: number;
  step?: number;
  presets?: (string | number)[];
  placeholder?: string;
}

export interface ComponentDefinition {
  type: string;
  name: string;
  shortName: string;
  partNumber?: string;
  packageCode?: string;
  category: ComponentCategory;
  description: string;
  tags: string[];
  width: number;
  height: number;
  pins: PinDefinition[];
  isMicrocontroller?: boolean;
  dipIcSpec?: DipIcSpec;
  packageSpec?: PackageVisualSpec;
  valueSpec?: ComponentValueSpec;
  mcuSpec?: {
    architecture: 'AVR' | 'Xtensa' | 'RISC-V' | 'ARM-M0+' | 'ARM-M0' | 'ARM-M33';
    chip: string;
    flashBytes: number;
    sramBytes: number;
    clockMHz: number;
    voltage: number;
    digitalPins: number[];
    analogPins: string[];
  };
  defaultProps?: Record<string, string | number | boolean>;
}

export interface PlacedComponent {
  id: string;
  type: string;
  x: number;
  y: number;
  rotation: number; // 0, 90, 180, 270
  props: Record<string, string | number | boolean>;
}

export interface WireConnection {
  id: string;
  fromComponentId: string;
  fromPinId: string;
  toComponentId: string;
  toPinId: string;
  color: string;
}

export interface WorkspaceConfig {
  schemaVersion: string;
  projectName: string;
  savedAt: string;
  components: PlacedComponent[];
  wires: WireConnection[];
  code: string;
}

export type NewProjectBaseId = 'blank' | 'arduino-uno' | 'esp32' | 'ne555';

export interface SavedProject {
  id: string;
  name: string;
  targetBoard: string;
  createdAt: string;
  updatedAt: string;
  config: WorkspaceConfig;
}

export interface SerialEntry {
  id: string;
  timestampMs: number;
  text: string;
  direction: 'rx' | 'tx' | 'system';
}

export interface ComponentRuntimeState {
  brightness?: number;
  rgb?: [number, number, number];
  angle?: number;
  frequency?: number;
  dutyCycle?: number; // percentage 0..100 (e.g. NE555 astable readout)
  motorSpinning?: boolean;
  relayClosed?: boolean;
  displayText?: string;
  displayLine2?: string;
  segments?: number[]; // 0..1 per segment or bar graph LED or 7-seg A..G
  neopixels?: string[]; // hex colors for addressable LED strip
  powerOn?: boolean;
  builtinLed?: boolean;
  txBlink?: boolean;
  pinStates?: Record<string, number>;
}

export interface SimulationSnapshot {
  running: boolean;
  paused: boolean;
  elapsedMs: number;
  components: Record<string, ComponentRuntimeState>;
  activeNets: Record<string, number>; // wireId -> 0..1 signal level
}

export type ErcSeverity = 'critical' | 'warning';

export type ErcRuleId =
  | 'led-current-limit'
  | 'gpio-overcurrent'
  | 'resistor-power-rating'
  | 'floating-digital-input'
  | 'missing-decoupling-cap'
  | 'non-logic-mosfet-gate';

export interface ErcIssue {
  id: string;
  ruleId: ErcRuleId;
  severity: ErcSeverity;
  title: string;
  componentId: string;
  componentLabel: string;
  metric?: string;
  explanation: string;
}

export interface ErcReport {
  issues: ErcIssue[];
  criticalCount: number;
  warningCount: number;
  byComponentId: Record<string, ErcIssue[]>;
}

export interface CompileDiagnostic {
  line: number;
  severity: 'error' | 'warning' | 'info';
  message: string;
}

export interface CompileResult {
  success: boolean;
  targetBoard: string;
  targetChip: string;
  architecture: string;
  flashUsedBytes: number;
  flashMaxBytes: number;
  sramUsedBytes: number;
  sramMaxBytes: number;
  diagnostics: CompileDiagnostic[];
  hexContent: string;
  hexFileName: string;
  compiledAt: string;
  instructionCount: number;
}
