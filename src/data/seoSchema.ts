import {
  ADSENSE_PUBLISHER_ID,
  ELECTRONICS_GUIDES,
  POLICY_LAST_UPDATED,
  SUKARTRONICS_FAQS,
  SUPPORT_BUG_URL,
  SUPPORT_FEATURE_URL,
  SUPPORT_ISSUES_URL,
  type ElectronicsGuide,
} from './educationalContent';
import { CIRCUIT_PRESETS, FEATURED_STARTER_CIRCUITS } from './presets';

export const CANONICAL_ORIGIN = 'https://sukartronics.ai.studio';

export interface StaticComponentHighlight {
  category: string;
  partNumber: string;
  name: string;
  packageCode: string;
  pinCount: number;
  specs: string;
}

export const STATIC_COMPONENT_HIGHLIGHTS: StaticComponentHighlight[] = [
  {
    category: 'MCUs & Boards',
    partNumber: 'ATmega328P',
    name: 'Arduino Uno Rev3',
    packageCode: 'Board',
    pinCount: 24,
    specs: '5 V AVR · 16 MHz · 32,256 B Flash · 2,048 B SRAM · 14 digital I/O (6 PWM) · 6×10-bit ADC',
  },
  {
    category: 'MCUs & Boards',
    partNumber: 'ATmega328P',
    name: 'Arduino Nano V3',
    packageCode: 'DIP-30',
    pinCount: 23,
    specs: '5 V AVR · 16 MHz · Breadboard-ready DIP footprint · 8 analog inputs',
  },
  {
    category: 'MCUs & Boards',
    partNumber: 'ESP32-WROOM-32',
    name: 'ESP32 DevKit V1',
    packageCode: 'Board',
    pinCount: 30,
    specs: '3.3 V Dual-core 240 MHz Wi-Fi & Bluetooth SoC · multi-channel PWM & ADC',
  },
  {
    category: 'MCUs & Boards',
    partNumber: 'STM32F103C8T6',
    name: 'STM32 Blue Pill',
    packageCode: 'Board',
    pinCount: 40,
    specs: '3.3 V ARM Cortex-M3 · 72 MHz · 64 KB Flash · hardware SPI, I2C, USART',
  },
  {
    category: 'Breadboards',
    partNumber: 'MB-102 / BB-400 / SYB-170',
    name: '170-, 400- & 830-Tie Solderless Breadboards',
    packageCode: '2.54 mm Grid',
    pinCount: 830,
    specs: 'Automatic snap-to-hole insertion, horizontal split/continuous power rails, rows a–e and f–j isolation',
  },
  {
    category: 'Logic & Analog ICs',
    partNumber: 'NE555P',
    name: 'NE555 Precision Timer IC',
    packageCode: 'DIP-8',
    pinCount: 8,
    specs: '4.5 V–16 V supply · 200 mA push-pull output · astable & monostable timing',
  },
  {
    category: 'Logic & Analog ICs',
    partNumber: 'SN74HC595N',
    name: '74HC595 8-Bit Shift Register',
    packageCode: 'DIP-16',
    pinCount: 16,
    specs: '2 V–6 V CMOS · serial-in parallel-out (DS, SHCP, STCP) · 70 mA package limit',
  },
  {
    category: 'Logic & Analog ICs',
    partNumber: 'SN74HC08N / LM358P / L293D',
    name: '74HC08 AND Gate, LM358 Op-Amp & L293D Motor Driver',
    packageCode: 'DIP-8 / DIP-14 / DIP-16',
    pinCount: 16,
    specs: 'JEDEC DIP logic gates, dual rail-to-ground op-amps, and 600 mA/ch half-H bridge drivers',
  },
  {
    category: 'Power & MOSFETs',
    partNumber: 'IRLB8721PBF / IRLZ44N',
    name: 'Logic-Level N-Channel Power MOSFETs',
    packageCode: 'TO-220',
    pinCount: 3,
    specs: 'Low Rds(on) at 4.5 V–5 V gate drive · compatible with 10 kΩ pull-down & flyback diode protection',
  },
  {
    category: 'Power & MOSFETs',
    partNumber: 'LM2596 / LM7805 / AMS1117-3.3',
    name: 'DC-DC Buck & Linear Voltage Regulators',
    packageCode: 'TO-220 / Module',
    pinCount: 3,
    specs: 'Stable 5 V and 3.3 V rail generation from 7 V–35 V DC bench or battery sources',
  },
  {
    category: 'Sensors & Displays',
    partNumber: 'SSD1306 / HD44780 / TM1637',
    name: '0.96" I2C OLED, 16×2 LCD & 4-Digit 7-Segment',
    packageCode: 'I2C / 2-Wire',
    pinCount: 4,
    specs: 'Live rendered pixel and character output driven directly by simulated Arduino C++ firmware',
  },
  {
    category: 'Sensors & Displays',
    partNumber: 'BME680 / HC-SR04',
    name: 'Environmental & Ultrasonic Distance Sensors',
    packageCode: 'Breakout',
    pinCount: 4,
    specs: 'Interactive simulated environment inputs alongside potentiometers, switches, and piezo buzzers',
  },
];

