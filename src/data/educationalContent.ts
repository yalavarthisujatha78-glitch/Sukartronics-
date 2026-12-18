import type { GuideWidgetId } from '../components/GuideInteractiveWidgets';

export interface GuideSection {
  heading: string;
  paragraphs: string[];
  formula?: string;
  bullets?: string[];
  table?: {
    headers: string[];
    rows: string[][];
  };
}

export interface ElectronicsGuide {
  slug: string;
  number: string;
  category: string;
  title: string;
  readingTime: string;
  bluf: string;
  summary: string;
  keyTakeaway: string;
  relatedPresetId: string;
  relatedComponentType?: string;
  widgetId: GuideWidgetId;
  sections: GuideSection[];
}

export interface FaqItem {
  question: string;
  answer: string;
}

export const SUPPORT_ISSUES_URL = 'https://github.com/sukartronics/sukartronics-workbench/issues';
export const SUPPORT_BUG_URL =
  'https://github.com/sukartronics/sukartronics-workbench/issues/new?labels=bug&title=%5BBug%5D+';
export const SUPPORT_FEATURE_URL =
  'https://github.com/sukartronics/sukartronics-workbench/issues/new?labels=enhancement&title=%5BComponent+or+Feature%5D+';
export const ADSENSE_PUBLISHER_ID = 'ca-pub-7100076879745204';
export const POLICY_LAST_UPDATED = 'December 2026';

