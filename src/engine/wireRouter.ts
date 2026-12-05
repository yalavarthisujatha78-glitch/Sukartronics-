import { COMPONENT_MAP } from '../data/componentsCatalog';
import { PlacedComponent, WireConnection } from '../types/circuit';
import { isBreadboardType } from '../utils/breadboard';

export interface PinWorldGeom {
  x: number;
  y: number;
  nx: number; // outward unit vector X after rotation (-1, 0, 1)
  ny: number; // outward unit vector Y after rotation (-1, 0, 1)
}

export interface WorldRect {
  compId: string;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface RoutedWireResult {
  id: string;
  path: string;
  g1: PinWorldGeom;
  g2: PinWorldGeom;
}

const GRID_STEP = 16;
const OBSTACLE_PADDING = 12;
const BOUNDARY_MARGIN = 128;
const MAX_GRID_DIM = 120;
const OBSTACLE_PENALTY = 180;
const WIRE_CONGESTION_PENALTY = 5;
const TURN_PENALTY = 2.6;

/**
 * Computes exact world-space bounding rectangle of a placed component,
 * accounting for 90-degree rotations around the component center.
 */
export function getComponentWorldRect(comp: PlacedComponent, padding = 0): WorldRect | null {
  const def = COMPONENT_MAP[comp.type];
  if (!def) return null;

  const rot = (((comp.rotation || 0) % 360) + 360) % 360;
  const swapped = rot === 90 || rot === 270;
  const w = swapped ? def.height : def.width;
  const h = swapped ? def.width : def.height;
  const cx = comp.x + def.width / 2;
  const cy = comp.y + def.height / 2;

  return {
    compId: comp.id,
    minX: cx - w / 2 - padding,
    minY: cy - h / 2 - padding,
    maxX: cx + w / 2 + padding,
    maxY: cy + h / 2 + padding,
  };
}

/**
 * Computes exact world coordinates AND outward perpendicular pin exit normal
 * so orthogonal PCB traces exit cleanly from top, bottom, left, or right edges.
 */
export function getPinWorldGeometry(comp: PlacedComponent, pinId: string): PinWorldGeom | null {
  const def = COMPONENT_MAP[comp.type];
  if (!def) return null;
  const pin = def.pins.find((p) => p.id === pinId);
  if (!pin) return null;

  const dTop = pin.y;
  const dBottom = def.height - pin.y;
  const dLeft = pin.x;
  const dRight = def.width - pin.x;
  const minD = Math.min(dTop, dBottom, dLeft, dRight);

  let lnx = 0;
  let lny = -1;
  if (minD === dTop) {
    lnx = 0;
    lny = -1;
  } else if (minD === dBottom) {
    lnx = 0;
    lny = 1;
  } else if (minD === dLeft) {
    lnx = -1;
    lny = 0;
  } else {
    lnx = 1;
    lny = 0;
  }

  const cx = def.width / 2;
  const cy = def.height / 2;
  const rad = ((comp.rotation || 0) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const dx = pin.x - cx;
  const dy = pin.y - cy;
  const rx = dx * cos - dy * sin;
  const ry = dx * sin + dy * cos;

  const rnx = Math.round(lnx * cos - lny * sin);
  const rny = Math.round(lnx * sin + lny * cos);

  return {
    x: comp.x + cx + rx,
    y: comp.y + cy + ry,
    nx: rnx,
    ny: rny,
  };
}

/**
 * Computes an exit port point safely outside the source component's padded obstacle box
 * along the pin's outward normal, with subtle stagger for adjacent bus lanes.
 */
function getClearExitPort(
  geom: PinWorldGeom,
  ownRect: WorldRect | null,
  laneStagger: number
): { x: number; y: number } {
  const baseStub = 14 + laneStagger;
  if (!ownRect) {
    return {
      x: geom.x + geom.nx * baseStub,
      y: geom.y + geom.ny * baseStub,
    };
  }

  if (geom.nx === 1) {
    return { x: Math.max(geom.x + baseStub, ownRect.maxX + 8 + laneStagger), y: geom.y };
  }
  if (geom.nx === -1) {
    return { x: Math.min(geom.x - baseStub, ownRect.minX - 8 - laneStagger), y: geom.y };
  }
  if (geom.ny === 1) {
    return { x: geom.x, y: Math.max(geom.y + baseStub, ownRect.maxY + 8 + laneStagger) };
  }
  return { x: geom.x, y: Math.min(geom.y - baseStub, ownRect.minY - 8 - laneStagger) };
}

/**
 * Converts a polyline of orthogonal points into a crisp SVG path with smooth
 * rounded 90-degree precision PCB bends.
 */
export function pointsToRoundedOrthoPath(
  rawPoints: { x: number; y: number }[],
  cornerRadius = 7
): string {
  const pts: { x: number; y: number }[] = [];
  for (const p of rawPoints) {
    const prev = pts[pts.length - 1];
    if (!prev || Math.hypot(p.x - prev.x, p.y - prev.y) > 0.5) {
      pts.push(p);
    }
  }

  // Collapse redundant collinear vertices
  const clean: { x: number; y: number }[] = [];
  for (let i = 0; i < pts.length; i++) {
    if (i === 0 || i === pts.length - 1) {
      clean.push(pts[i]);
      continue;
    }
    const a = clean[clean.length - 1];
    const b = pts[i];
    const c = pts[i + 1];
    const sameX = Math.abs(a.x - b.x) < 0.75 && Math.abs(b.x - c.x) < 0.75;
    const sameY = Math.abs(a.y - b.y) < 0.75 && Math.abs(b.y - c.y) < 0.75;
    if (!sameX && !sameY) {
      clean.push(b);
    }
  }

  if (clean.length === 0) return '';
  if (clean.length === 1) return `M ${clean[0].x.toFixed(1)} ${clean[0].y.toFixed(1)}`;
  if (clean.length === 2) {
    return `M ${clean[0].x.toFixed(1)} ${clean[0].y.toFixed(1)} L ${clean[1].x.toFixed(1)} ${clean[1].y.toFixed(1)}`;
  }

  let d = `M ${clean[0].x.toFixed(1)} ${clean[0].y.toFixed(1)}`;
  for (let i = 1; i < clean.length - 1; i++) {
    const prev = clean[i - 1];
    const curr = clean[i];
    const next = clean[i + 1];

    const v1x = prev.x - curr.x;
    const v1y = prev.y - curr.y;
    const len1 = Math.hypot(v1x, v1y);

    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;
    const len2 = Math.hypot(v2x, v2y);

    const r = Math.min(cornerRadius, len1 / 2, len2 / 2);
    if (r < 0.5) {
      d += ` L ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`;
      continue;
    }

    const startX = curr.x + (v1x / len1) * r;
    const startY = curr.y + (v1y / len1) * r;
    const endX = curr.x + (v2x / len2) * r;
    const endY = curr.y + (v2y / len2) * r;

    d += ` L ${startX.toFixed(1)} ${startY.toFixed(1)} Q ${curr.x.toFixed(1)} ${curr.y.toFixed(1)} ${endX.toFixed(1)} ${endY.toFixed(1)}`;
  }

  const last = clean[clean.length - 1];
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  return d;
}

/**
 * Ensures any step between two non-axis-aligned points uses a clean 90-degree knee.
 */
function pushOrthogonalLink(
  out: { x: number; y: number }[],
  from: { x: number; y: number },
  to: { x: number; y: number },
  horizontalFirst: boolean
) {
  if (Math.abs(from.x - to.x) > 0.5 && Math.abs(from.y - to.y) > 0.5) {
    if (horizontalFirst) {
      out.push({ x: to.x, y: from.y });
    } else {
      out.push({ x: from.x, y: to.y });
    }
  }
  out.push(to);
}

/**
 * Compact binary min-heap for fast orthogonal A* search.
 */
class MinHeap {
  private nodes: { idx: number; f: number }[] = [];

  get size() {
    return this.nodes.length;
  }

  push(idx: number, f: number) {
    this.nodes.push({ idx, f });
    let i = this.nodes.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.nodes[parent].f <= this.nodes[i].f) break;
      const tmp = this.nodes[parent];
      this.nodes[parent] = this.nodes[i];
      this.nodes[i] = tmp;
      i = parent;
    }
  }

