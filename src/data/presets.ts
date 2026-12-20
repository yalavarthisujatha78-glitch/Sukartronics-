import { WorkspaceConfig } from '../types/circuit';

export interface CircuitPreset {
  id: string;
  name: string;
  shortTitle?: string;
  categoryLabel?: string;
  featuredStarter?: boolean;
  summary: string;
  config: Omit<WorkspaceConfig, 'schemaVersion' | 'savedAt'>;
}

export const CIRCUIT_PRESETS: CircuitPreset[] = [
  {
    id: 'led-ohms-law',
    name: "LED + Current-Limiting Resistor (Ohm's Law Demo)",
    shortTitle: "LED + Resistor (Ohm's Law)",
    categoryLabel: 'Basics · 5V DC',
    featuredStarter: true,
    summary:
      '5V bench supply driving a 5mm red LED through a 220Ω resistor (~13.6 mA). Edit the resistor value in the inspector to watch ERC react in real time.',
    config: {
      projectName: 'LED Current-Limiting Demo',
      components: [
        { id: 'psu-1', type: 'power-rail-5v', x: 80, y: 150, rotation: 0, props: {} },
        { id: 'res-1', type: 'resistor', x: 250, y: 168, rotation: 0, props: { ohms: 220, customLabel: 'R1' } },
        { id: 'led-1', type: 'led', x: 400, y: 146, rotation: 0, props: { color: '#EF4444', customLabel: 'D1' } },
      ],
      wires: [
        { id: 'w-1', fromComponentId: 'psu-1', fromPinId: 'VCC', toComponentId: 'res-1', toPinId: '1', color: '#EF4444' },
        { id: 'w-2', fromComponentId: 'res-1', fromPinId: '2', toComponentId: 'led-1', toPinId: 'A', color: '#F59E0B' },
        { id: 'w-3', fromComponentId: 'led-1', fromPinId: 'C', toComponentId: 'psu-1', toPinId: 'GND', color: '#18181B' },
      ],
      code: `// Ohm's Law LED Current-Limiting Demo
// Supply: 5.0V | Red LED Vf: ~2.0V | Resistor R1: 220 Ohm
// Expected current: I = (5.0 - 2.0) / 220 = 13.6 mA (Safe, < 20 mA)
// Tip: Select R1 on the canvas and change it to 47 Ohm to see live ERC warnings!

void setup() {
  Serial.begin(115200);
  Serial.println("Ohm's Law Demo Active: 5V -> 220 Ohm -> Red LED");
  Serial.println("Calculated current: ~13.6 mA | Resistor power: ~0.041 W");
}

void loop() {
  delay(1000);
}
`,
    },
  },
  {
    id: 'ne555-astable-blinker',
    name: 'NE555 Astable LED Blinker (Live Freq & Duty)',
    shortTitle: 'NE555 Astable Blinker',
    categoryLabel: 'Analog IC · 1.39 Hz',
    featuredStarter: true,
    summary:
      'Classic DIP-8 NE555 astable oscillator with R1 (10kΩ), R2 (47kΩ), C1 (10µF), 100nF decoupling, and 220Ω LED limiter. Edit R1, R2, or C1 to tune live Hz & duty cycle.',
    config: {
      projectName: 'NE555 Astable LED Blinker',
      components: [
        { id: 'psu-1', type: 'power-rail-5v', x: 50, y: 170, rotation: 0, props: {} },
        { id: 'cap-dec', type: 'capacitor-ceramic', x: 170, y: 60, rotation: 0, props: { valueLabel: '104', customLabel: 'C_dec' } },
        { id: 'r1', type: 'resistor', x: 250, y: 60, rotation: 0, props: { ohms: 10000, customLabel: 'R1' } },
        { id: 'r2', type: 'resistor', x: 370, y: 60, rotation: 0, props: { ohms: 47000, customLabel: 'R2' } },
        { id: 'ic-555', type: 'ic-ne555', x: 260, y: 165, rotation: 0, props: { customLabel: 'U1' } },
        { id: 'c1', type: 'capacitor-electrolytic', x: 420, y: 170, rotation: 0, props: { uf: 10, customLabel: 'C1' } },
        { id: 'r-led', type: 'resistor', x: 250, y: 295, rotation: 0, props: { ohms: 220, customLabel: 'R_LED' } },
        { id: 'led-1', type: 'led', x: 400, y: 274, rotation: 0, props: { color: '#F59E0B', customLabel: 'D1' } },
      ],
      wires: [
        // Power & 100nF decoupling across VCC - GND
        { id: 'w-1', fromComponentId: 'psu-1', fromPinId: 'VCC', toComponentId: 'ic-555', toPinId: 'VCC', color: '#EF4444' },
        { id: 'w-2', fromComponentId: 'psu-1', fromPinId: 'GND', toComponentId: 'ic-555', toPinId: 'GND', color: '#18181B' },
        { id: 'w-3', fromComponentId: 'psu-1', fromPinId: 'VCC', toComponentId: 'ic-555', toPinId: 'RST', color: '#EF4444' },
        { id: 'w-4', fromComponentId: 'psu-1', fromPinId: 'VCC', toComponentId: 'cap-dec', toPinId: '1', color: '#EF4444' },
        { id: 'w-5', fromComponentId: 'cap-dec', fromPinId: '2', toComponentId: 'psu-1', toPinId: 'GND', color: '#18181B' },
        // Astable RC timing network: VCC -> R1 -> DIS -> R2 -> THR/TRIG -> C1 -> GND
        { id: 'w-6', fromComponentId: 'psu-1', fromPinId: 'VCC', toComponentId: 'r1', toPinId: '1', color: '#EF4444' },
        { id: 'w-7', fromComponentId: 'r1', fromPinId: '2', toComponentId: 'ic-555', toPinId: 'DIS', color: '#F59E0B' },
        { id: 'w-8', fromComponentId: 'ic-555', fromPinId: 'DIS', toComponentId: 'r2', toPinId: '1', color: '#F59E0B' },
        { id: 'w-9', fromComponentId: 'r2', fromPinId: '2', toComponentId: 'ic-555', toPinId: 'THR', color: '#14B8A6' },
        { id: 'w-10', fromComponentId: 'ic-555', fromPinId: 'THR', toComponentId: 'ic-555', toPinId: 'TRIG', color: '#14B8A6' },
        { id: 'w-11', fromComponentId: 'ic-555', fromPinId: 'THR', toComponentId: 'c1', toPinId: 'POS', color: '#14B8A6' },
        { id: 'w-12', fromComponentId: 'c1', fromPinId: 'NEG', toComponentId: 'psu-1', toPinId: 'GND', color: '#18181B' },
        // Output stage: OUT -> 220 Ohm -> LED -> GND
        { id: 'w-13', fromComponentId: 'ic-555', fromPinId: 'OUT', toComponentId: 'r-led', toPinId: '1', color: '#3B82F6' },
        { id: 'w-14', fromComponentId: 'r-led', fromPinId: '2', toComponentId: 'led-1', toPinId: 'A', color: '#3B82F6' },
        { id: 'w-15', fromComponentId: 'led-1', fromPinId: 'C', toComponentId: 'psu-1', toPinId: 'GND', color: '#18181B' },
      ],
      code: `// NE555 Astable Oscillator (No MCU required!)
// Formula: f = 1.44 / ((R1 + 2*R2) * C1)
// With R1 = 10k, R2 = 47k, C1 = 10uF -> f = 1.39 Hz, Duty = 54.8%
// Select R1, R2, or C1 on the canvas to adjust frequency live!

void setup() {
  Serial.begin(115200);
  Serial.println("NE555 Astable Blinker Running (~1.39 Hz, 54.8% duty)");
}

void loop() {
  delay(1000);
}
`,
    },
  },
  {
    id: 'uno-74hc595-chaser',
    name: 'Arduino Uno + 74HC595 8-Bit Shift Register LED Chaser',
    shortTitle: 'Uno + 74HC595 LED Chaser',
    categoryLabel: 'MCU + Logic · 3-Pin SPI',
    featuredStarter: true,
    summary:
      'Drive 8 LED segments from just 3 Arduino Uno pins (DS, SHCP, STCP) via a SN74HC595N shift register with 100nF decoupling and a preloaded shiftOut() C++ sketch.',
    config: {
      projectName: 'Uno 74HC595 LED Chaser',
      components: [
        { id: 'uno-1', type: 'arduino-uno', x: 50, y: 185, rotation: 0, props: {} },
        { id: 'ic-595', type: 'ic-74hc595', x: 350, y: 200, rotation: 0, props: { customLabel: 'U1' } },
        { id: 'cap-595', type: 'capacitor-ceramic', x: 325, y: 80, rotation: 0, props: { valueLabel: '104', customLabel: 'C1' } },
        { id: 'bar-1', type: 'led-bar-graph', x: 495, y: 70, rotation: 0, props: { customLabel: 'LED8' } },
      ],
      wires: [
        // 5V & GND + 100nF Decoupling for 74HC595
        { id: 'w-1', fromComponentId: 'uno-1', fromPinId: '5V', toComponentId: 'ic-595', toPinId: 'VCC', color: '#EF4444' },
        { id: 'w-2', fromComponentId: 'uno-1', fromPinId: 'GND1', toComponentId: 'ic-595', toPinId: 'GND', color: '#18181B' },
        { id: 'w-3', fromComponentId: 'uno-1', fromPinId: '5V', toComponentId: 'cap-595', toPinId: '1', color: '#EF4444' },
        { id: 'w-4', fromComponentId: 'cap-595', fromPinId: '2', toComponentId: 'uno-1', toPinId: 'GND1', color: '#18181B' },
        // Tie MR HIGH (5V) and OE LOW (GND)
        { id: 'w-5', fromComponentId: 'uno-1', fromPinId: '5V', toComponentId: 'ic-595', toPinId: 'MR', color: '#EF4444' },
        { id: 'w-6', fromComponentId: 'uno-1', fromPinId: 'GND1', toComponentId: 'ic-595', toPinId: 'OE', color: '#18181B' },
        // 3-wire serial control: D11 -> DS, D12 -> STCP (Latch), D13 -> SHCP (Clock)
        { id: 'w-7', fromComponentId: 'uno-1', fromPinId: '11', toComponentId: 'ic-595', toPinId: 'DS', color: '#3B82F6' },
        { id: 'w-8', fromComponentId: 'uno-1', fromPinId: '12', toComponentId: 'ic-595', toPinId: 'STCP', color: '#14B8A6' },
        { id: 'w-9', fromComponentId: 'uno-1', fromPinId: '13', toComponentId: 'ic-595', toPinId: 'SHCP', color: '#F59E0B' },
        // Parallel outputs Q0..Q7 -> LED Bar Graph A1..A8 + GND return
        { id: 'w-10', fromComponentId: 'ic-595', fromPinId: 'Q0', toComponentId: 'bar-1', toPinId: 'A1', color: '#22C55E' },
        { id: 'w-11', fromComponentId: 'ic-595', fromPinId: 'Q1', toComponentId: 'bar-1', toPinId: 'A2', color: '#22C55E' },
        { id: 'w-12', fromComponentId: 'ic-595', fromPinId: 'Q2', toComponentId: 'bar-1', toPinId: 'A3', color: '#22C55E' },
        { id: 'w-13', fromComponentId: 'ic-595', fromPinId: 'Q3', toComponentId: 'bar-1', toPinId: 'A4', color: '#F59E0B' },
        { id: 'w-14', fromComponentId: 'ic-595', fromPinId: 'Q4', toComponentId: 'bar-1', toPinId: 'A5', color: '#F59E0B' },
        { id: 'w-15', fromComponentId: 'ic-595', fromPinId: 'Q5', toComponentId: 'bar-1', toPinId: 'A6', color: '#F97316' },
        { id: 'w-16', fromComponentId: 'ic-595', fromPinId: 'Q6', toComponentId: 'bar-1', toPinId: 'A7', color: '#EF4444' },
        { id: 'w-17', fromComponentId: 'ic-595', fromPinId: 'Q7', toComponentId: 'bar-1', toPinId: 'A8', color: '#EF4444' },
        { id: 'w-18', fromComponentId: 'bar-1', fromPinId: 'GND', toComponentId: 'uno-1', toPinId: 'GND1', color: '#18181B' },
      ],
      code: `// Arduino Uno + SN74HC595N 8-Bit Shift Register LED Chaser
const int DATA_PIN  = 11; // Pin 14 (DS / SER)
const int LATCH_PIN = 12; // Pin 12 (STCP / RCLK)
const int CLOCK_PIN = 13; // Pin 11 (SHCP / SRCLK)

int pos = 0;
int stepDir = 1;

void setup() {
  Serial.begin(115200);
  pinMode(DATA_PIN, OUTPUT);
  pinMode(LATCH_PIN, OUTPUT);
  pinMode(CLOCK_PIN, OUTPUT);
  Serial.println("74HC595 8-Bit LED Chaser Ready");
}

void loop() {
  int pattern = 1 << pos;

  digitalWrite(LATCH_PIN, LOW);
  shiftOut(DATA_PIN, CLOCK_PIN, MSBFIRST, pattern);
  digitalWrite(LATCH_PIN, HIGH);

  Serial.print("74HC595 Q");
  Serial.print(pos);
  Serial.print(" HIGH (byte=");
  Serial.print(pattern);
  Serial.println(")");

  pos = pos + stepDir;
  if (pos >= 7) {
    stepDir = -1;
  }
  if (pos <= 0) {
    stepDir = 1;
  }

  delay(180);
}
`,
    },
  },
  {
    id: 'mosfet-low-side-switch',
    name: 'Logic-Level MOSFET Low-Side Switch with Pull-Down',
    shortTitle: 'Logic-Level MOSFET Switch',
    categoryLabel: 'Power · IRLB8721',
    featuredStarter: true,
    summary:
      'Arduino Uno driving a high-current DC motor through an IRLB8721 logic-level N-MOSFET with a 10kΩ gate pull-down resistor and 220Ω gate resistor—ERC bench-verified.',
    config: {
      projectName: 'Logic-Level MOSFET Switch',
      components: [
        { id: 'uno-1', type: 'arduino-uno', x: 50, y: 185, rotation: 0, props: {} },
        { id: 'r-gate', type: 'resistor', x: 320, y: 205, rotation: 0, props: { ohms: 220, customLabel: 'R_G' } },
        { id: 'r-pd', type: 'resistor', x: 320, y: 270, rotation: 0, props: { ohms: 10000, customLabel: 'R_PD' } },
        { id: 'q1', type: 'semi-irlb8721', x: 445, y: 190, rotation: 0, props: { customLabel: 'Q1' } },
        { id: 'mot-1', type: 'dc-motor', x: 436, y: 56, rotation: 0, props: { customLabel: 'M1' } },
        { id: 'r-ind', type: 'resistor', x: 280, y: 80, rotation: 0, props: { ohms: 220, customLabel: 'R_LED' } },
        { id: 'led-1', type: 'led', x: 185, y: 58, rotation: 0, props: { color: '#14B8A6', customLabel: 'STATUS' } },
      ],
      wires: [
        // MCU D9 -> 220 Ohm gate resistor -> MOSFET Gate + 10k pull-down to GND
        { id: 'w-1', fromComponentId: 'uno-1', fromPinId: '9', toComponentId: 'r-gate', toPinId: '1', color: '#F59E0B' },
        { id: 'w-2', fromComponentId: 'r-gate', fromPinId: '2', toComponentId: 'q1', toPinId: 'G', color: '#F59E0B' },
        { id: 'w-3', fromComponentId: 'q1', fromPinId: 'G', toComponentId: 'r-pd', toPinId: '1', color: '#3B82F6' },
        { id: 'w-4', fromComponentId: 'r-pd', fromPinId: '2', toComponentId: 'uno-1', toPinId: 'GND1', color: '#18181B' },
        // MOSFET Source -> GND
        { id: 'w-5', fromComponentId: 'q1', fromPinId: 'S', toComponentId: 'uno-1', toPinId: 'GND1', color: '#18181B' },
        // High-side motor load: +5V -> Motor (+) -> Motor (-) -> MOSFET Drain
        { id: 'w-6', fromComponentId: 'uno-1', fromPinId: '5V', toComponentId: 'mot-1', toPinId: 'POS', color: '#EF4444' },
        { id: 'w-7', fromComponentId: 'mot-1', fromPinId: 'NEG', toComponentId: 'q1', toPinId: 'D', color: '#14B8A6' },
        // Status LED indicator on D13 with 220 Ohm limiter
        { id: 'w-8', fromComponentId: 'uno-1', fromPinId: '13', toComponentId: 'r-ind', toPinId: '1', color: '#14B8A6' },
        { id: 'w-9', fromComponentId: 'r-ind', fromPinId: '2', toComponentId: 'led-1', toPinId: 'A', color: '#14B8A6' },
        { id: 'w-10', fromComponentId: 'led-1', fromPinId: 'C', toComponentId: 'uno-1', toPinId: 'GND1', color: '#18181B' },
      ],
      code: `// Logic-Level N-MOSFET (IRLB8721) Low-Side Motor Switch
// R_PD (10k) holds Gate LOW during MCU boot so the motor cannot glitch ON.
const int GATE_PIN = 9;
const int STATUS_LED = 13;

void setup() {
  Serial.begin(115200);
  pinMode(GATE_PIN, OUTPUT);
  pinMode(STATUS_LED, OUTPUT);
  Serial.println("Logic-Level MOSFET Driver Ready (IRLB8721)");
}

void loop() {
  digitalWrite(GATE_PIN, HIGH);
  digitalWrite(STATUS_LED, HIGH);
  Serial.println("MOSFET ON  -> Low-side motor energized");
  delay(1500);

  digitalWrite(GATE_PIN, LOW);
  digitalWrite(STATUS_LED, LOW);
  Serial.println("MOSFET OFF -> Pull-down holds gate at 0V");
  delay(1200);
}
`,
    },
  },
  {
    id: 'arduino-blink',
    name: 'Arduino Uno — Traffic Signal & Telemetry',
    shortTitle: 'Uno Traffic Signal',
    categoryLabel: 'MCU · 3 LEDs',
    summary: 'Arduino Uno Rev3 driving Red, Amber, and Green LEDs through 220Ω resistors with Serial output.',
    config: {
      projectName: 'Arduino Uno Traffic Signal',
      components: [
        { id: 'uno-1', type: 'arduino-uno', x: 110, y: 210, rotation: 0, props: {} },
        { id: 'led-r', type: 'led', x: 150, y: 44, rotation: 0, props: { color: '#EF4444' } },
        { id: 'led-y', type: 'led', x: 230, y: 44, rotation: 0, props: { color: '#F59E0B' } },
        { id: 'led-g', type: 'led', x: 310, y: 44, rotation: 0, props: { color: '#22C55E' } },
        { id: 'res-1', type: 'resistor', x: 146, y: 142, rotation: 0, props: { ohms: 220 } },
        { id: 'res-2', type: 'resistor', x: 244, y: 142, rotation: 0, props: { ohms: 220 } },
        { id: 'res-3', type: 'resistor', x: 342, y: 142, rotation: 0, props: { ohms: 220 } },
      ],
      wires: [
        { id: 'w-1', fromComponentId: 'uno-1', fromPinId: '13', toComponentId: 'res-1', toPinId: '1', color: '#EF4444' },
        { id: 'w-2', fromComponentId: 'res-1', fromPinId: '2', toComponentId: 'led-r', toPinId: 'A', color: '#EF4444' },
        { id: 'w-3', fromComponentId: 'led-r', fromPinId: 'C', toComponentId: 'uno-1', toPinId: 'GND1', color: '#18181B' },
        { id: 'w-4', fromComponentId: 'uno-1', fromPinId: '12', toComponentId: 'res-2', toPinId: '1', color: '#F59E0B' },
        { id: 'w-5', fromComponentId: 'res-2', fromPinId: '2', toComponentId: 'led-y', toPinId: 'A', color: '#F59E0B' },
        { id: 'w-6', fromComponentId: 'led-y', fromPinId: 'C', toComponentId: 'uno-1', toPinId: 'GND1', color: '#18181B' },
        { id: 'w-7', fromComponentId: 'uno-1', fromPinId: '11', toComponentId: 'res-3', toPinId: '1', color: '#14B8A6' },
        { id: 'w-8', fromComponentId: 'res-3', fromPinId: '2', toComponentId: 'led-g', toPinId: 'A', color: '#14B8A6' },
        { id: 'w-9', fromComponentId: 'led-g', fromPinId: 'C', toComponentId: 'uno-1', toPinId: 'GND1', color: '#18181B' },
      ],
      code: `// Arduino Uno — 3-Phase Traffic Signal Controller
const int RED_PIN = 13;
const int AMBER_PIN = 12;
const int GREEN_PIN = 11;

void setup() {
  Serial.begin(115200);
  pinMode(RED_PIN, OUTPUT);
  pinMode(AMBER_PIN, OUTPUT);
  pinMode(GREEN_PIN, OUTPUT);
  Serial.println("Traffic Controller Ready");
}

void loop() {
  digitalWrite(GREEN_PIN, HIGH);
  digitalWrite(AMBER_PIN, LOW);
  digitalWrite(RED_PIN, LOW);
  Serial.println("STATE: GREEN (GO)");
  delay(1200);

  digitalWrite(GREEN_PIN, LOW);
  digitalWrite(AMBER_PIN, HIGH);
  Serial.println("STATE: AMBER (CAUTION)");
  delay(600);

  digitalWrite(AMBER_PIN, LOW);
  digitalWrite(RED_PIN, HIGH);
  Serial.println("STATE: RED (STOP)");
  delay(1200);
}
`,
    },
  },
  {
    id: 'ic-ne555-logic-lab',
    name: 'IC Lab — NE555 Timer, 74HC08 AND Gate & DC Motor',
    shortTitle: 'NE555 + 74HC08 Logic Lab',
    categoryLabel: 'Discrete ICs',
    summary: 'Standalone hardware IC lab: NE555 oscillator clocks a 74HC08 AND gate gated by a pushbutton to drive an LED & DC motor.',
    config: {
      projectName: 'NE555 + 74HC08 Logic & Motor Lab',
      components: [
        { id: 'psu-1', type: 'power-rail-5v', x: 50, y: 240, rotation: 0, props: {} },
        { id: 'ic-555', type: 'ic-ne555', x: 190, y: 225, rotation: 0, props: {} },
        { id: 'ic-and', type: 'ic-74hc08', x: 320, y: 225, rotation: 0, props: {} },
        { id: 'btn-1', type: 'pushbutton', x: 204, y: 76, rotation: 0, props: { color: '#F59E0B', pressed: false } },
        { id: 'led-1', type: 'led', x: 356, y: 68, rotation: 0, props: { color: '#14B8A6' } },
        { id: 'mot-1', type: 'dc-motor', x: 460, y: 62, rotation: 0, props: {} },
      ],
      wires: [
        { id: 'w-1', fromComponentId: 'psu-1', fromPinId: 'VCC', toComponentId: 'ic-555', toPinId: 'VCC', color: '#EF4444' },
        { id: 'w-2', fromComponentId: 'psu-1', fromPinId: 'GND', toComponentId: 'ic-555', toPinId: 'GND', color: '#18181B' },
        { id: 'w-3', fromComponentId: 'psu-1', fromPinId: 'VCC', toComponentId: 'ic-and', toPinId: 'VCC', color: '#EF4444' },
        { id: 'w-4', fromComponentId: 'psu-1', fromPinId: 'GND', toComponentId: 'ic-and', toPinId: 'GND', color: '#18181B' },
        { id: 'w-5', fromComponentId: 'ic-555', fromPinId: 'OUT', toComponentId: 'ic-and', toPinId: '1A', color: '#F59E0B' },
        { id: 'w-6', fromComponentId: 'psu-1', fromPinId: 'VCC', toComponentId: 'btn-1', toPinId: '1A', color: '#EF4444' },
        { id: 'w-7', fromComponentId: 'btn-1', fromPinId: '2A', toComponentId: 'ic-and', toPinId: '1B', color: '#3B82F6' },
        { id: 'w-8', fromComponentId: 'ic-and', fromPinId: '1Y', toComponentId: 'led-1', toPinId: 'A', color: '#14B8A6' },
        { id: 'w-9', fromComponentId: 'led-1', fromPinId: 'C', toComponentId: 'psu-1', toPinId: 'GND', color: '#18181B' },
        { id: 'w-10', fromComponentId: 'ic-555', fromPinId: 'OUT', toComponentId: 'mot-1', toPinId: 'POS', color: '#F59E0B' },
        { id: 'w-11', fromComponentId: 'mot-1', fromPinId: 'NEG', toComponentId: 'psu-1', toPinId: 'GND', color: '#18181B' },
      ],
      code: `// Standalone IC Logic Bench (NE555 + 74HC08 + DC Motor)
// Run Simulation: NE555 pulses OUT automatically (~1Hz)
// Hold the amber pushbutton to gate the 74HC08 AND output to the LED!

void setup() {
  Serial.begin(115200);
  Serial.println("NE555 + 74HC08 Hardware IC Lab Online");
  Serial.println("Hold the tactile pushbutton to enable AND gate 1Y -> LED");
}

void loop() {
  delay(500);
}
`,
    },
  },
  {
    id: 'button-buzzer-alarm',
    name: 'Interactive Pushbutton, Buzzer & LCD',
    shortTitle: 'Button Alarm & LCD',
    categoryLabel: 'Inputs + Display',
    summary: 'Press the tactile button during simulation to trigger the alarm buzzer, LED, and LCD message.',
    config: {
      projectName: 'Pushbutton Alarm & LCD',
      components: [
        { id: 'uno-1', type: 'arduino-uno', x: 90, y: 210, rotation: 0, props: {} },
        { id: 'btn-1', type: 'pushbutton', x: 430, y: 240, rotation: 0, props: { color: '#EF4444', pressed: false } },
        { id: 'buz-1', type: 'buzzer', x: 425, y: 80, rotation: 0, props: {} },
        { id: 'res-led', type: 'resistor', x: 250, y: 122, rotation: 0, props: { ohms: 220 } },
        { id: 'led-1', type: 'led', x: 340, y: 92, rotation: 0, props: { color: '#EF4444' } },
        { id: 'lcd-1', type: 'lcd-16x2', x: 96, y: 46, rotation: 0, props: {} },
      ],
      wires: [
        { id: 'w-1', fromComponentId: 'uno-1', fromPinId: '2', toComponentId: 'btn-1', toPinId: '1A', color: '#3B82F6' },
        { id: 'w-2', fromComponentId: 'btn-1', fromPinId: '2A', toComponentId: 'uno-1', toPinId: 'GND2', color: '#18181B' },
        { id: 'w-3', fromComponentId: 'uno-1', fromPinId: '8', toComponentId: 'buz-1', toPinId: 'POS', color: '#F97316' },
        { id: 'w-4', fromComponentId: 'buz-1', fromPinId: 'NEG', toComponentId: 'uno-1', toPinId: 'GND1', color: '#18181B' },
        { id: 'w-5', fromComponentId: 'uno-1', fromPinId: '13', toComponentId: 'res-led', toPinId: '1', color: '#EF4444' },
        { id: 'w-5b', fromComponentId: 'res-led', fromPinId: '2', toComponentId: 'led-1', toPinId: 'A', color: '#EF4444' },
        { id: 'w-6', fromComponentId: 'led-1', fromPinId: 'C', toComponentId: 'uno-1', toPinId: 'GND1', color: '#18181B' },
        { id: 'w-7', fromComponentId: 'uno-1', fromPinId: 'A4', toComponentId: 'lcd-1', toPinId: 'SDA', color: '#14B8A6' },
        { id: 'w-8', fromComponentId: 'uno-1', fromPinId: 'A5', toComponentId: 'lcd-1', toPinId: 'SCL', color: '#F59E0B' },
        { id: 'w-9', fromComponentId: 'uno-1', fromPinId: '5V', toComponentId: 'lcd-1', toPinId: 'VCC', color: '#EF4444' },
        { id: 'w-10', fromComponentId: 'uno-1', fromPinId: 'GND3', toComponentId: 'lcd-1', toPinId: 'GND', color: '#18181B' },
      ],
      code: `// Interactive Button Alarm with Piezo Buzzer & I2C LCD
const int BTN_PIN = 2;
const int LED_PIN = 13;
const int BUZZER_PIN = 8;
int pressCount = 0;

void setup() {
  Serial.begin(115200);
  pinMode(BTN_PIN, INPUT_PULLUP);
  pinMode(LED_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("ALARM ARMED");
  lcd.setCursor(0, 1);
  lcd.print("Hold button...");
}

void loop() {
  int state = digitalRead(BTN_PIN);
  if (state == LOW) {
    pressCount = pressCount + 1;
    digitalWrite(LED_PIN, HIGH);
    tone(BUZZER_PIN, 880);
    lcd.setCursor(0, 0);
    lcd.print("ALERT ACTIVE!   ");
    lcd.setCursor(0, 1);
    lcd.print("Triggers: ");
    lcd.print(pressCount);
    Serial.println("Button Pressed -> Buzzer ON");
    delay(220);
  } else {
    digitalWrite(LED_PIN, LOW);
    noTone(BUZZER_PIN);
    lcd.setCursor(0, 0);
    lcd.print("SYSTEM STANDBY  ");
    delay(80);
  }
}
`,
    },
  },
  {
    id: 'potentiometer-servo',
    name: 'Potentiometer to Servo & OLED',
    shortTitle: 'Analog Servo & OLED',
    categoryLabel: 'ADC + PWM',
    summary: 'Turn the rotary potentiometer knob to steer the SG90 servo horn and watch live angle readings on the OLED.',
    config: {
      projectName: 'Analog Servo & OLED Telemetry',
      components: [
        { id: 'uno-1', type: 'arduino-uno', x: 96, y: 210, rotation: 0, props: {} },
        { id: 'pot-1', type: 'potentiometer', x: 430, y: 230, rotation: 0, props: { value: 512 } },
        { id: 'srv-1', type: 'servo', x: 390, y: 66, rotation: 0, props: {} },
        { id: 'oled-1', type: 'oled-ssd1306', x: 150, y: 42, rotation: 0, props: {} },
      ],
      wires: [
        { id: 'w-1', fromComponentId: 'pot-1', fromPinId: 'SIG', toComponentId: 'uno-1', toPinId: 'A0', color: '#A855F7' },
        { id: 'w-2', fromComponentId: 'pot-1', fromPinId: 'VCC', toComponentId: 'uno-1', toPinId: '5V', color: '#EF4444' },
        { id: 'w-3', fromComponentId: 'pot-1', fromPinId: 'GND', toComponentId: 'uno-1', toPinId: 'GND2', color: '#18181B' },
        { id: 'w-4', fromComponentId: 'uno-1', fromPinId: '9', toComponentId: 'srv-1', toPinId: 'SIG', color: '#F59E0B' },
        { id: 'w-5', fromComponentId: 'uno-1', fromPinId: '5V', toComponentId: 'srv-1', toPinId: 'VCC', color: '#EF4444' },
        { id: 'w-6', fromComponentId: 'uno-1', fromPinId: 'GND1', toComponentId: 'srv-1', toPinId: 'GND', color: '#18181B' },
        { id: 'w-7', fromComponentId: 'uno-1', fromPinId: 'A4', toComponentId: 'oled-1', toPinId: 'SDA', color: '#14B8A6' },
        { id: 'w-8', fromComponentId: 'uno-1', fromPinId: 'A5', toComponentId: 'oled-1', toPinId: 'SCL', color: '#F59E0B' },
        { id: 'w-9', fromComponentId: 'uno-1', fromPinId: '5V', toComponentId: 'oled-1', toPinId: 'VCC', color: '#EF4444' },
        { id: 'w-10', fromComponentId: 'uno-1', fromPinId: 'GND3', toComponentId: 'oled-1', toPinId: 'GND', color: '#18181B' },
      ],
      code: `// Analog Potentiometer Steering Micro Servo SG90 + OLED
const int POT_PIN = A0;
const int SERVO_PIN = 9;

void setup() {
  Serial.begin(115200);
  pinMode(SERVO_PIN, OUTPUT);
  Serial.println("Servo Calibration Online");
}

void loop() {
  int raw = analogRead(POT_PIN);
  int angle = map(raw, 0, 1023, 0, 180);

  analogWrite(SERVO_PIN, angle);

  oled.clear();
  oled.println("SERVO ANGLE");
  oled.print(angle);
  oled.println(" deg");

  Serial.print("ADC: ");
  Serial.print(raw);
  Serial.print(" -> Angle: ");
  Serial.println(angle);
  delay(120);
}
`,
    },
  },
  {
    id: 'esp32-bargraph',
    name: 'ESP32 — LED Bar Graph & TM1637',
    shortTitle: 'ESP32 Bar Graph',
    categoryLabel: 'ESP32 · 3.3V',
    summary: 'ESP32 DevKit animating a 10-segment LED bar graph meter and 4-digit TM1637 counter.',
    config: {
      projectName: 'ESP32 Bar Graph & Counter',
      components: [
        { id: 'esp-1', type: 'esp32-devkit', x: 110, y: 220, rotation: 0, props: {} },
        { id: 'bar-1', type: 'led-bar-graph', x: 430, y: 120, rotation: 0, props: {} },
        { id: 'tm-1', type: 'tm1637-display', x: 140, y: 60, rotation: 0, props: {} },
      ],
      wires: [
        { id: 'w-1', fromComponentId: 'esp-1', fromPinId: '15', toComponentId: 'bar-1', toPinId: 'A1', color: '#22C55E' },
        { id: 'w-2', fromComponentId: 'esp-1', fromPinId: '2', toComponentId: 'bar-1', toPinId: 'A2', color: '#22C55E' },
        { id: 'w-3', fromComponentId: 'esp-1', fromPinId: '4', toComponentId: 'bar-1', toPinId: 'A3', color: '#22C55E' },
        { id: 'w-4', fromComponentId: 'esp-1', fromPinId: '16', toComponentId: 'bar-1', toPinId: 'A4', color: '#F59E0B' },
        { id: 'w-5', fromComponentId: 'esp-1', fromPinId: '17', toComponentId: 'bar-1', toPinId: 'A5', color: '#F59E0B' },
        { id: 'w-6', fromComponentId: 'esp-1', fromPinId: '5', toComponentId: 'bar-1', toPinId: 'A6', color: '#F97316' },
        { id: 'w-7', fromComponentId: 'esp-1', fromPinId: '18', toComponentId: 'bar-1', toPinId: 'A7', color: '#EF4444' },
        { id: 'w-8', fromComponentId: 'bar-1', fromPinId: 'GND', toComponentId: 'esp-1', toPinId: 'GND1', color: '#18181B' },
        { id: 'w-9', fromComponentId: 'esp-1', fromPinId: '21', toComponentId: 'tm-1', toPinId: 'DIO', color: '#3B82F6' },
        { id: 'w-10', fromComponentId: 'esp-1', fromPinId: '22', toComponentId: 'tm-1', toPinId: 'CLK', color: '#14B8A6' },
        { id: 'w-11', fromComponentId: 'esp-1', fromPinId: '3V3', toComponentId: 'tm-1', toPinId: 'VCC', color: '#EF4444' },
        { id: 'w-12', fromComponentId: 'esp-1', fromPinId: 'GND1', toComponentId: 'tm-1', toPinId: 'GND', color: '#18181B' },
      ],
      code: `// ESP32 DevKit — Bar Graph VU Sweep & TM1637 Counter
int pins[7] = {15, 2, 4, 16, 17, 5, 18};
int level = 0;
int dir = 1;
int counter = 0;

void setup() {
  Serial.begin(115200);
  for (int i = 0; i < 7; i++) {
    pinMode(pins[i], OUTPUT);
  }
  Serial.println("ESP32 Level Meter Started");
}

void loop() {
  for (int i = 0; i < 7; i++) {
    if (i <= level) {
      digitalWrite(pins[i], HIGH);
    } else {
      digitalWrite(pins[i], LOW);
    }
  }

  tm1637.showNumber(counter);
  counter = counter + 1;

  level = level + dir;
  if (level >= 6) {
    dir = -1;
  }
  if (level <= 0) {
    dir = 1;
  }

  delay(180);
}
`,
    },
  },
  {
    id: 'breadboard-led-starter',
    name: 'Breadboard + 5mm LED Starter',
    shortTitle: 'Breadboard + LED',
    categoryLabel: 'Prototyping · 400-Tie',
    summary: '400-tie solderless breadboard with a 5mm red LED seated cleanly on row E (holes E7 and E8), ready for a series resistor and power supply.',
    config: {
      projectName: 'Breadboard & LED Starter',
      components: [
        { id: 'bb-1', type: 'breadboard-mini', x: 160, y: 120, rotation: 0, props: { boardFinish: 'ivory' } },
        { id: 'led-1', type: 'led', x: 269, y: 160, rotation: 0, props: { color: '#EF4444', customLabel: 'D1' } },
      ],
      wires: [],
      code: `// Breadboard + 5mm LED Starter
// Placed: 400-tie solderless breadboard (bb-1) and red 5mm LED (led-1)
// LED Cathode (-) is seated at row E, col 7 (e7)
// LED Anode (+) is seated at row E, col 8 (e8)
// Next step: add a 220 Ohm resistor and 5V supply rail to light D1 safely.

void setup() {
  Serial.begin(115200);
  Serial.println("Breadboard + LED Starter Ready");
}

void loop() {
  delay(1000);
}
`,
    },
  },
  {
    id: 'blank-arduino',
    name: 'Blank Arduino Uno Canvas',
    shortTitle: 'Blank Uno Canvas',
    categoryLabel: 'Clean Start',
    summary: 'Clean Arduino Uno Rev3 starting template ready for your own wiring and C++ sketch.',
    config: {
      projectName: 'New Arduino Sketch',
      components: [
        { id: 'uno-1', type: 'arduino-uno', x: 180, y: 160, rotation: 0, props: {} },
      ],
      wires: [],
      code: `void setup() {
  // put your setup code here, to run once:
  Serial.begin(115200);
  pinMode(13, OUTPUT);
}

void loop() {
  // put your main code here, to run repeatedly:
  digitalWrite(13, HIGH);
  delay(500);
  digitalWrite(13, LOW);
  delay(500);
}
`,
    },
  },
];

export const FEATURED_STARTER_CIRCUITS: CircuitPreset[] = CIRCUIT_PRESETS.filter(
  (p) => p.featuredStarter
);