export const ELECTRONICS_GUIDES: ElectronicsGuide[] = [
  {
    slug: 'solderless-breadboard-fundamentals',
    number: '01',
    category: 'Prototyping Basics',
    title: 'Complete Guide to Solderless Breadboards, Power Rails, and LED Resistors',
    readingTime: '6 min read',
    bluf:
      'On a solderless breadboard, rows a–e and f–j are separate 5-hole terminal strips split by the center IC trench, while edge rails carry continuous power. Protect LEDs by wiring a series resistor sized with R = (Vs − Vf) / I — typically 220 Ω on 5 V.',
    summary:
      'Understand how internal phosphor-bronze contact strips connect rows a–e and f–j, how to straddle the center DIP channel safely, and how to size current-limiting resistors with Ohm’s Law.',
    keyTakeaway:
      'Rows a–e and f–j are isolated across the center trench; always insert a series resistor before driving an LED from a 5V or 3.3V microcontroller pin.',
    relatedPresetId: 'led-ohms-law',
    relatedComponentType: 'breadboard-830',
    widgetId: 'led-ohms-law',
    sections: [
      {
        heading: 'How Solderless Breadboard Contact Strips Are Wired',
        paragraphs: [
          'A standard 830-tie or 400-tie solderless breadboard hides rows of spring-loaded metal clips beneath a 2.54 mm (0.1 inch) pitch plastic grid. Along the top and bottom edges run horizontal power rails marked with red (+) and blue or black (−) stripes. Every tie-point along a continuous bus rail is electrically shorted together so you can distribute 5V, 3.3V, and Ground anywhere on the board.',
          'In the main terminal area, holes are connected vertically in 5-hole groups: columns a, b, c, d, and e form one electrical node, while columns f, g, h, i, and j form a separate independent node. The molded center ravine physically separates the two halves so standard Dual In-line Package (DIP) integrated circuits such as the NE555, 74HC595, or ATmega328P can straddle the trench without shorting opposite pins together.',
        ],
        bullets: [
          '830-tie full-size boards provide 63 terminal rows plus split top and bottom power rails—remember to bridge the center gap on split rails if you need power across the full width.',
          '400-tie half-size boards provide 30 terminal rows with uninterrupted power buses, ideal for compact Arduino Uno or ESP32 peripheral circuits.',
          '170-tie mini boards omit power buses entirely and are best suited for small voltage dividers, transistor stages, or standalone sensor breakouts.',
        ],
      },
      {
        heading: 'Calculating LED Current-Limiting Resistors with Ohm’s Law',
        paragraphs: [
          'Light-Emitting Diodes have a non-linear voltage-current curve. Once the supply voltage exceeds the diode’s forward voltage (Vf), current rises rapidly and can destroy both the LED junction and the driving microcontroller I/O pin. Always wire a series resistor between the output pin and the LED anode (or cathode to ground).',
          'For a standard red LED (Vf ≈ 2.0 V) powered by a 5 V Arduino Uno digital pin targeting a safe 15 mA drive current, the required resistance is (5.0 − 2.0) / 0.015 = 200 Ω. Choosing the nearest standard E12 value of 220 Ω limits current to approximately 13.6 mA, yielding bright illumination well inside the ATmega328P 20 mA continuous per-pin budget.',
        ],
        formula: 'R = (V_supply − V_forward) / I_target',
        table: {
          headers: ['LED Color', 'Typical Forward Voltage (Vf)', 'Recommended Resistor at 5V (~12–15 mA)', 'Recommended Resistor at 3.3V (~8–10 mA)'],
          rows: [
            ['Red / Amber', '1.8 V – 2.1 V', '220 Ω', '150 Ω'],
            ['Yellow / Standard Green', '2.0 V – 2.2 V', '220 Ω', '120 Ω'],
            ['Blue / Pure White', '3.0 V – 3.3 V', '150 Ω', '47 Ω – 68 Ω'],
          ],
        },
      },
      {
        heading: 'Clean Breadboard Wiring Habits',
        paragraphs: [
          'Use consistent insulation colors from the very first jumper: red for positive supply (+5V or +3.3V), black for Ground (GND), yellow or amber for clock and PWM signals, and teal or blue for data lines. Keep jumper leads short and flat against the board so probing pins with a multimeter or logic analyzer remains effortless.',
          'Inside the Sukartronics Circuit Workbench, dropping a component directly onto a breadboard snaps its leads into matching 2.54 mm holes automatically, and hovering over any hole highlights the full underlying copper strip so you can verify continuity at a glance.',
        ],
      },
    ],
  },
  {
    slug: 'ne555-timer-astable-monostable-formulas',
    number: '02',
    category: 'Analog & Timing ICs',
    title: 'NE555 Timer IC Explained: Astable Oscillators, Duty Cycle, and Monostable Delays',
    readingTime: '7 min read',
    bluf:
      'The NE555 timer oscillates continuously in astable mode using two resistors and a capacitor at frequency f = 1.44 / ((R1 + 2×R2) × C) and duty cycle (R1 + R2) / (R1 + 2×R2). Tie RESET (pin 4) to Vcc and bypass pin 5 (CTRL) with 10 nF.',
    summary:
      'Master the classic 8-pin NE555 timer IC. Learn pin functions, astable square-wave frequency calculations, monostable one-shot pulse timing, and decoupling best practices.',
    keyTakeaway:
      'In astable mode, R1 charges the timing capacitor while R2 controls both charging and discharging; add a 10 nF capacitor on pin 5 (CTRL) to keep trigger thresholds stable.',
    relatedPresetId: 'ne555-astable-blinker',
    relatedComponentType: 'ic-ne555',
    widgetId: 'ne555-astable',
    sections: [
      {
        heading: 'Pinout and Internal Architecture of the NE555',
        paragraphs: [
          'Introduced in 1972 and still produced in billions of units each year, the NE555 contains a precision 5 kΩ three-resistor voltage divider setting internal comparator thresholds at 1/3 Vcc and 2/3 Vcc, an SR flip-flop, a push-pull output stage capable of sourcing or sinking up to 200 mA, and an open-collector discharge transistor on pin 7.',
          'Because the thresholds scale proportionally with Vcc, timing intervals remain remarkably independent of supply voltage drift across the standard 4.5 V to 16 V operating range.',
        ],
        table: {
          headers: ['Pin', 'Name', 'Electrical Role'],
          rows: [
            ['1', 'GND', '0 V circuit ground reference'],
            ['2', 'TRIG', 'Active-low trigger; drives OUT high when voltage falls below 1/3 Vcc'],
            ['3', 'OUT', 'Push-pull output stage driving LEDs, logic gates, or MOSFET gates'],
            ['4', 'RESET', 'Active-low reset; tie to Vcc when unused to prevent false resets'],
            ['5', 'CTRL', 'Access to 2/3 Vcc node; decouple to GND through a 10 nF capacitor'],
            ['6', 'THRES', 'Resets output low when capacitor voltage rises above 2/3 Vcc'],
            ['7', 'DISCH', 'Open-collector discharge path to GND whenever OUT is low'],
            ['8', 'VCC', 'Positive supply rail (4.5 V – 16 V for bipolar NE555; down to 2 V for TLC555)'],
          ],
        },
      },
      {
        heading: 'Astable Oscillator Design Equations',
        paragraphs: [
          'Connecting TRIG (pin 2) directly to THRES (pin 6) lets the external capacitor C oscillate continuously between 1/3 Vcc and 2/3 Vcc. During the high phase, C charges through R1 + R2. During the low phase, pin 7 turns on and discharges C strictly through R2.',
          'For example, selecting R1 = 10 kΩ, R2 = 47 kΩ, and C = 10 µF yields T_high ≈ 0.693 × 57 kΩ × 10 µF = 0.395 s and T_low ≈ 0.693 × 47 kΩ × 10 µF = 0.326 s, producing a 1.39 Hz clock signal with a 54.8% duty cycle—ideal for blinking status indicators or clocking digital counters such as the CD4017.',
        ],
        formula: 'f = 1.44 / ((R1 + 2 × R2) × C)   |   Duty Cycle = (R1 + R2) / (R1 + 2 × R2)',
      },
      {
        heading: 'Monostable One-Shot Pulse Mode & Noise Suppression',
        paragraphs: [
          'In monostable configuration, a brief falling edge on pin 2 launches a single clean high pulse on pin 3 lasting T = 1.1 × R × C seconds. This makes the NE555 a dependable hardware switch debouncer or watchdog timer without requiring a microcontroller.',
          'Always place a 100 nF ceramic decoupling capacitor close to pins 8 and 1, because bipolar NE555 output transitions draw brief shoot-through current spikes that can disturb nearby 74HC logic ICs.',
        ],
      },
    ],
  },
  {
    slug: 'arduino-uno-atmega328p-gpio-pwm-adc',
    number: '03',
    category: 'Microcontrollers',
    title: 'Arduino Uno & ATmega328P Architecture: Digital I/O, PWM Timers, and 10-Bit ADC',
    readingTime: '6 min read',
    bluf:
      'Arduino Uno (ATmega328P) digital pins should be limited to 20 mA continuous current, while INPUT_PULLUP enables internal 20–50 kΩ resistors to stop floating inputs. Pins A0–A5 read 0–1023 via a 10-bit ADC (V = ADC / 1023 × Vref), and Timer0/1/2 drive hardware PWM.',
    summary:
      'A practical hardware reference for the ATmega328P microcontroller covering safe pin current limits, internal pull-ups, hardware PWM frequencies, I2C/SPI buses, and analog sampling.',
    keyTakeaway:
      'Use INPUT_PULLUP for pushbuttons wired to ground, respect the 20 mA continuous per-pin current limit, and understand which hardware timer owns each PWM pin.',
    relatedPresetId: 'potentiometer-servo',
    relatedComponentType: 'arduino-uno',
    widgetId: 'atmega-adc-gpio',
    sections: [
      {
        heading: 'Digital Pin Ratings and Internal Pull-Up Resistors',
        paragraphs: [
          'The Arduino Uno Rev3 breaks out 14 digital pins (D0–D13) and 6 analog input pins (A0–A5, which also operate as digital pins D14–D19). Although the absolute maximum DC current rating per ATmega328P pin is 40 mA, experienced designers limit continuous loads to 20 mA per pin and 100 mA per port group to avoid output voltage droop and thermal stress.',
          'Never leave a digital input pin floating when reading a mechanical tactile switch. A floating CMOS input acts like a miniature antenna and toggles unpredictably due to ambient 50/60 Hz mains hum. Enabling pinMode(pin, INPUT_PULLUP) activates an internal 20 kΩ–50 kΩ resistor to 5V; wire the pushbutton between the pin and GND and check for LOW when pressed.',
        ],
      },
      {
        heading: 'Hardware Timers, PWM Pins, and Servo Conflicts',
        paragraphs: [
          'Six digital pins (D3, D5, D6, D9, D10, and D11) support hardware Pulse-Width Modulation via analogWrite(pin, duty), accepting values from 0 (0%) to 255 (100%). Each pair of pins shares one internal hardware timer, which matters when combining libraries such as Servo.h or tone().',
        ],
        table: {
          headers: ['ATmega328P Timer', 'PWM Pins', 'Default Arduino Frequency', 'Common Library Usage'],
          rows: [
            ['Timer0 (8-bit)', 'D5, D6', '976.56 Hz', 'millis(), micros(), delay()'],
            ['Timer1 (16-bit)', 'D9, D10', '490.20 Hz', 'Servo.h disables analogWrite on D9 & D10'],
            ['Timer2 (8-bit)', 'D3, D11', '490.20 Hz', 'tone() uses Timer2, disabling PWM on D3 & D11'],
          ],
        },
      },
      {
        heading: 'Reading Analog Sensors with the 10-Bit ADC',
        paragraphs: [
          'Pins A0 through A5 feed a multiplexed 10-bit successive-approximation Analog-to-Digital Converter producing integers from 0 (0 V) to 1023 (Vref, nominally 5.0 V). Each step equals roughly 4.88 mV. For ratiometric sensors such as potentiometers, NTC thermistor dividers, or photoresistors, powering the divider from the same 5V rail used as Vref cancels supply voltage variations automatically.',
        ],
        formula: 'V_measured = (analogRead(pin) / 1023.0) × V_ref',
      },
    ],
  },
  {
    slug: '74hc595-shift-register-gpio-expansion',
    number: '04',
    category: 'Digital Logic',
    title: 'Expanding Microcontroller Pins with the 74HC595 8-Bit Shift Register',
    readingTime: '5 min read',
    bluf:
      'The 74HC595 serial-in, parallel-out shift register expands three microcontroller pins (DS data, SHCP clock, STCP latch) into eight parallel outputs Q0–Q7. Tie MR (pin 10) to Vcc and OE (pin 13) to GND, decouple with 100 nF, and keep total package current under 70 mA.',
    summary:
      'Drive 8, 16, or 32 outputs using just three microcontroller GPIO lines. Learn the difference between the shift clock (SHCP) and storage latch (STCP) and how daisy-chaining works.',
    keyTakeaway:
      'Hold the latch pin LOW while shifting bits in on SHCP, then pulse STCP HIGH once so all eight output pins update simultaneously without visible flicker.',
    relatedPresetId: 'uno-74hc595-chaser',
    relatedComponentType: 'ic-74hc595',
    widgetId: 'shift-74hc595',
    sections: [
      {
        heading: 'Why Use a Serial-In, Parallel-Out Shift Register?',
        paragraphs: [
          'Controlling an 8-LED bar graph, a 7-segment display, or a bank of relay drivers directly from a microcontroller consumes eight precious GPIO pins. The 74HC595 solves this bottleneck by accepting serial data one bit at a time across three control signals—Data (DS), Shift Clock (SHCP), and Latch Clock (STCP)—and presenting all eight bits simultaneously on parallel output pins Q0 through Q7.',
          'Even better, the Q7′ (serial overflow) output feeds directly into the DS input of a second 74HC595. Because both chips share the same SHCP and STCP wires, you can control 16, 24, or 32 digital outputs while still spending only three pins on your Arduino, ESP32, or STM32.',
        ],
      },
      {
        heading: 'Essential Control Pins You Must Not Leave Floating',
        paragraphs: [
          'Two auxiliary pins frequently trip up first-time builders: MR (Master Reset, pin 10, active-low) and OE (Output Enable, pin 13, active-low). Tie MR directly to Vcc so the internal register does not randomly clear itself, and tie OE to GND so outputs remain enabled (or connect OE to a PWM pin for flicker-free global LED dimming).',
        ],
        bullets: [
          'Pin 14 (DS / SER): Serial data input sampled on the rising edge of SHCP.',
          'Pin 11 (SHCP / SRCLK): Shifts every stored bit one position forward on each LOW-to-HIGH transition.',
          'Pin 12 (STCP / RCLK): Copies the 8-bit shift register into the output storage register on a LOW-to-HIGH transition.',
          'Pin 16 (VCC) & Pin 8 (GND): Always add a 100 nF decoupling capacitor right across the power pins.',
        ],
      },
      {
        heading: 'Respecting Total Package Current',
        paragraphs: [
          'While an individual 74HC595 output pin can drive up to 20–25 mA, the entire IC package shares a 70 mA maximum VCC/GND current budget. When lighting all eight LEDs simultaneously, choose 470 Ω or 1 kΩ resistors (~6–8 mA per LED) or buffer heavy loads with a ULN2803 Darlington array or logic-level N-channel MOSFETs.',
        ],
      },
    ],
  },
  {
    slug: 'decoupling-capacitors-pullups-logic-mosfets',
    number: '05',
    category: 'Power & Reliability',
    title: 'Essential Circuit Reliability: 100 nF Decoupling, Pull-Ups, and Logic-Level MOSFETs',
    readingTime: '6 min read',
    bluf:
      'Prevent microcontroller brown-outs, I2C bus distortion, and transistor failure with three rules: bypass every IC with a 100 nF ceramic capacitor, pull up I2C SDA/SCL lines with 4.7 kΩ resistors, and drive inductive loads using logic-level MOSFETs (IRLB8721 or IRLZ44N) with a 10 kΩ gate pull-down and flyback diode.',
    summary:
      'Prevent random microcontroller resets, sluggish I2C buses, and overheating transistors by applying three core hardware design habits used on production PCBs.',
    keyTakeaway:
      'Pair every IC with a local 100 nF ceramic capacitor, size I2C pull-ups between 2.2 kΩ and 4.7 kΩ, and drive motors or relays through logic-level MOSFETs with flyback diodes.',
    relatedPresetId: 'mosfet-low-side-switch',
    relatedComponentType: 'semi-irlb8721',
    widgetId: 'mosfet-pulldown',
    sections: [
      {
        heading: '1. Local 100 nF Ceramic Decoupling Capacitors',
        paragraphs: [
          'Digital ICs switch internal transistors in nanoseconds, creating sharp transient current spikes along breadboard jumpers and PCB traces. Because wires have parasitic inductance, the local supply voltage at the IC’s VCC pin can momentarily dip far enough to corrupt RAM or trigger a brown-out reset.',
          'Placing a 100 nF (0.1 µF) multilayer ceramic capacitor directly between VCC and GND as close as physically possible to each integrated circuit acts as a local charge reservoir. Complement these ceramic capacitors with one bulk 47 µF to 470 µF electrolytic capacitor on the main power rail to absorb slower motor or servo current surges.',
        ],
      },
      {
        heading: '2. Sizing Pull-Up Resistors for Switches and I2C Buses',
        paragraphs: [
          'Open-drain communication buses such as I2C (SDA and SCL) can only pull the wire LOW; external pull-up resistors return the line to HIGH when released. Too large a resistor (e.g., 100 kΩ) creates slow RC rise times that distort 100 kHz or 400 kHz waveforms, while too small a resistor wastes power and exceeds pin sink current.',
          'For standard 5 V or 3.3 V breadboard I2C connections linking an Arduino or ESP32 to an SSD1306 OLED or BME280 sensor, 4.7 kΩ pull-ups on both SDA and SCL provide crisp square edges with under 1 mA of sink current.',
        ],
      },
      {
        heading: '3. Switching Inductive Loads with MOSFETs and Flyback Diodes',
        paragraphs: [
          'Microcontroller GPIO pins cannot safely power DC motors, solenoids, or relay coils directly. Use a low-side N-channel logic-level MOSFET (such as the IRLZ44N or 2N7000 for small loads) with a 10 kΩ gate pull-down resistor so the load stays off while the MCU boots, plus a 100 Ω–220 Ω gate resistor to dampen ringing.',
          'Crucially, wire a reverse-biased flyback diode (1N4007 or 1N5819 Schottky) across every inductive coil (cathode to +V, anode to MOSFET drain). When the MOSFET turns off, the collapsing magnetic field generates a high-voltage spike that the diode safely recirculates instead of puncturing the transistor.',
        ],
      },
    ],
  },
  {
    slug: 'compiling-arduino-cpp-to-intel-hex-avrdude',
    number: '06',
    category: 'Firmware & Tooling',
    title: 'Understanding Intel HEX Files and Flashing AVR Microcontrollers with AVRDUDE',
    readingTime: '5 min read',
    bluf:
      'Compiling Arduino C++ produces an ASCII Intel HEX-86 file (:LLAAAATT[DD...]CC) containing memory addresses, firmware bytes, and per-line checksums. Flash ATmega328P targets (32,256 bytes Flash, 2,048 bytes SRAM) using AVRDUDE at 115200 baud or Web Serial while verifying fuse bytes to avoid bricking.',
    summary:
      'Learn what each field inside an Intel HEX-86 record means, how firmware size maps to ATmega328P flash memory, and how to flash compiled .hex files onto real hardware.',
    keyTakeaway:
      'Every line in an Intel HEX file starts with a colon and ends with a two’s-complement checksum, allowing programmers like AVRDUDE to verify firmware integrity before writing flash.',
    relatedPresetId: 'uno-74hc595-chaser',
    relatedComponentType: 'arduino-uno',
    widgetId: 'avrdude-fuses',
    sections: [
      {
        heading: 'Anatomy of an Intel HEX-86 Record',
        paragraphs: [
          'When you click Compile and export a .hex file from Sukartronics, your Arduino C++ sketch is translated into the industry-standard Intel HEX ASCII format. Unlike raw binary files, Intel HEX encodes memory start addresses and per-line checksums in plain text, making it safe to inspect, version-control, and transmit to bootloaders or ICSP hardware programmers.',
          'Each line begins with a colon (:) followed by five hexadecimal fields: byte count (2 hex chars), 16-bit load address (4 hex chars), record type (2 hex chars — 00 for data, 01 for end-of-file), the payload bytes, and a final 8-bit checksum calculated so the sum of all bytes in the record modulo 256 equals zero.',
        ],
        formula: ':LLAAAATT[DD...]CC   (e.g., :00000001FF marks End of File)',
      },
      {
        heading: 'Flash vs. SRAM Budgets on Embedded Targets',
        paragraphs: [
          'Microcontrollers separate non-volatile program memory (Flash) from volatile working memory (SRAM). On an ATmega328P (Arduino Uno and Nano), you have 32,256 bytes of usable Flash after the 512-byte Optiboot bootloader, but only 2,048 bytes of SRAM for global variables, serial buffers, and stack frames.',
          'Monitoring both Flash and SRAM estimates during compilation helps prevent subtle runtime crashes caused by stack-heap collisions, especially when driving graphics buffers for 128×64 OLED displays.',
        ],
      },
      {
        heading: 'Flashing a Compiled .hex File to Physical Hardware',
        paragraphs: [
          'Once you download your project’s .hex file, you can upload it directly to a physical Arduino Uno over USB using AVRDUDE without reopening an IDE:',
        ],
        bullets: [
          'Connect the board via USB and identify its serial port (for example COM3 on Windows or /dev/ttyACM0 on Linux).',
          'Run: avrdude -c arduino -p m328p -P COM3 -b 115200 -U flash:w:your_sketch.hex:i',
          'AVRDUDE automatically writes the image and reads back flash memory to verify every byte against the .hex checksum.',
        ],
      },
    ],
  },
];