export const ORGANIZATION_JSONLD = {
  '@type': 'Organization',
  '@id': `${CANONICAL_ORIGIN}/#organization`,
  name: 'Sukartronics',
  url: `${CANONICAL_ORIGIN}/`,
  description:
    'Free browser-native electronic circuit simulator, solderless breadboard prototyping tool, Arduino C++ workbench, and electronics engineering learning hub.',
  sameAs: ['https://github.com/sukartronics/sukartronics-workbench'],
};

export const SOFTWARE_APPLICATION_JSONLD = {
  '@type': 'SoftwareApplication',
  '@id': `${CANONICAL_ORIGIN}/#software`,
  name: 'Sukartronics',
  url: `${CANONICAL_ORIGIN}/`,
  applicationCategory: 'EducationalApplication',
  applicationSubCategory: 'Electronic Circuit Simulator & Microcontroller Workbench',
  operatingSystem: 'Web Browser',
  browserRequirements: 'Requires HTML5 Canvas and JavaScript',
  isAccessibleForFree: true,
  inLanguage: 'en',
  description:
    'Browser-native circuit simulator featuring 170-, 400-, and 830-tie solderless breadboards, live Electrical Rule Checking (ERC), 1,100+ customizable electronic components, Arduino C++ simulation, Intel HEX compilation, AVRDUDE / Web Serial flashing, and BOM export.',
  featureList: [
    '170-tie, 400-tie, and 830-tie interactive solderless breadboards with 2.54 mm socket snapping',
    'Live Electrical Rule Check (ERC) for LED resistors, decoupling capacitors, polarity, and MOSFET gate pull-downs',
    'Arduino C++ simulation with live Serial Monitor, OLED, 16x2 LCD, servo, and sensor telemetry',
    '1,100+ electronic components with customizable resistance, capacitance, voltage, and reference designators',
    'Intel HEX-86 compilation, AVRDUDE CLI generator, Web Serial upload, JSON workspace, and CSV BOM export',
  ],
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
  },
  publisher: {
    '@id': `${CANONICAL_ORIGIN}/#organization`,
  },
};

export function buildHomeSchemaGraph(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      ORGANIZATION_JSONLD,
      SOFTWARE_APPLICATION_JSONLD,
      {
        '@type': 'WebSite',
        '@id': `${CANONICAL_ORIGIN}/#website`,
        url: `${CANONICAL_ORIGIN}/`,
        name: 'Sukartronics',
        publisher: { '@id': `${CANONICAL_ORIGIN}/#organization` },
      },
    ],
  };
}

