import { PinDefinition, PlacedComponent } from '../types/circuit';

export type BreadboardVariant = 'breadboard-tiny' | 'breadboard-mini' | 'breadboard-full';

export interface BreadboardGeometry {
  variant: BreadboardVariant;
  cols: number;
  hasPowerRails: boolean;
  pitchX: number;
  pitchY: number;
  startX: number;
  topRailPlusY: number;
  topRailMinusY: number;
  topStripStartY: number;
  botStripStartY: number;
  botRailPlusY: number;
  botRailMinusY: number;
  width: number;
  height: number;
}

export const BREADBOARD_GEOMETRIES: Record<BreadboardVariant, BreadboardGeometry> = {
  'breadboard-tiny': {
    variant: 'breadboard-tiny',
    cols: 10,
    hasPowerRails: false,
    pitchX: 16,
    pitchY: 12,
    startX: 26,
    topRailPlusY: 0,
    topRailMinusY: 0,
    topStripStartY: 16,
    botStripStartY: 88,
    botRailPlusY: 0,
    botRailMinusY: 0,
    width: 196,
    height: 152,
  },
  'breadboard-mini': {
    variant: 'breadboard-mini',
    cols: 15,
    hasPowerRails: true,
    pitchX: 16,
    pitchY: 12,
    startX: 28,
    topRailPlusY: 16,
    topRailMinusY: 28,
    topStripStartY: 50,
    botStripStartY: 122,
    botRailPlusY: 192,
    botRailMinusY: 204,
    width: 280,
    height: 222,
  },
  'breadboard-full': {
    variant: 'breadboard-full',
    cols: 26,
    hasPowerRails: true,
    pitchX: 16,
    pitchY: 12,
    startX: 28,
    topRailPlusY: 16,
    topRailMinusY: 28,
    topStripStartY: 50,
    botStripStartY: 122,
    botRailPlusY: 192,
    botRailMinusY: 204,
    width: 456,
    height: 222,
  },
};

export const TOP_ROWS = ['a', 'b', 'c', 'd', 'e'] as const;
export const BOT_ROWS = ['f', 'g', 'h', 'i', 'j'] as const;

export function isBreadboardType(type: string): type is BreadboardVariant {
  return type === 'breadboard-mini' || type === 'breadboard-full' || type === 'breadboard-tiny';
}

/**
 * Generates authentic breadboard socket pins:
 * - Top & Bottom +/- power rails (for mini & full)
 * - 5-hole vertical strips on top (rows a-e) and bottom (rows f-j) separated by center DIP ravine
 */
export function buildBreadboardPins(variant: BreadboardVariant): PinDefinition[] {
  const g = BREADBOARD_GEOMETRIES[variant];
  const pins: PinDefinition[] = [];

  if (g.hasPowerRails) {
    // Power rail sockets spaced cleanly along the board
    const railCount = variant === 'breadboard-full' ? 20 : 12;
    const usableW = (g.cols - 1) * g.pitchX;
    for (let i = 0; i < railCount; i++) {
      const rx = Math.round(g.startX + (i / (railCount - 1)) * usableW);
      pins.push({ id: `TP${i + 1}`, label: `Top + Rail (${i + 1})`, x: rx, y: g.topRailPlusY, role: 'power' });
      pins.push({ id: `TN${i + 1}`, label: `Top - Rail (${i + 1})`, x: rx, y: g.topRailMinusY, role: 'gnd' });
      pins.push({ id: `BP${i + 1}`, label: `Bot + Rail (${i + 1})`, x: rx, y: g.botRailPlusY, role: 'power' });
      pins.push({ id: `BN${i + 1}`, label: `Bot - Rail (${i + 1})`, x: rx, y: g.botRailMinusY, role: 'gnd' });
    }
  }

  for (let col = 1; col <= g.cols; col++) {
    const x = g.startX + (col - 1) * g.pitchX;
    TOP_ROWS.forEach((rowLetter, ri) => {
      pins.push({
        id: `${rowLetter}${col}`,
        label: `Row ${rowLetter.toUpperCase()} · Col ${col}`,
        x,
        y: g.topStripStartY + ri * g.pitchY,
        role: 'passive',
      });
    });
    BOT_ROWS.forEach((rowLetter, ri) => {
      pins.push({
        id: `${rowLetter}${col}`,
        label: `Row ${rowLetter.toUpperCase()} · Col ${col}`,
        x,
        y: g.botStripStartY + ri * g.pitchY,
        role: 'passive',
      });
    });
  }

  return pins;
}

/**
 * Returns the electrical net strip key for any breadboard pin ID.
 * All pins sharing the same returned strip key are internally wired together by copper spring clips!
 */
export function getBreadboardStripGroup(pinId: string, bridgeRails = false): string | null {
  if (pinId.startsWith('TP') || pinId.startsWith('P')) {
    return bridgeRails ? 'RAIL_PLUS' : 'TOP_PLUS';
  }
  if (pinId.startsWith('TN') || pinId.startsWith('N')) {
    return bridgeRails ? 'RAIL_MINUS' : 'TOP_MINUS';
  }
  if (pinId.startsWith('BP')) {
    return bridgeRails ? 'RAIL_PLUS' : 'BOT_PLUS';
  }
  if (pinId.startsWith('BN')) {
    return bridgeRails ? 'RAIL_MINUS' : 'BOT_MINUS';
  }

  // Legacy C1A/C1B pin IDs (backward compatibility for saved JSON projects)
  const legacyMatch = /^C(\d+)[AB]$/.exec(pinId);
  if (legacyMatch) {
    return `TOP_COL_${legacyMatch[1]}`;
  }

  const stripMatch = /^([a-j])(\d+)$/.exec(pinId);
  if (!stripMatch) return null;
  const row = stripMatch[1];
  const col = stripMatch[2];
  const isTopHalf = row >= 'a' && row <= 'e';
  return `${isTopHalf ? 'TOP' : 'BOT'}_COL_${col}`;
}

/**
 * Computes world coordinates of a pin on a component (accounting for 90-degree rotations).
 */
export function getLocalPinWorldPos(
  comp: PlacedComponent,
  width: number,
  height: number,
  pinX: number,
  pinY: number
): { x: number; y: number } {
  const cx = width / 2;
  const cy = height / 2;
  const rad = ((comp.rotation || 0) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = pinX - cx;
  const dy = pinY - cy;
  return {
    x: comp.x + cx + (dx * cos - dy * sin),
    y: comp.y + cy + (dx * sin + dy * cos),
  };
}
