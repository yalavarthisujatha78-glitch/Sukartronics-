import { ComponentDefinition, ComponentValueSpec } from '../types/circuit';

/**
 * Formats an ohmic value cleanly (e.g., 220 -> "220Ω", 4700 -> "4.7kΩ", 1000000 -> "1MΩ").
 */
export function formatOhms(ohms: number): string {
  if (!Number.isFinite(ohms) || ohms <= 0) return '0Ω';
  if (ohms >= 1_000_000) {
    const val = +(ohms / 1_000_000).toFixed(2);
    return `${val}MΩ`;
  }
  if (ohms >= 1000) {
    const val = +(ohms / 1000).toFixed(2);
    return `${val}kΩ`;
  }
  return `${+ohms.toFixed(1)}Ω`;
}

/**
 * Resolves the editable primary value specification for ANY of the 200 components
 * so selecting any part always exposes an intuitive Custom Value editor.
 */
export function getComponentValueSpec(def: ComponentDefinition): ComponentValueSpec {
  if (def.valueSpec) return def.valueSpec;

  const t = def.type;
  if (t === 'resistor' || t.includes('resistor') || t.includes('thermistor') || t.includes('varistor')) {
    return {
      propKey: 'ohms',
      label: 'Resistance',
      inputType: 'number',
      unit: 'Ω',
      min: 1,
      max: 10_000_000,
      step: 10,
      presets: [100, 220, 330, 470, 1000, 4700, 10000, 47000, 100000],
      placeholder: 'e.g. 4700',
    };
  }
  if (t === 'capacitor-ceramic') {
    return {
      propKey: 'capacitance',
      label: 'Capacitance',
      inputType: 'number',
      unit: 'nF',
      units: ['pF', 'nF', 'µF'],
      unitPropKey: 'unit',
      min: 1,
      max: 10000,
      step: 1,
      presets: [10, 22, 47, 100, 220, 470],
    };
  }
  if (t === 'capacitor-electrolytic' || t === 'cap-tantalum') {
    return {
      propKey: 'capacitance',
      label: 'Capacitance',
      inputType: 'number',
      unit: 'µF',
      units: ['µF', 'mF', 'F'],
      unitPropKey: 'unit',
      min: 1,
      max: 100000,
      step: 1,
      presets: [1, 4.7, 10, 22, 47, 100, 220, 470, 1000],
    };
  }
  if (t === 'cap-film') {
    return {
      propKey: 'capacitance',
      label: 'Capacitance',
      inputType: 'number',
      unit: 'nF',
      units: ['nF', 'µF'],
      unitPropKey: 'unit',
      min: 1,
      max: 10000,
      step: 1,
      presets: [10, 22, 47, 100, 220, 470, 1000],
    };
  }
  if (t === 'cap-super') {
    return {
      propKey: 'capacitance',
      label: 'Capacitance',
      inputType: 'number',
      unit: 'F',
      units: ['mF', 'F'],
      unitPropKey: 'unit',
      min: 0.1,
      max: 100,
      step: 0.1,
      presets: [0.22, 0.47, 1, 2.7, 5, 10],
    };
  }
  if (t === 'inductor') {
    return {
      propKey: 'inductance',
      label: 'Inductance',
      inputType: 'number',
      unit: 'µH',
      units: ['nH', 'µH', 'mH', 'H'],
      unitPropKey: 'unit',
      min: 0.1,
      max: 10000,
      step: 1,
      presets: [1, 10, 22, 47, 100, 220, 470, 1000],
    };
  }
  if (t === 'crystal-16mhz') {
    return {
      propKey: 'frequencyMHz',
      label: 'Frequency',
      inputType: 'number',
      unit: 'MHz',
      min: 0.032,
      max: 200,
      step: 0.5,
      presets: [4, 8, 12, 16, 20, 25],
    };
  }
  if (t === 'power-5v' || t === 'battery-9v' || t.startsWith('reg-')) {
    return {
      propKey: 'voltage',
      label: 'Voltage',
      inputType: 'number',
      unit: 'V',
      min: 0.8,
      max: 60,
      step: 0.1,
      presets: [3.3, 5, 9, 12, 24],
    };
  }
  if (t === 'diode-zener') {
    return {
      propKey: 'zenerV',
      label: 'Zener Vz',
      inputType: 'number',
      unit: 'V',
      min: 1.8,
      max: 51,
      step: 0.1,
      presets: [3.3, 5.1, 9.1, 12],
    };
  }
  if (t === 'led' || t === 'rgb-led') {
    return {
      propKey: 'forwardV',
      label: 'Forward Vf',
      inputType: 'number',
      unit: 'V',
      min: 1.2,
      max: 5,
      step: 0.1,
      presets: [1.8, 2.0, 2.2, 3.2],
    };
  }
  if (t === 'potentiometer') {
    return {
      propKey: 'maxOhms',
      label: 'Pot Value',
      inputType: 'number',
      unit: 'Ω',
      min: 100,
      max: 1_000_000,
      step: 100,
      presets: [1000, 4700, 10000, 47000, 100000],
    };
  }
  if (t === 'ic-ne555') {
    return {
      propKey: 'freqHz',
      label: 'Osc Freq',
      inputType: 'number',
      unit: 'Hz',
      min: 0.2,
      max: 100000,
      step: 0.5,
      presets: [1, 2, 5, 10, 100],
    };
  }
  if (def.isMicrocontroller) {
    return {
      propKey: 'clockMHz',
      label: 'Clock',
      inputType: 'number',
      unit: 'MHz',
      min: 1,
      max: 600,
      step: 1,
    };
  }
  if (def.category === 'displays' || def.category === 'comms') {
    return {
      propKey: 'customValue',
      label: 'Address / Value',
      inputType: 'text',
      placeholder: 'e.g. 0x3C or 115200',
    };
  }
  if (def.category === 'power') {
    return {
      propKey: 'customValue',
      label: 'Rating / Value',
      inputType: 'text',
      placeholder: 'e.g. 5V 2A',
    };
  }
  return {
    propKey: 'customValue',
    label: 'Custom Value',
    inputType: 'text',
    placeholder: def.partNumber || 'Enter value',
  };
}

/**
 * Returns a crisp display string for a component's live custom value to show on the canvas
 * when the user edits a value (or for parts whose value should be visibly stamped on the body).
 */
export function getDisplayedComponentValue(
  def: ComponentDefinition,
  props: Record<string, string | number | boolean> = {}
): string | null {
  const customLabel = typeof props.customLabel === 'string' && props.customLabel.trim() ? props.customLabel.trim() : null;
  if (customLabel) return customLabel;

  const spec = getComponentValueSpec(def);
  const raw = props[spec.propKey];
  if (raw === undefined || raw === null || raw === '') return null;

  if (spec.propKey === 'ohms' || spec.propKey === 'maxOhms') {
    return formatOhms(Number(raw));
  }
  const unit =
    (spec.unitPropKey && typeof props[spec.unitPropKey] === 'string'
      ? String(props[spec.unitPropKey])
      : spec.unit) || '';

  return `${raw}${unit}`;
}