  pop(): number {
    const top = this.nodes[0].idx;
    const last = this.nodes.pop()!;
    if (this.nodes.length > 0) {
      this.nodes[0] = last;
      let i = 0;
      const n = this.nodes.length;
      while (true) {
        let smallest = i;
        const left = (i << 1) + 1;
        const right = left + 1;
        if (left < n && this.nodes[left].f < this.nodes[smallest].f) smallest = left;
        if (right < n && this.nodes[right].f < this.nodes[smallest].f) smallest = right;
        if (smallest === i) break;
        const tmp = this.nodes[i];
        this.nodes[i] = this.nodes[smallest];
        this.nodes[smallest] = tmp;
        i = smallest;
      }
    }
    return top;
  }
}

const DIRS: readonly [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

/**
 * Routes all circuit wires using an obstacle-avoiding orthogonal PCB A* router.
 * - Every placed component's rotated footprint + clearance margin acts as an obstacle,
 *   so wires cleanly detour around microcontrollers, DIP ICs, displays, and passives.
 * - Previously routed wires apply a mild congestion cost so parallel traces spread
 *   into neat schematic bus lanes instead of overlapping identically.
 */
export function routeAllWires(
  components: PlacedComponent[],
  wires: WireConnection[]
): Record<string, RoutedWireResult> {
  const results: Record<string, RoutedWireResult> = {};
  if (wires.length === 0) return results;

  const compMap = new Map<string, PlacedComponent>();
  const paddedRects = new Map<string, WorldRect>();

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const comp of components) {
    compMap.set(comp.id, comp);
    const rect = getComponentWorldRect(comp, OBSTACLE_PADDING);
    if (rect) {
      paddedRects.set(comp.id, rect);
      minX = Math.min(minX, rect.minX);
      minY = Math.min(minY, rect.minY);
      maxX = Math.max(maxX, rect.maxX);
      maxY = Math.max(maxY, rect.maxY);
    }
  }

  if (!Number.isFinite(minX)) return results;

  // Expand routing arena with breathing room so wires can always wrap around outer edges
  const originX = Math.floor((minX - BOUNDARY_MARGIN) / GRID_STEP) * GRID_STEP;
  const originY = Math.floor((minY - BOUNDARY_MARGIN) / GRID_STEP) * GRID_STEP;
  const spanX = maxX + BOUNDARY_MARGIN - originX;
  const spanY = maxY + BOUNDARY_MARGIN - originY;

  const step = Math.max(
    GRID_STEP,
    Math.ceil(Math.max(spanX, spanY) / MAX_GRID_DIM / 4) * 4
  );

  const cols = Math.min(MAX_GRID_DIM + 4, Math.max(12, Math.ceil(spanX / step) + 1));
  const rows = Math.min(MAX_GRID_DIM + 4, Math.max(12, Math.ceil(spanY / step) + 1));
  const totalCells = cols * rows;

  // Build obstacle grid (1 = inside a non-breadboard component's padded bounding box)
  const obstacleGrid = new Uint8Array(totalCells);
  for (const rect of paddedRects.values()) {
    const owner = compMap.get(rect.compId);
    if (owner && isBreadboardType(owner.type)) continue;

    const c0 = Math.max(0, Math.floor((rect.minX - originX) / step));
    const c1 = Math.min(cols - 1, Math.ceil((rect.maxX - originX) / step));
    const r0 = Math.max(0, Math.floor((rect.minY - originY) / step));
    const r1 = Math.min(rows - 1, Math.ceil((rect.maxY - originY) / step));

    for (let r = r0; r <= r1; r++) {
      const wy = originY + r * step;
      if (wy < rect.minY || wy > rect.maxY) continue;
      for (let c = c0; c <= c1; c++) {
        const wx = originX + c * step;
        if (wx >= rect.minX && wx <= rect.maxX) {
          obstacleGrid[r * cols + c] = 1;
        }
      }
    }
  }

  // Track cells used by previously routed traces to gently spread parallel buses
  const wireUsage = new Uint8Array(totalCells);

  // Reusable typed arrays for zero-GC A* execution across all wires
  const gScore = new Float32Array(totalCells);
  const cameFrom = new Int32Array(totalCells);
  const cameDir = new Int8Array(totalCells);
  const closed = new Uint8Array(totalCells);

  const toGrid = (wx: number, wy: number) => ({
    c: Math.max(0, Math.min(cols - 1, Math.round((wx - originX) / step))),
    r: Math.max(0, Math.min(rows - 1, Math.round((wy - originY) / step))),
  });

  // Track how many wires exit the same side of each component to subtly stagger exit stubs
  const exitCounters = new Map<string, number>();

  for (const wire of wires) {
    const fromComp = compMap.get(wire.fromComponentId);
    const toComp = compMap.get(wire.toComponentId);
    if (!fromComp || !toComp) continue;

    const g1 = getPinWorldGeometry(fromComp, wire.fromPinId);
    const g2 = getPinWorldGeometry(toComp, wire.toPinId);
    if (!g1 || !g2) continue;

    const key1 = `${fromComp.id}:${g1.nx}:${g1.ny}`;
    const key2 = `${toComp.id}:${g2.nx}:${g2.ny}`;
    const c1Count = exitCounters.get(key1) ?? 0;
    const c2Count = exitCounters.get(key2) ?? 0;
    exitCounters.set(key1, c1Count + 1);
    exitCounters.set(key2, c2Count + 1);

    const stagger1 = (c1Count % 3) * 6;
    const stagger2 = (c2Count % 3) * 6;

    const port1 = isBreadboardType(fromComp.type)
      ? { x: g1.x, y: g1.y }
      : getClearExitPort(g1, paddedRects.get(fromComp.id) ?? null, stagger1);
    const port2 = isBreadboardType(toComp.type)
      ? { x: g2.x, y: g2.y }
      : getClearExitPort(g2, paddedRects.get(toComp.id) ?? null, stagger2);

    const startCell = toGrid(port1.x, port1.y);
    const goalCell = toGrid(port2.x, port2.y);

    const startIdx = startCell.r * cols + startCell.c;
    const goalIdx = goalCell.r * cols + goalCell.c;

    // Reset A* scratch buffers
    gScore.fill(Infinity);
    cameFrom.fill(-1);
    cameDir.fill(-1);
    closed.fill(0);

    const heap = new MinHeap();
    gScore[startIdx] = 0;
    const startH = Math.abs(goalCell.c - startCell.c) + Math.abs(goalCell.r - startCell.r);
    heap.push(startIdx, startH);

    // Preferred initial travel direction matches pin exit normal
    const initDir =
      g1.nx === 1 ? 0 : g1.nx === -1 ? 1 : g1.ny === 1 ? 2 : 3;

    let found = false;
    while (heap.size > 0) {
      const curr = heap.pop();
      if (closed[curr]) continue;
      if (curr === goalIdx) {
        found = true;
        break;
      }
      closed[curr] = 1;

      const cr = Math.floor(curr / cols);
      const cc = curr - cr * cols;
      const prevDir = curr === startIdx ? initDir : cameDir[curr];
      const baseG = gScore[curr];

      for (let d = 0; d < 4; d++) {
        const nc = cc + DIRS[d][0];
        const nr = cr + DIRS[d][1];
        if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;

        const nextIdx = nr * cols + nc;
        if (closed[nextIdx]) continue;

        let stepCost = 1;
        if (prevDir !== -1 && prevDir !== d) {
          stepCost += TURN_PENALTY;
        }
        // Heavy obstacle penalty forces the path cleanly AROUND all component boxes
        if (nextIdx !== goalIdx && obstacleGrid[nextIdx] === 1) {
          stepCost += OBSTACLE_PENALTY;
        }
        // Mild bus-spreading penalty discourages wires stacking identically
        if (wireUsage[nextIdx] > 0) {
          stepCost += WIRE_CONGESTION_PENALTY * Math.min(wireUsage[nextIdx], 4);
        }

        const tentativeG = baseG + stepCost;
        if (tentativeG < gScore[nextIdx]) {
          gScore[nextIdx] = tentativeG;
          cameFrom[nextIdx] = curr;
          cameDir[nextIdx] = d;
          const h = Math.abs(goalCell.c - nc) + Math.abs(goalCell.r - nr);
          heap.push(nextIdx, tentativeG + h);
        }
      }
    }

    const waypoints: { x: number; y: number }[] = [{ x: g1.x, y: g1.y }, port1];

    if (found) {
      const cellPath: number[] = [];
      let trace = goalIdx;
      while (trace !== -1) {
        cellPath.push(trace);
        if (trace === startIdx) break;
        trace = cameFrom[trace];
      }
      cellPath.reverse();

      // Mark grid cells for bus spreading on subsequent wires
      for (let i = 1; i < cellPath.length - 1; i++) {
        if (wireUsage[cellPath[i]] < 12) {
          wireUsage[cellPath[i]] += 1;
        }
      }

      // Extract corner vertices from grid path
      const gridPoints: { x: number; y: number }[] = [];
      for (let i = 0; i < cellPath.length; i++) {
        const idx = cellPath[i];
        const r = Math.floor(idx / cols);
        const c = idx - r * cols;
        gridPoints.push({ x: originX + c * step, y: originY + r * step });
      }

      if (gridPoints.length > 0) {
        // Connect port1 orthogonally into first grid point along pin exit axis
        pushOrthogonalLink(waypoints, port1, gridPoints[0], Math.abs(g1.nx) > 0);
        for (let i = 1; i < gridPoints.length; i++) {
          waypoints.push(gridPoints[i]);
        }
        // Connect last grid point orthogonally into port2 respecting pin 2 entry axis
        const lastGrid = gridPoints[gridPoints.length - 1];
        pushOrthogonalLink(waypoints, lastGrid, port2, Math.abs(g2.ny) > 0);
      } else {
        pushOrthogonalLink(waypoints, port1, port2, Math.abs(g1.nx) > 0);
      }
    } else {
      // Fallback strictly orthogonal perimeter link
      pushOrthogonalLink(waypoints, port1, port2, Math.abs(g1.nx) > 0);
    }

    waypoints.push({ x: g2.x, y: g2.y });

    results[wire.id] = {
      id: wire.id,
      path: pointsToRoundedOrthoPath(waypoints, 7),
      g1,
      g2,
    };
  }

  return results;
}

/**
 * Live rubber-band orthogonal preview while routing a new wire from a pin to the cursor.
 */
export function buildPreviewWirePath(
  p1: PinWorldGeom,
  cursor: { x: number; y: number }
): string {
  const s1 = { x: p1.x + p1.nx * 18, y: p1.y + p1.ny * 18 };
  const pts: { x: number; y: number }[] = [{ x: p1.x, y: p1.y }, s1];
  if (Math.abs(p1.ny) > 0) {
    const midY = (s1.y + cursor.y) / 2;
    pts.push({ x: s1.x, y: midY }, { x: cursor.x, y: midY }, cursor);
  } else {
    const midX = (s1.x + cursor.x) / 2;
    pts.push({ x: midX, y: s1.y }, { x: midX, y: cursor.y }, cursor);
  }
  return pointsToRoundedOrthoPath(pts, 7);
}
