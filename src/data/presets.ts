import { WorkspaceConfig } from '../types/circuit';

export interface CircuitPreset {
  id: string;
  name: string;
  summary: string;
  config: Omit<WorkspaceConfig, 'schemaVersion' | 'savedAt'>;
}

export const CIRCUIT_PRESETS: CircuitPreset[] = [
  {
    id: 'arduino-blink',
    name: 'Arduino Uno — Traffic Signal & Telemetry',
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
    summary: 'Press the tactile button during simulation to trigger the alarm buzzer, LED, and LCD message.',
    config: {
      projectName: 'Pushbutton Alarm & LCD',
      components: [
        { id: 'uno-1', type: 'arduino-uno', x: 90, y: 210, rotation: 0, props: {} },
        { id: 'btn-1', type: 'pushbutton', x: 430, y: 240, rotation: 0, props: { color: '#EF4444', pressed: false } },
        { id: 'buz-1', type: 'buzzer', x: 425, y: 80, rotation: 0, props: {} },
        { id: 'led-1', type: 'led', x: 340, y: 92, rotation: 0, props: { color: '#EF4444' } },
        { id: 'lcd-1', type: 'lcd-16x2', x: 96, y: 46, rotation: 0, props: {} },
      ],
      wires: [
        { id: 'w-1', fromComponentId: 'uno-1', fromPinId: '2', toComponentId: 'btn-1', toPinId: '1A', color: '#3B82F6' },
        { id: 'w-2', fromComponentId: 'btn-1', fromPinId: '2A', toComponentId: 'uno-1', toPinId: 'GND2', color: '#18181B' },
        { id: 'w-3', fromComponentId: 'uno-1', fromPinId: '8', toComponentId: 'buz-1', toPinId: 'POS', color: '#F97316' },
        { id: 'w-4', fromComponentId: 'buz-1', fromPinId: 'NEG', toComponentId: 'uno-1', toPinId: 'GND1', color: '#18181B' },
        { id: 'w-5', fromComponentId: 'uno-1', fromPinId: '13', toComponentId: 'led-1', toPinId: 'A', color: '#EF4444' },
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
    id: 'blank-arduino',
    name: 'Blank Arduino Uno Canvas',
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