export function buildGuideSchemaGraph(guide: ElectronicsGuide): Record<string, unknown> {
  const canonicalUrl = `${CANONICAL_ORIGIN}/guide/${guide.slug}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      ORGANIZATION_JSONLD,
      {
        '@type': 'TechArticle',
        '@id': `${canonicalUrl}#techarticle`,
        headline: guide.title,
        description: guide.summary,
        abstract: guide.bluf,
        url: canonicalUrl,
        mainEntityOfPage: canonicalUrl,
        articleSection: guide.category,
        proficiencyLevel: 'Beginner to Intermediate',
        dependencies: 'Browser circuit simulator, solderless breadboard, or standard 5V/3.3V discrete electronics kit',
        inLanguage: 'en',
        datePublished: '2026-12-09',
        dateModified: '2026-12-18',
        author: { '@id': `${CANONICAL_ORIGIN}/#organization` },
        publisher: { '@id': `${CANONICAL_ORIGIN}/#organization` },
      },
      {
        '@type': 'LearningResource',
        '@id': `${canonicalUrl}#learningresource`,
        name: guide.title,
        description: guide.bluf,
        url: canonicalUrl,
        learningResourceType: 'Interactive Tutorial & Hardware Reference',
        educationalUse: ['Self-Study', 'Circuit Prototyping', 'Engineering Reference'],
        educationalLevel: ['High School', 'Undergraduate Engineering', 'Makers & Hobbyists'],
        teaches: [guide.bluf, guide.keyTakeaway],
        interactivityType: 'mixed',
        isAccessibleForFree: true,
        inLanguage: 'en',
        provider: { '@id': `${CANONICAL_ORIGIN}/#organization` },
      },
    ],
  };
}

export function buildInfoPageSchemaGraph(
  pageType: 'about' | 'contact' | 'privacy' | 'terms',
  title: string,
  description: string,
  routePath: string
): Record<string, unknown> {
  const canonicalUrl = `${CANONICAL_ORIGIN}${routePath}`;
  const schemaType =
    pageType === 'about' ? 'AboutPage' : pageType === 'contact' ? 'ContactPage' : 'WebPage';
  return {
    '@context': 'https://schema.org',
    '@graph': [
      ORGANIZATION_JSONLD,
      {
        '@type': schemaType,
        '@id': `${canonicalUrl}#webpage`,
        name: title,
        description,
        url: canonicalUrl,
        isPartOf: { '@id': `${CANONICAL_ORIGIN}/#website` },
        publisher: { '@id': `${CANONICAL_ORIGIN}/#organization` },
        inLanguage: 'en',
      },
    ],
  };
}

function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderStaticShellHeader(): string {
  return `<header style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem; padding-bottom: 1.5rem; border-bottom: 1px solid rgba(161, 161, 170, 0.25);">
        <a href="/" style="font-size: 1.25rem; font-weight: 700; letter-spacing: -0.02em; color: inherit; text-decoration: none;">Sukartronics</a>
        <nav aria-label="Primary navigation" style="display: flex; flex-wrap: wrap; gap: 1.25rem; font-size: 0.9rem;">
          <a href="/#guides" style="color: inherit; text-decoration: none;">Guides</a>
          <a href="/#catalog" style="color: inherit; text-decoration: none;">Catalog</a>
          <a href="/#templates" style="color: inherit; text-decoration: none;">Starter Circuits</a>
          <a href="/about" style="color: inherit; text-decoration: none;">About</a>
          <a href="/contact" style="color: inherit; text-decoration: none;">Contact</a>
        </nav>
      </header>`;
}

function renderStaticShellFooter(): string {
  return `<footer style="margin-top: 2.5rem; padding-top: 1.5rem; border-top: 1px solid rgba(161, 161, 170, 0.2); font-size: 0.85rem; opacity: 0.85;">
        <p>Sukartronics runs locally in your browser with no account required. Explore <a href="/" style="color: inherit;">Circuit Workbench</a>, <a href="/about" style="color: inherit;">About</a>, <a href="/contact" style="color: inherit;">Contact</a>, <a href="/privacy-policy" style="color: inherit;">Privacy Policy</a>, <a href="/terms" style="color: inherit;">Terms of Service</a>, and <a href="/llms.txt" style="color: inherit;">llms.txt</a>.</p>
      </footer>`;
}

