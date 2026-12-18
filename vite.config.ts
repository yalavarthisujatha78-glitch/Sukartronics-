import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {ELECTRONICS_GUIDES} from './src/data/educationalContent';
import {
  buildGuideSchemaGraph,
  buildHomeSchemaGraph,
  buildInfoPageSchemaGraph,
  CANONICAL_ORIGIN,
  renderStaticHomeMainHtml,
  renderStaticRouteMainHtml,
} from './src/data/seoSchema';

interface StaticSeoRoute {
  path: string;
  title: string;
  description: string;
  kind: 'about' | 'contact' | 'privacy' | 'terms' | 'guide';
  guideSlug?: string;
}

const STATIC_SEO_ROUTES: StaticSeoRoute[] = [
  {
    path: '/about',
    kind: 'about',
    title: 'About Sukartronics — Browser Circuit Simulator & Electronics Workbench',
    description:
      'Learn about Sukartronics, our free browser-native microcontroller C++ circuit simulator, 1,100+ electronic component catalog, and hands-on electronics guides.',
  },
  {
    path: '/contact',
    kind: 'contact',
    title: 'Contact & Support — Sukartronics',
    description:
      'Report circuit simulator bugs, request new electronic components or ICs, and reach the Sukartronics support tracker.',
  },
  {
    path: '/privacy-policy',
    kind: 'privacy',
    title: 'Privacy Policy — Sukartronics',
    description:
      'Read how Sukartronics keeps your circuits and Arduino C++ code stored locally in your browser without requiring user accounts.',
  },
  {
    path: '/terms',
    kind: 'terms',
    title: 'Terms of Service & Engineering Disclaimer — Sukartronics',
    description:
      'Terms of use and hardware safety disclaimer for the Sukartronics online circuit simulator, ERC checker, and Intel HEX firmware builder.',
  },
  {
    path: '/guide/solderless-breadboard-fundamentals',
    kind: 'guide',
    guideSlug: 'solderless-breadboard-fundamentals',
    title: 'Solderless Breadboards & LED Resistor Sizing Guide — Sukartronics',
    description:
      'On a solderless breadboard, rows a–e and f–j are separate 5-hole terminal strips split by the center IC trench, while edge rails carry continuous power. Protect LEDs with R = (Vs − Vf) / I.',
  },
  {
    path: '/guide/ne555-timer-astable-monostable-formulas',
    kind: 'guide',
    guideSlug: 'ne555-timer-astable-monostable-formulas',
    title: 'NE555 Timer IC Astable & Monostable Formulas Guide — Sukartronics',
    description:
      'The NE555 timer oscillates continuously in astable mode at frequency f = 1.44 / ((R1 + 2×R2) × C) and duty cycle (R1 + R2) / (R1 + 2×R2). Tie RESET to Vcc and bypass pin 5 with 10 nF.',
  },
  {
    path: '/guide/arduino-uno-atmega328p-gpio-pwm-adc',
    kind: 'guide',
    guideSlug: 'arduino-uno-atmega328p-gpio-pwm-adc',
    title: 'Arduino Uno & ATmega328P GPIO, PWM & 10-Bit ADC Guide — Sukartronics',
    description:
      'Arduino Uno (ATmega328P) digital pins should stay under 20 mA continuous, INPUT_PULLUP stops floating inputs, A0–A5 read 0–1023 via 10-bit ADC, and Timer0/1/2 drive PWM.',
  },
  {
    path: '/guide/74hc595-shift-register-gpio-expansion',
    kind: 'guide',
    guideSlug: '74hc595-shift-register-gpio-expansion',
    title: '74HC595 8-Bit Shift Register GPIO Expansion Guide — Sukartronics',
    description:
      'The 74HC595 shift register expands 3 microcontroller pins (DS, SHCP, STCP) into 8 outputs Q0–Q7. Tie MR high and OE low, add a 100 nF decoupling cap, and stay under 70 mA total.',
  },
  {
    path: '/guide/decoupling-capacitors-pullups-logic-mosfets',
    kind: 'guide',
    guideSlug: 'decoupling-capacitors-pullups-logic-mosfets',
    title: 'Decoupling Capacitors, Pull-Ups & Logic-Level MOSFETs — Sukartronics',
    description:
      'Prevent resets and transistor failure: bypass every IC with 100 nF, pull up I2C SDA/SCL lines with 4.7 kΩ resistors, and drive motors using logic-level MOSFETs with 10 kΩ pull-downs and flyback diodes.',
  },
  {
    path: '/guide/compiling-arduino-cpp-to-intel-hex-avrdude',
    kind: 'guide',
    guideSlug: 'compiling-arduino-cpp-to-intel-hex-avrdude',
    title: 'Intel HEX Files, AVRDUDE Commands & AVR Fuse Bits Guide — Sukartronics',
    description:
      'Compiling Arduino C++ outputs ASCII Intel HEX-86 records (:LLAAAATT[DD...]CC) with checksums. Flash ATmega328P targets via AVRDUDE at 115200 baud or Web Serial while checking fuse bytes.',
  },
];

