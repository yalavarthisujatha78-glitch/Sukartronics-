import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

const CANONICAL_ORIGIN = 'https://sukartronics.ai.studio';

const STATIC_SEO_ROUTES: {path: string; title: string; description: string}[] = [
  {
    path: '/about',
    title: 'About Sukartronics — Browser Circuit Simulator & Electronics Workbench',
    description:
      'Learn about Sukartronics, our free browser-native microcontroller C++ circuit simulator, 1,100+ electronic component catalog, and hands-on electronics guides.',
  },
  {
    path: '/contact',
    title: 'Contact & Support — Sukartronics',
    description:
      'Report circuit simulator bugs, request new electronic components or ICs, and reach the Sukartronics support tracker.',
  },
  {
    path: '/privacy-policy',
    title: 'Privacy Policy — Sukartronics',
    description:
      'Read how Sukartronics keeps your circuits and Arduino C++ code stored locally in your browser without requiring user accounts.',
  },
  {
    path: '/terms',
    title: 'Terms of Service & Engineering Disclaimer — Sukartronics',
    description:
      'Terms of use and hardware safety disclaimer for the Sukartronics online circuit simulator, ERC checker, and Intel HEX firmware builder.',
  },
  {
    path: '/guide/solderless-breadboard-fundamentals',
    title: 'Solderless Breadboards & LED Resistor Sizing Guide — Sukartronics',
    description:
      'Complete guide to 170/400/830-tie solderless breadboard rails, terminal strips, Ohm’s Law LED series resistor calculation, and 1/4 W power ratings.',
  },
  {
    path: '/guide/ne555-timer-astable-monostable-formulas',
    title: 'NE555 Timer IC Astable & Monostable Formulas Guide — Sukartronics',
    description:
      'Interactive NE555 timer design guide with live R1, R2, and C sliders for astable frequency, duty cycle, and square-wave simulation.',
  },
  {
    path: '/guide/arduino-uno-atmega328p-gpio-pwm-adc',
    title: 'Arduino Uno & ATmega328P GPIO, PWM & 10-Bit ADC Guide — Sukartronics',
    description:
      'Practical ATmega328P hardware guide covering safe digital I/O current limits, hardware PWM pins, and 10-bit analog-to-digital voltage conversion.',
  },
  {
    path: '/guide/74hc595-shift-register-gpio-expansion',
    title: '74HC595 8-Bit Shift Register GPIO Expansion Guide — Sukartronics',
    description:
      'Interactive walkthrough of the 74HC595 serial-in parallel-out shift register with live DATA, CLOCK, and LATCH bit-shifting controls.',
  },
  {
    path: '/guide/decoupling-capacitors-pullups-logic-mosfets',
    title: 'Decoupling Capacitors, Pull-Ups & Logic-Level MOSFETs — Sukartronics',
    description:
      'Essential circuit reliability guide covering 100 nF VCC decoupling, floating input pull-downs, and logic-level MOSFET switching (IRLZ44N vs IRF540N).',
  },
  {
    path: '/guide/compiling-arduino-cpp-to-intel-hex-avrdude',
    title: 'Intel HEX Files, AVRDUDE Commands & AVR Fuse Bits Guide — Sukartronics',
    description:
      'Understand Intel HEX records, flash ATmega328P microcontrollers safely with AVRDUDE or Web Serial, and avoid locking out AVR fuse bits.',
  },
];

function escapeHtmlAttr(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ and generates static route HTML pages with exact canonical tags
      // so every URL in /sitemap.xml resolves with HTTP 200 on any static host.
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
          const baseHtml = fs.readFileSync(baseIndexPath, 'utf-8');

          for (const route of STATIC_SEO_ROUTES) {
            const canonicalUrl = `${CANONICAL_ORIGIN}${route.path}`;
            const escapedTitle = escapeHtmlAttr(route.title);
            const escapedDesc = escapeHtmlAttr(route.description);

            const routeHtml = baseHtml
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