export function renderStaticHomeMainHtml(): string {
  const starterItems = CIRCUIT_PRESETS.filter((p) => p.id !== 'blank-arduino')
    .map(
      (preset) =>
        `<li><strong>${esc(preset.name)}</strong> (${esc(preset.categoryLabel || 'Circuit')} · ${preset.config.components.length} parts · ${preset.config.wires.length} traces): ${esc(preset.summary)}</li>`
    )
    .join('\n            ');

  const componentRows = STATIC_COMPONENT_HIGHLIGHTS.map(
    (part) =>
      `<tr><td style="padding: 0.45rem 0.6rem; border-bottom: 1px solid rgba(161,161,170,0.2);"><strong>${esc(part.name)}</strong></td><td style="padding: 0.45rem 0.6rem; border-bottom: 1px solid rgba(161,161,170,0.2);">${esc(part.partNumber)} (${esc(part.packageCode)})</td><td style="padding: 0.45rem 0.6rem; border-bottom: 1px solid rgba(161,161,170,0.2);">${esc(part.specs)}</td></tr>`
  ).join('\n              ');

  const guideItems = ELECTRONICS_GUIDES.map(
    (g) =>
      `<li><a href="/guide/${esc(g.slug)}" style="color: inherit;"><strong>Guide ${esc(g.number)} — ${esc(g.title)}:</strong></a> ${esc(g.bluf)}</li>`
  ).join('\n            ');

  const faqItems = SUKARTRONICS_FAQS.map(
    (f) =>
      `<dt style="font-weight: 600; margin-top: 0.75rem;">${esc(f.question)}</dt><dd style="margin: 0.25rem 0 0; opacity: 0.88;">${esc(f.answer)}</dd>`
  ).join('\n            ');

  return `<main style="max-width: 960px; margin: 0 auto; padding: 2.5rem 1.5rem; font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif; line-height: 1.65;">
      ${renderStaticShellHeader()}

      <section style="padding: 2.25rem 0;">
        <h1 style="font-size: 2rem; line-height: 1.15; margin-bottom: 1rem;">
          Sukartronics — Online Circuit Simulator, Solderless Breadboard &amp; Microcontroller Workbench
        </h1>
        <p style="max-width: 68ch; font-weight: 500;">
          Sukartronics is a free, login-free browser circuit simulator and electronics engineering workbench. Wire 170-, 400-, and 830-tie solderless breadboards across 1,100+ electronic components, run live Electrical Rule Checks (ERC), simulate Arduino C++ firmware, and export Intel HEX files, AVRDUDE commands, and Bills of Materials (BOM).
        </p>
      </section>

      <section id="capabilities" style="padding: 1.5rem 0; border-top: 1px solid rgba(161, 161, 170, 0.2);">
        <h2 style="font-size: 1.35rem; margin-bottom: 0.75rem;">Core Simulator &amp; Hardware Export Capabilities</h2>
        <p style="max-width: 68ch; opacity: 0.9; margin-bottom: 0.75rem;">
          Every workspace combines obstacle-avoiding A* wire routing, real-time ERC fault detection, Arduino C++ execution, and production firmware output directly inside the browser without accounts or downloads.
        </p>
        <ul style="padding-left: 1.25rem; display: grid; gap: 0.45rem;">
          <li><strong>Interactive Solderless Breadboards (170 / 400 / 830 Tie):</strong> Automatic 2.54 mm hole snapping, rows a–e and f–j isolation across the DIP ravine, and contiguous copper rail highlighting.</li>
          <li><strong>Bench-Ready Electrical Rule Check (ERC):</strong> Detects unresisted LEDs, excessive MCU pin draw (&gt;20 mA), missing 100 nF decoupling capacitors, floating MOSFET gates, and reversed component polarity.</li>
          <li><strong>Arduino C++ Compiler, Intel HEX &amp; Web Serial:</strong> Compiles sketches into standard Intel HEX-86 (<code>.hex</code>) binaries with Flash/SRAM byte estimates, ready-to-run <code>avrdude</code> commands, and USB Web Serial flashing.</li>
          <li><strong>BOM &amp; Portable Project Backup:</strong> Generates itemized CSV/printable Bills of Materials and saves schematics locally in browser <code>localStorage</code> or portable JSON files.</li>
        </ul>
      </section>

      <section id="catalog" style="padding: 1.5rem 0; border-top: 1px solid rgba(161, 161, 170, 0.2);">
        <h2 style="font-size: 1.35rem; margin-bottom: 0.75rem;">Electronic Component Catalog (1,100+ Parts)</h2>
        <p style="max-width: 68ch; opacity: 0.9; margin-bottom: 0.9rem;">
          Select any placed component to customize resistance (Ω/kΩ/MΩ), capacitance (nF/µF), supply voltage, LED color, or custom reference designators (R1, U1, Q1) with live electrical behavior.
        </p>
        <table style="width: 100%; border-collapse: collapse; font-size: 0.9rem; text-align: left;">
          <thead>
            <tr style="border-bottom: 2px solid rgba(161,161,170,0.3);">
              <th style="padding: 0.5rem 0.6rem;">Component</th>
              <th style="padding: 0.5rem 0.6rem;">Part / Package</th>
              <th style="padding: 0.5rem 0.6rem;">Key Electrical Specifications</th>
            </tr>
          </thead>
          <tbody>
            ${componentRows}
          </tbody>
        </table>
      </section>

      <section id="templates" style="padding: 1.5rem 0; border-top: 1px solid rgba(161, 161, 170, 0.2);">
        <h2 style="font-size: 1.35rem; margin-bottom: 0.75rem;">Pre-Wired Starter Circuits &amp; Featured Templates (${FEATURED_STARTER_CIRCUITS.length} Featured, ${CIRCUIT_PRESETS.length} Total)</h2>
        <p style="max-width: 68ch; opacity: 0.9; margin-bottom: 0.75rem;">
          Launch verified starter circuits with pre-routed nets, realistic passive values, and matching Arduino C++ telemetry code ready for live editing.
        </p>
        <ul style="padding-left: 1.25rem; display: grid; gap: 0.5rem;">
          ${starterItems}
        </ul>
      </section>

      <section id="guides" style="padding: 1.5rem 0; border-top: 1px solid rgba(161, 161, 170, 0.2);">
        <h2 style="font-size: 1.35rem; margin-bottom: 0.75rem;">Electronics Engineering Guides (BLUF Quick Reference)</h2>
        <ul style="padding-left: 1.25rem; display: grid; gap: 0.6rem;">
          ${guideItems}
        </ul>
      </section>

      <section id="faq" style="padding: 1.5rem 0; border-top: 1px solid rgba(161, 161, 170, 0.2);">
        <h2 style="font-size: 1.35rem; margin-bottom: 0.5rem;">Frequently Asked Questions</h2>
        <dl style="margin: 0;">
          ${faqItems}
        </dl>
      </section>

      ${renderStaticShellFooter()}
    </main>`;
}

