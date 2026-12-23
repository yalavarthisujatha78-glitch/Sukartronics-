import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {ELECTRONICS_GUIDES} from './src/data/educationalContent';
import {
  buildCompareSchemaGraph,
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
  kind: 'about' | 'contact' | 'privacy' | 'terms' | 'compare' | 'guide';
  guideSlug?: string;
}

const STATIC_SEO_ROUTES: StaticSeoRoute[] = [
  {
    path: '/compare',
    kind: 'compare',
    title: 'Sukartronics vs Tinkercad, Wokwi & Falstad — Compare',
    description:
      'Compare Sukartronics vs Tinkercad Circuits, Wokwi, and Falstad across breadboards, live ERC, Arduino C++, Intel HEX export, BOM, and no-login privacy.',
  },
  {
    path: '/about',
    kind: 'about',
    title: 'About Sukartronics — Online Circuit Simulator',
    description:
      'Learn about Sukartronics, a free browser-native Arduino C++ circuit simulator with 1,100+ electronic parts, live ERC, and practical engineering guides.',
  },
  {
    path: '/contact',
    kind: 'contact',
    title: 'Contact & Support — Sukartronics',
    description:
      'Report circuit simulator bugs, request new microcontrollers or ICs for the catalog, and reach the Sukartronics support tracker anytime.',
  },
  {
    path: '/privacy-policy',
    kind: 'privacy',
    title: 'Privacy Policy & Local Storage — Sukartronics',
    description:
      'Read how Sukartronics stores your circuits and Arduino C++ code locally in your browser without user accounts, plus ad cookie controls.',
  },
  {
    path: '/terms',
    kind: 'terms',
    title: 'Terms of Service & Disclaimer — Sukartronics',
    description:
      'Review the Terms of Service and hardware safety disclaimer for the Sukartronics online circuit simulator, ERC checker, and Intel HEX firmware builder.',
  },
  {
    path: '/guide/solderless-breadboard-fundamentals',
    kind: 'guide',
    guideSlug: 'solderless-breadboard-fundamentals',
    title: 'Breadboard & LED Resistor Guide — Sukartronics',
    description:
      'Learn how 170, 400, and 830-tie solderless breadboard rows wire across the center trench and size LED resistors with R = (Vs − Vf) / I safely.',
  },
  {
    path: '/guide/ne555-timer-astable-monostable-formulas',
    kind: 'guide',
    guideSlug: 'ne555-timer-astable-monostable-formulas',
    title: 'NE555 Timer Formulas & Pinout Guide — Sukartronics',
    description:
      'Calculate NE555 astable frequency f = 1.44 / ((R1 + 2R2) × C), duty cycle, and monostable timing with pinout tables and a 10 nF CTRL bypass guide.',
  },
  {
    path: '/guide/arduino-uno-atmega328p-gpio-pwm-adc',
    kind: 'guide',
    guideSlug: 'arduino-uno-atmega328p-gpio-pwm-adc',
    title: 'Arduino Uno GPIO, PWM & ADC Guide — Sukartronics',
    description:
      'Master ATmega328P pin limits (20 mA), INPUT_PULLUP buttons, 10-bit ADC readings (0–1023), and Timer0/1/2 PWM channels on Arduino Uno.',
  },
  {
    path: '/guide/74hc595-shift-register-gpio-expansion',
    kind: 'guide',
    guideSlug: '74hc595-shift-register-gpio-expansion',
    title: '74HC595 Shift Register Wiring Guide — Sukartronics',
    description:
      'Expand 3 Arduino pins (DS, SHCP, STCP) into 8 outputs using a 74HC595 shift register, MR/OE wiring rules, 100 nF decoupling, and 70 mA limits.',
  },
  {
    path: '/guide/decoupling-capacitors-pullups-logic-mosfets',
    kind: 'guide',
    guideSlug: 'decoupling-capacitors-pullups-logic-mosfets',
    title: 'Decoupling, Pull-Ups & MOSFET Guide — Sukartronics',
    description:
      'Prevent resets and overheating with 100 nF IC decoupling caps, 4.7 kΩ I2C pull-ups, logic-level MOSFET 10 kΩ gate pull-downs, and flyback diodes.',
  },
  {
    path: '/guide/compiling-arduino-cpp-to-intel-hex-avrdude',
    kind: 'guide',
    guideSlug: 'compiling-arduino-cpp-to-intel-hex-avrdude',
    title: 'Intel HEX & AVRDUDE Flashing Guide — Sukartronics',
    description:
      'Understand Intel HEX-86 records, track ATmega328P Flash/SRAM budgets, and flash Arduino firmware using AVRDUDE CLI commands or Web Serial.',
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
            } else if (route.kind === 'compare') {
              schemaGraph = buildCompareSchemaGraph(route.title, route.description);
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
