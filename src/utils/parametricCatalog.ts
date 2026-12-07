import { COMPONENTS_CATALOG } from '../data/componentsCatalog';
import { ComponentCategory, ComponentDefinition } from '../types/circuit';

export type SimulationCapability = 'MCU' | 'Digital Logic' | 'Analog/Mixed';

export interface ParametricCatalogItem {
  comp: ComponentDefinition;
  capability: SimulationCapability;
  parametricHint?: string;
  searchAliases: string;
  normalizedPart: string;
  haystack: string;
}

const FIXED_DUPLICATE_PASSIVE_PATTERNS: RegExp[] = [
  /^res-\d/,
  /^res-pw-/,
  /^smd-r0805-/,
  /^cap-cer-/,
  /^smd-c0805-/,
  /^cap-elec-/,
  /^cap-tant-/,
  /^cap-film-/,
  /^cap-super-/,
  /^ind-/,
  /^xtal-/,
  /^inp-pot-(1k|5k|20k|50k|100k|250k|500k|1m)$/,
  /^led-5mm-/,
];

const PARAMETRIC_META: Record<string, { hint: string; aliases: string }> = {
  resistor: {
    hint: 'Parametric · E12 Ω & 0.25W–5W rating',
    aliases: '10 22 47 100 150 220 330 470 680 1k 2.2k 3.3k 4.7k 10k 22k 47k 100k 1m axial smd 0805 power resistor 1/4w 1w 2w 5w e12',
  },
  'capacitor-ceramic': {
    hint: 'Parametric · pF/nF/µF & voltage rating',
    aliases: '10pf 22pf 100pf 1nf 10nf 100nf 0.1uf 104 103 102 decoupling bypass mlcc smd 0805 ceramic capacitor',
  },
  'capacitor-electrolytic': {
    hint: 'Parametric · µF–mF & 16V–100V rating',
    aliases: '1uf 4.7uf 10uf 22uf 47uf 100uf 220uf 470uf 1000uf 2200uf bulk filter electrolytic capacitor',
  },
  'cap-film': {
    hint: 'Parametric · nF/µF & 100V–630V film cap',
    aliases: '10nf 22nf 47nf 100nf 220nf 330nf 470nf 680nf 1uf 2.2uf 3.3uf 4.7uf polypropylene polyester film capacitor 100v 250v 400v 630v',
  },
  'cap-tantalum': {
    hint: 'Parametric · µF & 16V–50V tantalum cap',
    aliases: '1uf 2.2uf 4.7uf 10uf 22uf 47uf 100uf tantalum polarized capacitor',
  },
  'cap-super': {
    hint: 'Parametric · 0.22F–25F supercapacitor',
    aliases: '0.22f 0.47f 1f 1.5f 2.7f 5f 10f 25f edlc backup supercapacitor',
  },
  inductor: {
    hint: 'Parametric · nH/µH/mH/H value',
    aliases: '1uh 2.2uh 4.7uh 10uh 22uh 47uh 100uh 220uh 470uh 1mh 10mh choke coil inductor',
  },
  potentiometer: {
    hint: 'Parametric · 1kΩ–1MΩ rotary + live dial',
    aliases: '1k 5k 10k 20k 50k 100k 250k 500k 1m trimmer linear rotary pot potentiometer',
  },
  led: {
    hint: 'Parametric · 6 colors & editable Vf',
    aliases: 'red green blue yellow amber white teal 5mm diode indicator light emitting diode led',
  },
  'crystal-16mhz': {
    hint: 'Parametric · 32.768kHz–50MHz crystal',
    aliases: '32.768khz 4mhz 8mhz 12mhz 16mhz 20mhz 25mhz 48mhz quartz oscillator clock crystal xtal',
  },
};

export function isDuplicateFixedPassive(def: ComponentDefinition): boolean {
  return FIXED_DUPLICATE_PASSIVE_PATTERNS.some((re) => re.test(def.type));
}

export function getSimulationCapability(def: ComponentDefinition): SimulationCapability {
  if (def.isMicrocontroller || def.category === 'boards') {
    return 'MCU';
  }

  const t = def.type.toLowerCase();
  const pn = (def.partNumber || '').toLowerCase();

  if (
    t.startsWith('ic-74') ||
    t.startsWith('ic-cd40') ||
    t.startsWith('ic-mcp23') ||
    t.startsWith('ic-pcf8574') ||
    pn.startsWith('74hc') ||
    pn.startsWith('74ls') ||
    pn.startsWith('cd40') ||
    t === 'pushbutton' ||
    t.includes('switch') ||
    t.includes('keypad') ||
    t === 'led' ||
    t === 'rgb-led' ||
    t === 'led-bar-graph' ||
    t.includes('matrix') ||
    def.category === 'displays' ||
    def.category === 'comms'
  ) {
    return 'Digital Logic';
  }

  return 'Analog/Mixed';
}

export const PARAMETRIC_CATALOG: ParametricCatalogItem[] = COMPONENTS_CATALOG.filter(
  (comp) => !isDuplicateFixedPassive(comp)
).map((comp) => {
  const capability = getSimulationCapability(comp);
  const meta = PARAMETRIC_META[comp.type];
  const normalizedPart = (comp.partNumber || comp.shortName || '').toLowerCase().trim();
  const searchAliases = meta?.aliases ?? '';
  const haystack = [
    comp.name,
    comp.shortName,
    comp.partNumber ?? '',
    comp.packageCode ?? '',
    comp.description,
    comp.category,
    capability,
    comp.mcuSpec?.chip ?? '',
    comp.mcuSpec?.architecture ?? '',
    ...comp.tags,
    searchAliases,
  ]
    .join(' ')
    .toLowerCase();

  return {
    comp,
    capability,
    parametricHint: meta?.hint,
    searchAliases,
    normalizedPart,
    haystack,
  };
});

export function searchParametricCatalog(params: {
  query: string;
  category: 'all' | ComponentCategory;
  capability: 'all' | SimulationCapability;
}): ParametricCatalogItem[] {
  const q = params.query.trim().toLowerCase();
  const tokens = q ? q.split(/\s+/).filter(Boolean) : [];

  const matched: { item: ParametricCatalogItem; score: number }[] = [];

  for (const item of PARAMETRIC_CATALOG) {
    if (params.category !== 'all' && item.comp.category !== params.category) {
      continue;
    }
    if (params.capability !== 'all' && item.capability !== params.capability) {
      continue;
    }
    if (tokens.length > 0 && !tokens.every((t) => item.haystack.includes(t))) {
      continue;
    }

    let score = 0;
    if (q) {
      const part = item.normalizedPart;
      const chip = (item.comp.mcuSpec?.chip || '').toLowerCase();
      const name = item.comp.name.toLowerCase();
      if (part === q || chip === q) score += 100;
      else if (part.startsWith(q) || chip.startsWith(q)) score += 60;
      else if (part.includes(q) || chip.includes(q)) score += 40;
      if (name.startsWith(q)) score += 30;
      else if (name.includes(q)) score += 15;
      if (item.parametricHint) score += 10;
    }

    matched.push({ item, score });
  }

  if (q) {
    matched.sort((a, b) => b.score - a.score);
  }

  return matched.map((m) => m.item);
}