export const SUKARTRONICS_FAQS: FaqItem[] = [
  {
    question: 'Is Sukartronics free to use and does it require creating an account?',
    answer:
      'Yes. Sukartronics runs completely free directly in your web browser with no login or registration required. You can open the workbench, build schematics, simulate Arduino C++ code, and read all electronics reference guides immediately.',
  },
  {
    question: 'Where are my saved circuit projects stored?',
    answer:
      'Your projects are stored locally inside your own browser using standard Web Storage (localStorage). Your schematics and C++ code never leave your device unless you intentionally export a portable JSON project file or Intel .hex firmware image.',
  },
  {
    question: 'How many electronic components and integrated circuits are included?',
    answer:
      'The Sukartronics hardware catalog includes over 1,100 parts spanning microcontrollers (Arduino Uno/Mega/Nano, ESP32, STM32, RP2040, ATtiny85), 74HC and CD4000 digital logic ICs, NE555 timers, op-amps, power regulators, MOSFETs, BJTs, sensors, displays, resistors, capacitors, and 170/400/830-tie interactive solderless breadboards.',
  },
  {
    question: 'Can I customize resistance, capacitance, or voltage values on placed parts?',
    answer:
      'Yes. Click any placed component on the canvas to open its inspector panel and modify exact electrical values (such as 220 Ω, 4.7 kΩ, 100 nF, 12 V, or custom reference designators like R1, U2, and C4) without replacing the component.',
  },
  {
    question: 'How do interactive solderless breadboards work in the workbench?',
    answer:
      'Place a 170-tie, 400-tie, or 830-tie breadboard onto the canvas. Compatible components automatically snap their pins into the 2.54 mm tie-point grid, internal horizontal power rails and vertical a–e / f–j terminal strips conduct electricity automatically, and hovering any hole highlights the connected copper strip.',
  },
  {
    question: 'Can I flash simulated Arduino code onto a physical board?',
    answer:
      'You can verify your sketch with the Compile tool and export a standard Intel .hex firmware file along with your raw C++ source and JSON workspace backup. Always validate component voltages, polarity, and current limits against manufacturer datasheets before powering physical hardware.',
  },
  {
    question: 'Does Sukartronics work on tablets and mobile phones?',
    answer:
      'Yes. The workbench adapts to smaller viewports with dedicated Components, Workspace, and C++ Code tabs, pinch-to-zoom canvas navigation, and long-press drag controls so you can inspect circuits or read guides on desktop, tablet, or phone browsers.',
  },
  {
    question: 'How does Sukartronics fund hosting and handle advertising privacy?',
    answer:
      'Sukartronics is supported by standard display advertising served through Google AdSense. Visitors can manage ad personalization preferences anytime via Google Ads Settings, and full details on cookies and data handling are published in our Privacy Policy.',
  },
];