export function renderStaticRouteMainHtml(routePath: string): string | null {
  if (routePath.startsWith('/guide/')) {
    const slug = routePath.slice('/guide/'.length);
    const guide = ELECTRONICS_GUIDES.find((g) => g.slug === slug);
    if (!guide) return null;

    const sectionsHtml = guide.sections
      .map((sec) => {
        const paras = sec.paragraphs.map((p) => `<p style="margin: 0.6rem 0;">${esc(p)}</p>`).join('');
        const formula = sec.formula
          ? `<pre style="padding: 0.75rem 1rem; border-radius: 0.5rem; background: rgba(161,161,170,0.12); overflow-x: auto;"><code>${esc(sec.formula)}</code></pre>`
          : '';
        const bullets = sec.bullets
          ? `<ul style="padding-left: 1.25rem; display: grid; gap: 0.35rem;">${sec.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>`
          : '';
        const table = sec.table
          ? `<table style="width: 100%; border-collapse: collapse; margin: 0.75rem 0; font-size: 0.9rem; text-align: left;"><thead><tr>${sec.table.headers
              .map((h) => `<th style="padding: 0.45rem 0.6rem; border-bottom: 2px solid rgba(161,161,170,0.3);">${esc(h)}</th>`)
              .join('')}</tr></thead><tbody>${sec.table.rows
              .map(
                (row) =>
                  `<tr>${row
                    .map((cell) => `<td style="padding: 0.45rem 0.6rem; border-bottom: 1px solid rgba(161,161,170,0.2);">${esc(cell)}</td>`)
                    .join('')}</tr>`
              )
              .join('')}</tbody></table>`
          : '';
        return `<section style="margin-top: 1.75rem;"><h2 style="font-size: 1.3rem; margin-bottom: 0.5rem;">${esc(sec.heading)}</h2>${paras}${formula}${bullets}${table}</section>`;
      })
      .join('\n      ');

    const moreLinks = ELECTRONICS_GUIDES.filter((g) => g.slug !== guide.slug)
      .map((g) => `<li><a href="/guide/${esc(g.slug)}" style="color: inherit;">${esc(g.title)}</a></li>`)
      .join('');

    return `<main style="max-width: 820px; margin: 0 auto; padding: 2.5rem 1.5rem; font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif; line-height: 1.65;">
      ${renderStaticShellHeader()}
      <article style="padding: 2rem 0;">
        <p style="font-size: 0.85rem; opacity: 0.8;">Guide ${esc(guide.number)} · ${esc(guide.category)} · ${esc(guide.readingTime)}</p>
        <h1 style="font-size: 2rem; line-height: 1.2; margin: 0.4rem 0 0.8rem;">${esc(guide.title)}</h1>
        <p style="opacity: 0.9;">${esc(guide.summary)}</p>
        <section aria-label="Quick summary" style="margin: 1.5rem 0; padding: 1rem 1.25rem; border: 1px solid rgba(161,161,170,0.3); border-radius: 0.6rem;">
          <p style="font-size: 0.78rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; margin: 0 0 0.4rem;">Quick Summary (BLUF)</p>
          <p style="font-weight: 500; margin: 0 0 0.5rem;">${esc(guide.bluf)}</p>
          <p style="font-size: 0.9rem; opacity: 0.85; margin: 0;"><strong>Key Takeaway:</strong> ${esc(guide.keyTakeaway)}</p>
        </section>
        ${sectionsHtml}
        <section style="margin-top: 2rem; padding-top: 1.25rem; border-top: 1px solid rgba(161,161,170,0.2);">
          <h2 style="font-size: 1.15rem; margin-bottom: 0.5rem;">More Electronics Engineering Guides</h2>
          <ul style="padding-left: 1.25rem; display: grid; gap: 0.35rem;">${moreLinks}</ul>
        </section>
      </article>
      ${renderStaticShellFooter()}
    </main>`;
  }

  if (routePath === '/about') {
    return `<main style="max-width: 820px; margin: 0 auto; padding: 2.5rem 1.5rem; font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif; line-height: 1.65;">
      ${renderStaticShellHeader()}
      <article style="padding: 2rem 0;">
        <h1 style="font-size: 2rem; line-height: 1.2; margin-bottom: 0.75rem;">About Sukartronics</h1>
        <p style="font-weight: 500;">Sukartronics is a free, browser-native electronics education hub, circuit drafting workspace, and microcontroller simulation workbench built for students, makers, and hardware engineers without requiring sign-up or desktop installation.</p>
        <h2 style="font-size: 1.3rem; margin-top: 1.75rem;">What Sukartronics Offers</h2>
        <ul style="padding-left: 1.25rem; display: grid; gap: 0.45rem;">
          <li><strong>1,100+ Electronic Components &amp; ICs:</strong> Arduino, ESP32, STM32, RP2040, 74HC/CD4000 logic ICs, NE555 timers, op-amps, power MOSFETs, sensors, displays, and editable passive values.</li>
          <li><strong>Interactive Solderless Breadboards &amp; Live ERC:</strong> 170-tie, 400-tie, and 830-tie breadboards with automatic 2.54 mm socket snapping and live Electrical Rule Checking.</li>
          <li><strong>Real-Time C++ Simulation &amp; Intel HEX Export:</strong> Write Arduino sketches, inspect Serial Monitor telemetry, verify Flash/SRAM budgets, and export Intel .hex firmware, AVRDUDE commands, or CSV Bills of Materials.</li>
          <li><strong>Original Engineering Guides:</strong> Practical hardware tutorials featuring verified engineering formulas, pinout reference tables, and circuit safety habits.</li>
        </ul>
      </article>
      ${renderStaticShellFooter()}
    </main>`;
  }

  if (routePath === '/contact') {
    return `<main style="max-width: 820px; margin: 0 auto; padding: 2.5rem 1.5rem; font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif; line-height: 1.65;">
      ${renderStaticShellHeader()}
      <article style="padding: 2rem 0;">
        <h1 style="font-size: 2rem; line-height: 1.2; margin-bottom: 0.75rem;">Sukartronics Feedback &amp; Support</h1>
        <p>Report a circuit simulation bug, request a new microcontroller, IC, or sensor for the component catalog, or suggest improvements to our electronics engineering guides.</p>
        <ul style="padding-left: 1.25rem; display: grid; gap: 0.5rem; margin-top: 1rem;">
          <li><a href="${esc(SUPPORT_BUG_URL)}" rel="noopener noreferrer" style="color: inherit;">Submit a Bug Report on GitHub</a></li>
          <li><a href="${esc(SUPPORT_FEATURE_URL)}" rel="noopener noreferrer" style="color: inherit;">Request a Component or Feature</a></li>
          <li><a href="${esc(SUPPORT_ISSUES_URL)}" rel="noopener noreferrer" style="color: inherit;">Browse All Public Support Issues</a></li>
        </ul>
      </article>
      ${renderStaticShellFooter()}
    </main>`;
  }

  if (routePath === '/privacy-policy') {
    return `<main style="max-width: 820px; margin: 0 auto; padding: 2.5rem 1.5rem; font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif; line-height: 1.65;">
      ${renderStaticShellHeader()}
      <article style="padding: 2rem 0;">
        <p style="font-size: 0.85rem; opacity: 0.8;">Last Updated: ${esc(POLICY_LAST_UPDATED)}</p>
        <h1 style="font-size: 2rem; line-height: 1.2; margin: 0.4rem 0 0.75rem;">Privacy Policy</h1>
        <p>Sukartronics does not require user accounts or logins. Saved circuit projects, Arduino C++ sketches, and theme settings remain strictly on your device in browser localStorage unless you export JSON or HEX files. Display advertising is supported through Google AdSense (Publisher ID: ${esc(ADSENSE_PUBLISHER_ID)}), and visitors can manage ad personalization via Google Ads Settings.</p>
      </article>
      ${renderStaticShellFooter()}
    </main>`;
  }

  if (routePath === '/terms') {
    return `<main style="max-width: 820px; margin: 0 auto; padding: 2.5rem 1.5rem; font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif; line-height: 1.65;">
      ${renderStaticShellHeader()}
      <article style="padding: 2rem 0;">
        <p style="font-size: 0.85rem; opacity: 0.8;">Last Updated: ${esc(POLICY_LAST_UPDATED)}</p>
        <h1 style="font-size: 2rem; line-height: 1.2; margin: 0.4rem 0 0.75rem;">Terms of Service &amp; Engineering Disclaimer</h1>
        <p>Sukartronics is an educational electronics learning aid and prototyping workspace. Always verify component pinouts, maximum voltage/current ratings, power dissipation, polarity, and safety compliance against official manufacturer datasheets before energizing physical circuits or flashing hardware.</p>
      </article>
      ${renderStaticShellFooter()}
    </main>`;
  }

  return null;
}