function escapeHtmlAttr(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function replaceSsrMain(html: string, mainHtml: string): string {
  return html.replace(
    /<!-- SUKARTRONICS_SSR_START -->[\s\S]*?<!-- SUKARTRONICS_SSR_END -->/,
    `<!-- SUKARTRONICS_SSR_START -->${mainHtml}<!-- SUKARTRONICS_SSR_END -->`
  );
}

function replaceJsonLd(html: string, schemaGraph: Record<string, unknown>): string {
  const jsonText = JSON.stringify(schemaGraph, null, 2).replace(/<\/script>/gi, '<\\/script>');
  return html.replace(
    /<script type="application\/ld\+json" id="sukartronics-jsonld">[\s\S]*?<\/script>/,
    `<script type="application/ld+json" id="sukartronics-jsonld">\n${jsonText}\n    </script>`
  );
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ and generates static pre-rendered HTML pages with exact
      // canonical tags, static body content, and per-page JSON-LD schemas for AI and search crawlers.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }

          const baseIndexPath = path.join(distDir, 'index.html');
          if (!fs.existsSync(baseIndexPath)) {
            return;
          }
          const rawBaseHtml = fs.readFileSync(baseIndexPath, 'utf-8');

          // Ensure dist/index.html uses the single-source-of-truth Home static SSR HTML & JSON-LD
          const enrichedHomeHtml = replaceJsonLd(
            replaceSsrMain(rawBaseHtml, renderStaticHomeMainHtml()),
            buildHomeSchemaGraph()
          );
          fs.writeFileSync(baseIndexPath, enrichedHomeHtml, 'utf-8');

          for (const route of STATIC_SEO_ROUTES) {
            const canonicalUrl = `${CANONICAL_ORIGIN}${route.path}`;
            const escapedTitle = escapeHtmlAttr(route.title);
            const escapedDesc = escapeHtmlAttr(route.description);

            let schemaGraph: Record<string, unknown>;
            if (route.kind === 'guide' && route.guideSlug) {
              const guide = ELECTRONICS_GUIDES.find((g) => g.slug === route.guideSlug);
              schemaGraph = guide ? buildGuideSchemaGraph(guide) : buildHomeSchemaGraph();
            } else if (route.kind !== 'guide') {
              schemaGraph = buildInfoPageSchemaGraph(
                route.kind,
                route.title,
                route.description,
                route.path
              );
            } else {
              schemaGraph = buildHomeSchemaGraph();
            }

            const staticMain = renderStaticRouteMainHtml(route.path);

            let routeHtml = enrichedHomeHtml
              .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapedTitle}</title>`)
              .replace(
                /<link rel="canonical" href="[^"]*"\s*\/>/,
                `<link rel="canonical" href="${canonicalUrl}" />`
              )
              .replace(
                /<meta property="og:url" content="[^"]*"\s*\/>/,
                `<meta property="og:url" content="${canonicalUrl}" />`
              )
              .replace(
                /<meta property="og:title" content="[^"]*"\s*\/>/,
                `<meta property="og:title" content="${escapedTitle}" />`
              )
              .replace(
                /<meta name="twitter:title" content="[^"]*"\s*\/>/,
                `<meta name="twitter:title" content="${escapedTitle}" />`
              )
              .replace(
                /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
                `<meta name="description" content="${escapedDesc}" />`
              )
              .replace(
                /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
                `<meta property="og:description" content="${escapedDesc}" />`
              )
              .replace(
                /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/,
                `<meta name="twitter:description" content="${escapedDesc}" />`
              );

            routeHtml = replaceJsonLd(routeHtml, schemaGraph);
            if (staticMain) {
              routeHtml = replaceSsrMain(routeHtml, staticMain);
            }

            const routeDir = path.join(distDir, route.path.replace(/^\/+/, ''));
            fs.mkdirSync(routeDir, {recursive: true});
            fs.writeFileSync(path.join(routeDir, 'index.html'), routeHtml, 'utf-8');
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
