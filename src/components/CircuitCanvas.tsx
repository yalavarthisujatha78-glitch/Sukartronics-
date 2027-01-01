import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Copy,
  Grid,
  Maximize2,
  Move,
  Pause,
  Play,
  Redo2,
  RotateCcw,
  RotateCw,
  ShieldAlert,
  Square,
  Trash2,
  Undo2,
  Volume2,
  VolumeX,
  X,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { COMPONENT_MAP, WIRE_COLORS } from '../data/componentsCatalog';
import { FEATURED_STARTER_CIRCUITS } from '../data/presets';
import { computeNe555Timing } from '../engine/cppSimulator';
import {
  buildPreviewWirePath,
  getComponentWorldRect,
  getPinWorldGeometry,
  PinWorldGeom,
  routeAllWires,
} from '../engine/wireRouter';
import { ErcReport, PlacedComponent, SimulationSnapshot, WireConnection } from '../types/circuit';
import {
  BREADBOARD_GEOMETRIES,
  getBreadboardStripGroup,
  getLocalPinWorldPos,
  isBreadboardType,
} from '../utils/breadboard';
import { formatOhms, getComponentValueSpec, getDisplayedComponentValue } from '../utils/componentValues';
import { ComponentSvg } from './ComponentSvg';
import { ErcHealthPanel } from './ErcHealthPanel';

interface CircuitCanvasProps {
  components: PlacedComponent[];
  wires: WireConnection[];
  snapshot: SimulationSnapshot;
  ercReport: ErcReport;
  fitViewToken?: number;
  selectedComponentId: string | null;
  selectedWireId: string | null;
  activeWireColor: string;
  canUndo: boolean;
  canRedo: boolean;
  audioEnabled: boolean;
  onSelectComponent: (id: string | null) => void;
  onSelectWire: (id: string | null) => void;
  onChangeWireColor: (color: string) => void;
  onDropNewComponent: (type: string, x: number, y: number) => void;
  onMoveComponent: (id: string, x: number, y: number) => void;
  onMoveCommit: () => void;
  onUpdateComponentProps: (id: string, patch: Record<string, string | number | boolean>) => void;
  onRotateComponent: (id: string) => void;
  onDuplicateComponent: (id: string) => void;
  onDeleteComponent: (id: string) => void;
  onAddWire: (fromCompId: string, fromPinId: string, toCompId: string, toPinId: string) => void;
  onDeleteWire: (wireId: string) => void;
  onUpdateWireColor: (wireId: string, color: string) => void;
  onStartSim: () => void;
  onPauseSim: () => void;
  onResumeSim: () => void;
  onStopSim: () => void;
  onRestartSim: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onToggleAudio: () => void;
  onLoadStarterCircuit: (presetId: string) => void;
}



function formatSimTime(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const millis = Math.floor(ms % 1000);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(millis).padStart(3, '0')}`;
}

const LED_PRESET_COLORS = [
  { name: 'Red', value: '#EF4444' },
  { name: 'Amber', value: '#F59E0B' },
  { name: 'Green', value: '#22C55E' },
  { name: 'Teal', value: '#14B8A6' },
  { name: 'Blue', value: '#3B82F6' },
  { name: 'White', value: '#F8FAFC' },
];

const BREADBOARD_FINISHES = [
  { id: 'ivory', name: 'Classic Ivory', swatch: '#F7F5EE' },
  { id: 'black', name: 'Matte Black', swatch: '#1B1F27' },
  { id: 'teal', name: 'Lab Teal', swatch: '#0F4C5C' },
  { id: 'blue', name: 'Cobalt Blue', swatch: '#1E3A5F' },
];

const LONG_PRESS_MS = 200;
const HOLD_JITTER_PX = 22;

export const CircuitCanvas: React.FC<CircuitCanvasProps> = ({
  components,
  wires,
  snapshot,
  ercReport,
  fitViewToken,
  selectedComponentId,
  selectedWireId,
  activeWireColor,
  canUndo,
  canRedo,
  audioEnabled,
  onSelectComponent,
  onSelectWire,
  onChangeWireColor,
  onDropNewComponent,
  onMoveComponent,
  onMoveCommit,
  onUpdateComponentProps,
  onRotateComponent,
  onDuplicateComponent,
  onDeleteComponent,
  onAddWire,
  onDeleteWire,
  onUpdateWireColor,
  onStartSim,
  onPauseSim,
  onResumeSim,
  onStopSim,
  onRestartSim,
  onUndo,
  onRedo,
  onToggleAudio,
  onLoadStarterCircuit,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 30, y: 20 });
  const zoomRef = useRef(zoom);
  const panRef = useRef(pan);
  zoomRef.current = zoom;
  panRef.current = pan;

  const [showGrid, setShowGrid] = useState(true);
  const [isDragOver, setIsDragOver] = useState(false);
  const [ercPanelOpen, setErcPanelOpen] = useState(false);
  const [quickStartDismissed, setQuickStartDismissed] = useState(false);
  const hasAutoFittedRef = useRef(false);

  // Wire drawing & breadboard continuity highlight state
  const [wiringFrom, setWiringFrom] = useState<{ compId: string; pinId: string; geom: PinWorldGeom } | null>(null);
  const [cursorWorld, setCursorWorld] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [hoveredPin, setHoveredPin] = useState<{ label: string; x: number; y: number } | null>(null);
  const [hoveredBreadboardStrip, setHoveredBreadboardStrip] = useState<{
    compId: string;
    stripKey: string;
  } | null>(null);

  // Precompute all placed breadboard socket coordinates for soft pin snapping & contact detection
  const breadboardSockets = useMemo(() => {
    const sockets: { compId: string; pinId: string; x: number; y: number }[] = [];
    for (const c of components) {
      if (!isBreadboardType(c.type)) continue;
      const def = COMPONENT_MAP[c.type];
      if (!def) continue;
      for (const p of def.pins) {
        const wp = getLocalPinWorldPos(c, def.width, def.height, p.x, p.y);
        sockets.push({ compId: c.id, pinId: p.id, x: wp.x, y: wp.y });
      }
    }
    return sockets;
  }, [components]);

  // Identify component pins that are currently seated directly into a breadboard socket
  const pluggedPinKeys = useMemo(() => {
    const set = new Set<string>();
    if (breadboardSockets.length === 0) return set;
    for (const c of components) {
      if (isBreadboardType(c.type)) continue;
      const def = COMPONENT_MAP[c.type];
      if (!def) continue;
      for (const p of def.pins) {
        const wp = getLocalPinWorldPos(c, def.width, def.height, p.x, p.y);
        for (const sock of breadboardSockets) {
          if (Math.abs(wp.x - sock.x) <= 8 && Math.abs(wp.y - sock.y) <= 8) {
            if (Math.hypot(wp.x - sock.x, wp.y - sock.y) <= 8.5) {
              set.add(`${c.id}::${p.id}`);
              break;
            }
          }
        }
      }
    }
    return set;
  }, [components, breadboardSockets]);

  // Long-press-to-move visual & pointer state
  const [holdingCompId, setHoldingCompId] = useState<string | null>(null);
  const [movingCompId, setMovingCompId] = useState<string | null>(null);

  // Track active touch pointers for smooth 2-finger pinch-to-zoom
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStateRef = useRef<{
    startDist: number;
    startZoom: number;
    startPanX: number;
    startPanY: number;
    midX: number;
    midY: number;
  } | null>(null);

  const longPressTimerRef = useRef<number | null>(null);
  const longPressStateRef = useRef<{
    id: string;
    pointerId: number;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    unlocked: boolean;
    moved: boolean;
  } | null>(null);

  const panningRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
  } | null>(null);

  const clearLongPressTimer = useCallback(() => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearLongPressTimer();
  }, [clearLongPressTimer]);

  const clientToWorld = useCallback(
    (clientX: number, clientY: number) => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return { x: 0, y: 0 };
      return {
        x: (clientX - rect.left - pan.x) / zoom,
        y: (clientY - rect.top - pan.y) / zoom,
      };
    },
    [pan, zoom]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT') return;

      if (e.key === 'Escape') {
        setWiringFrom(null);
        onSelectComponent(null);
        onSelectWire(null);
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedWireId) {
          e.preventDefault();
          onDeleteWire(selectedWireId);
        } else if (selectedComponentId) {
          e.preventDefault();
          onDeleteComponent(selectedComponentId);
        }
      } else if ((e.key === 'r' || e.key === 'R') && selectedComponentId) {
        e.preventDefault();
        onRotateComponent(selectedComponentId);
      } else if ((e.key === 'g' || e.key === 'G') && !e.metaKey && !e.ctrlKey) {
        setShowGrid((s) => !s);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    selectedComponentId,
    selectedWireId,
    onDeleteComponent,
    onDeleteWire,
    onRotateComponent,
    onSelectComponent,
    onSelectWire,
  ]);

  const handleFitView = useCallback(() => {
    if (!containerRef.current || components.length === 0) {
      setZoom(1);
      setPan({ x: 30, y: 20 });
      return;
    }
    const rect = containerRef.current.getBoundingClientRect();
    let minX = Infinity,
      minY = Infinity,
      maxX = -Infinity,
      maxY = -Infinity;
    for (const c of components) {
      const box = getComponentWorldRect(c, 16);
      if (!box) continue;
      minX = Math.min(minX, box.minX);
      minY = Math.min(minY, box.minY);
      maxX = Math.max(maxX, box.maxX);
      maxY = Math.max(maxY, box.maxY);
    }
    const contentW = Math.max(200, maxX - minX + 120);
    const contentH = Math.max(200, maxY - minY + 140);
    const nextZoom = Math.max(
      0.55,
      Math.min(1.25, Math.min(rect.width / contentW, (rect.height - 90) / contentH))
    );
    setZoom(nextZoom);
    setPan({
      x: (rect.width - (maxX - minX) * nextZoom) / 2 - minX * nextZoom,
      y: (rect.height - 40 - (maxY - minY) * nextZoom) / 2 - minY * nextZoom,
    });
  }, [components]);

  // Auto-fit circuit cleanly once the canvas container has real dimensions (mobile & desktop)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const { width, height } = entry.contentRect;
      if (width > 80 && height > 80 && !hasAutoFittedRef.current) {
        hasAutoFittedRef.current = true;
        handleFitView();
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [handleFitView]);

  // Auto-fit whenever a new project or starter circuit is loaded
  useEffect(() => {
    if (!fitViewToken) return;
    const raf = window.requestAnimationFrame(() => {
      handleFitView();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [fitViewToken, handleFitView]);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const compType = e.dataTransfer.getData('application/sukartronics-component');
    if (!compType) return;
    const def = COMPONENT_MAP[compType];
    if (!def) return;
    const world = clientToWorld(e.clientX, e.clientY);
    const snap = (v: number) => Math.round(v / 10) * 10;
    let dropX = snap(world.x - def.width / 2);
    let dropY = snap(world.y - def.height / 2);

    if (!isBreadboardType(compType) && breadboardSockets.length > 0 && def.pins.length > 0) {
      let bestDist = 12;
      let offX = 0;
      let offY = 0;
      let snapped = false;
      for (const pin of def.pins) {
        const px = dropX + pin.x;
        const py = dropY + pin.y;
        for (const sock of breadboardSockets) {
          const sdx = sock.x - px;
          if (Math.abs(sdx) > bestDist) continue;
          const sdy = sock.y - py;
          if (Math.abs(sdy) > bestDist) continue;
          const d = Math.hypot(sdx, sdy);
          if (d < bestDist) {
            bestDist = d;
            offX = sdx;
            offY = sdy;
            snapped = true;
          }
        }
      }
      if (snapped) {
        dropX = Math.round(dropX + offX);
        dropY = Math.round(dropY + offY);
      }
    }

    onDropNewComponent(compType, dropX, dropY);
  };

  const startImmediateDrag = (e: React.PointerEvent, comp: PlacedComponent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.stopPropagation();
    e.preventDefault();
    if (wiringFrom) return;

    onSelectComponent(comp.id);
    onSelectWire(null);
    clearLongPressTimer();
    setHoldingCompId(null);
    setMovingCompId(comp.id);

    longPressStateRef.current = {
      id: comp.id,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: comp.x,
      origY: comp.y,
      unlocked: true,
      moved: false,
    };

    try {
      containerRef.current?.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors on synthetic events
    }
  };

  const handleCanvasPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Start 2-finger pinch-to-zoom on touch screens
    if (activePointersRef.current.size === 2) {
      clearLongPressTimer();
      setHoldingCompId(null);
      longPressStateRef.current = null;
      panningRef.current = null;
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const rect = containerRef.current?.getBoundingClientRect();
      const midX = (pts[0].x + pts[1].x) / 2 - (rect?.left ?? 0);
      const midY = (pts[0].y + pts[1].y) / 2 - (rect?.top ?? 0);
      pinchStateRef.current = {
        startDist: Math.max(10, dist),
        startZoom: zoomRef.current,
        startPanX: panRef.current.x,
        startPanY: panRef.current.y,
        midX,
        midY,
      };
      return;
    }

    if (wiringFrom) {
      setWiringFrom(null);
      return;
    }
    onSelectComponent(null);
    onSelectWire(null);
    panningRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origPanX: panRef.current.x,
      origPanY: panRef.current.y,
    };
    try {
      containerRef.current?.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors
    }
  };

  const handleComponentPointerDown = (e: React.PointerEvent, comp: PlacedComponent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.stopPropagation();
    if (wiringFrom) return;

    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activePointersRef.current.size >= 2) {
      return;
    }

    onSelectComponent(comp.id);
    onSelectWire(null);

    clearLongPressTimer();
    setHoldingCompId(comp.id);
    setMovingCompId(null);

    longPressStateRef.current = {
      id: comp.id,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: comp.x,
      origY: comp.y,
      unlocked: false,
      moved: false,
    };

    // Long press (~200ms) unlocks movement while keeping all connected terminals wired
    longPressTimerRef.current = window.setTimeout(() => {
      if (
        longPressStateRef.current &&
        longPressStateRef.current.id === comp.id &&
        longPressStateRef.current.pointerId === e.pointerId
      ) {
        longPressStateRef.current.unlocked = true;
        setHoldingCompId(null);
        setMovingCompId(comp.id);
        try {
          containerRef.current?.setPointerCapture(e.pointerId);
        } catch {
          // Ignore capture errors
        }
        try {
          if ('vibrate' in navigator) navigator.vibrate(14);
        } catch {
          // Ignore vibration restriction
        }
      }
    }, LONG_PRESS_MS);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent) => {
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    // Handle active 2-finger pinch-to-zoom
    if (pinchStateRef.current && activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const pinch = pinchStateRef.current;
      const scaleRatio = dist / pinch.startDist;
      const nextZoom = Math.max(0.35, Math.min(2.2, +(pinch.startZoom * scaleRatio).toFixed(3)));
      const factor = nextZoom / pinch.startZoom;
      setZoom(nextZoom);
      setPan({
        x: pinch.midX - (pinch.midX - pinch.startPanX) * factor,
        y: pinch.midY - (pinch.midY - pinch.startPanY) * factor,
      });
      return;
    }

    const world = clientToWorld(e.clientX, e.clientY);
    setCursorWorld(world);

    const lp = longPressStateRef.current;
    if (lp && lp.pointerId === e.pointerId) {
      const dist = Math.hypot(e.clientX - lp.startClientX, e.clientY - lp.startClientY);
      if (!lp.unlocked) {
        // Forgiving jitter tolerance for thumbs during long-press hold
        if (dist > HOLD_JITTER_PX) {
          clearLongPressTimer();
          setHoldingCompId(null);
          longPressStateRef.current = null;
        }
        return;
      }

      // Move component smoothly while all connected orthogonal wires re-route dynamically
      const dx = (e.clientX - lp.startClientX) / zoomRef.current;
      const dy = (e.clientY - lp.startClientY) / zoomRef.current;
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) lp.moved = true;
      let nx = showGrid ? Math.round((lp.origX + dx) / 10) * 10 : lp.origX + dx;
      let ny = showGrid ? Math.round((lp.origY + dy) / 10) * 10 : lp.origY + dy;

      // Soft breadboard hole snapping: seat non-breadboard component pins cleanly onto tie-points
      if (breadboardSockets.length > 0) {
        const movingComp = components.find((c) => c.id === lp.id);
        if (movingComp && !isBreadboardType(movingComp.type)) {
          const def = COMPONENT_MAP[movingComp.type];
          if (def && def.pins.length > 0) {
            const candidateComp: PlacedComponent = { ...movingComp, x: nx, y: ny };
            let bestDist = 9;
            let snapOffsetX = 0;
            let snapOffsetY = 0;
            let snapped = false;
            for (const pin of def.pins) {
              const wp = getLocalPinWorldPos(candidateComp, def.width, def.height, pin.x, pin.y);
              for (const sock of breadboardSockets) {
                const sdx = sock.x - wp.x;
                if (Math.abs(sdx) > bestDist) continue;
                const sdy = sock.y - wp.y;
                if (Math.abs(sdy) > bestDist) continue;
                const d = Math.hypot(sdx, sdy);
                if (d < bestDist) {
                  bestDist = d;
                  snapOffsetX = sdx;
                  snapOffsetY = sdy;
                  snapped = true;
                }
              }
            }
            if (snapped) {
              nx = Math.round(nx + snapOffsetX);
              ny = Math.round(ny + snapOffsetY);
            }
          }
        }
      }

      onMoveComponent(lp.id, nx, ny);
      return;
    }

    if (panningRef.current && panningRef.current.pointerId === e.pointerId) {
      const p = panningRef.current;
      setPan({
        x: p.origPanX + (e.clientX - p.startX),
        y: p.origPanY + (e.clientY - p.startY),
      });
    }
  };

  const handleCanvasPointerUp = (e: React.PointerEvent) => {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) {
      pinchStateRef.current = null;
    }

    try {
      if (containerRef.current?.hasPointerCapture(e.pointerId)) {
        containerRef.current.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors
    }

    if (longPressStateRef.current && longPressStateRef.current.pointerId === e.pointerId) {
      clearLongPressTimer();
      setHoldingCompId(null);
      if (longPressStateRef.current.unlocked && longPressStateRef.current.moved) {
        onMoveCommit();
      }
      longPressStateRef.current = null;
      setMovingCompId(null);
    }

    if (panningRef.current && panningRef.current.pointerId === e.pointerId) {
      panningRef.current = null;
    }
  };

  const handlePinClick = (e: React.MouseEvent, comp: PlacedComponent, pinId: string) => {
    e.stopPropagation();
    const geom = getPinWorldGeometry(comp, pinId);
    if (!geom) return;

    if (!wiringFrom) {
      setWiringFrom({ compId: comp.id, pinId, geom });
      setCursorWorld({ x: geom.x, y: geom.y });
      onSelectWire(null);
    } else {
      if (wiringFrom.compId === comp.id && wiringFrom.pinId === pinId) {
        setWiringFrom(null);
        return;
      }
      onAddWire(wiringFrom.compId, wiringFrom.pinId, comp.id, pinId);
      setWiringFrom(null);
    }
  };

  const routedWires = useMemo(
    () => routeAllWires(components, wires),
    [components, wires]
  );

  const selectedComp = components.find((c) => c.id === selectedComponentId) || null;
  const selectedCompDef = selectedComp ? COMPONENT_MAP[selectedComp.type] : null;
  const selectedValueSpec = selectedCompDef ? getComponentValueSpec(selectedCompDef) : null;
  const selectedWire = wires.find((w) => w.id === selectedWireId) || null;

  return (
    <section
      aria-label="Circuit Drag-and-Drop Workspace"
      className="relative flex-1 min-h-0 h-full overflow-hidden bg-[var(--sk-bg-subtle)] flex flex-col"
    >
      {/* Top Instrument Simulation & Canvas Controls Bar */}
      <div className="shrink-0 z-20 px-3 py-2 bg-[var(--sk-surface)]/95 backdrop-blur-md border-b border-[var(--sk-border)]">
        <div className="flex flex-wrap items-center justify-between gap-x-2.5 gap-y-1.5">
          {/* Left: Simulation Playback Deck (wraps cleanly so ERC Check is always visible) */}
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            {!snapshot.running ? (
              <button
                type="button"
                id="run-simulation-btn"
                onClick={onStartSim}
                className="sk-btn-signal motion-btn-sheen inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                <span>Run Simulation</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onRestartSim}
                  title="Restart Simulation"
                  aria-label="Restart Simulation"
                  className="sk-btn-signal p-1.5 rounded-lg shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={snapshot.paused ? onResumeSim : onPauseSim}
                  title={snapshot.paused ? 'Resume Simulation' : 'Pause Simulation'}
                  aria-label={snapshot.paused ? 'Resume Simulation' : 'Pause Simulation'}
                  className="p-1.5 rounded-lg bg-[var(--sk-surface-inset)] border border-[var(--sk-border-strong)] hover:border-[#E9AA4B]/50 text-[var(--sk-ink)] transition-colors shrink-0 cursor-pointer"
                >
                  {snapshot.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={onStopSim}
                  title="Stop Simulation"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-red-600 hover:bg-red-500 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Square className="w-3 h-3 fill-current" />
                  Stop
                </button>
              </>
            )}

            {/* Recessed Chronograph Timer Readout */}
            <div className="flex items-center gap-1.5 text-xs font-mono tabular-nums text-[#B86B11] dark:text-[#E9AA4B] px-2.5 py-1 rounded-lg bg-[var(--sk-surface-inset)] border border-[var(--sk-border)] whitespace-nowrap shrink-0">
              <span>{formatSimTime(snapshot.elapsedMs)}</span>
              <span aria-hidden="true" className="opacity-35">·</span>
              <span className={`font-sans text-[11px] font-medium ${snapshot.running && !snapshot.paused ? 'text-[#0A8A68] dark:text-[#14C99A]' : 'text-[var(--sk-ink-muted)]'}`}>
                {snapshot.running ? (snapshot.paused ? 'Paused' : 'Live') : 'Ready'}
              </span>
            </div>

            <button
              type="button"
              onClick={onToggleAudio}
              title={audioEnabled ? 'Mute Piezo Audio' : 'Unmute Piezo Audio'}
              aria-label={audioEnabled ? 'Mute Piezo Audio' : 'Unmute Piezo Audio'}
              className="p-1.5 rounded-lg border border-[var(--sk-border)] text-[var(--sk-ink-muted)] hover:bg-[var(--sk-surface-inset)] hover:text-[var(--sk-ink)] transition-colors shrink-0 cursor-pointer"
            >
              {audioEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>

            {/* Bench-Ready Circuit Health / ERC Check Toggle — Always Visible & High Contrast */}
            <button
              type="button"
              id="erc-check-toggle-btn"
              onClick={() => setErcPanelOpen((open) => !open)}
              title="Toggle Bench-Ready Electrical Rule Check (ERC) panel"
              aria-expanded={ercPanelOpen}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs ${
                ercReport.criticalCount > 0
                  ? ercPanelOpen
                    ? 'bg-red-600 text-white border-red-500'
                    : 'bg-red-500/18 text-red-700 dark:text-red-300 border-red-500/55 hover:bg-red-500/28'
                  : ercReport.warningCount > 0
                  ? ercPanelOpen
                    ? 'bg-[#E9AA4B] text-[#0B0D12] border-[#E9AA4B]'
                    : 'bg-[#E9AA4B]/18 text-[#925008] dark:text-[#F2BC68] border-[#E9AA4B]/60 hover:bg-[#E9AA4B]/28'
                  : ercPanelOpen
                  ? 'bg-[#0A8A68] text-white border-[#14C99A]'
                  : 'bg-[#14C99A]/16 text-[#066B50] dark:text-[#14C99A] border-[#14C99A]/50 hover:bg-[#14C99A]/26'
              }`}
            >
              {ercReport.criticalCount > 0 ? (
                <AlertOctagon className="w-3.5 h-3.5 shrink-0" />
              ) : ercReport.warningCount > 0 ? (
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="tabular-nums">
                {ercReport.issues.length === 0
                  ? 'ERC Check · OK'
                  : `ERC: ${ercReport.issues.length} ${ercReport.issues.length === 1 ? 'Issue' : 'Issues'}`}
              </span>
            </button>
          </div>

          {/* Right: Wire Color Selector + Canvas Precision Controls */}
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--sk-surface-inset)] border border-[var(--sk-border)] shrink-0">
              <span className="hidden xl:inline text-[10.5px] text-[var(--sk-ink-subtle)] mr-0.5 whitespace-nowrap">Trace</span>
              {WIRE_COLORS.slice(0, 6).map((wc) => (
                <button
                  key={wc.value}
                  type="button"
                  title={`${wc.name} wire`}
                  onClick={() => {
                    onChangeWireColor(wc.value);
                    if (selectedWireId) onUpdateWireColor(selectedWireId, wc.value);
                  }}
                  className={`w-3.5 h-3.5 rounded-full transition-transform shrink-0 cursor-pointer ${
                    activeWireColor === wc.value
                      ? 'ring-2 ring-[#E9AA4B] ring-offset-1 ring-offset-[var(--sk-surface-inset)] scale-110'
                      : 'hover:scale-110'
                  }`}
                  style={{ backgroundColor: wc.value }}
                />
              ))}
            </div>

            <div className="flex flex-nowrap items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={onUndo}
                disabled={!canUndo}
                title="Undo"
                className="p-1.5 rounded-md text-[var(--sk-ink-muted)] hover:bg-[var(--sk-surface-inset)] hover:text-[var(--sk-ink)] disabled:opacity-30 transition-colors shrink-0 cursor-pointer"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onRedo}
                disabled={!canRedo}
                title="Redo"
                className="p-1.5 rounded-md text-[var(--sk-ink-muted)] hover:bg-[var(--sk-surface-inset)] hover:text-[var(--sk-ink)] disabled:opacity-30 transition-colors shrink-0 cursor-pointer"
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>
              <div className="w-px h-4 bg-[var(--sk-border)] mx-0.5 shrink-0" />
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.45, +(z - 0.12).toFixed(2)))}
                title="Zoom Out"
                className="p-1.5 rounded-md text-[var(--sk-ink-muted)] hover:bg-[var(--sk-surface-inset)] hover:text-[var(--sk-ink)] transition-colors shrink-0 cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="text-[10.5px] font-mono tabular-nums text-[var(--sk-ink-muted)] w-9 text-center shrink-0">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2, +(z + 0.12).toFixed(2)))}
                title="Zoom In"
                className="p-1.5 rounded-md text-[var(--sk-ink-muted)] hover:bg-[var(--sk-surface-inset)] hover:text-[var(--sk-ink)] transition-colors shrink-0 cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleFitView}
                title="Fit Circuit to View"
                className="p-1.5 rounded-md text-[var(--sk-ink-muted)] hover:bg-[var(--sk-surface-inset)] hover:text-[var(--sk-ink)] transition-colors shrink-0 cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setShowGrid((g) => !g)}
                title="Toggle Precision PCB Grid (G)"
                className={`p-1.5 rounded-md transition-colors shrink-0 cursor-pointer ${
                  showGrid
                    ? 'bg-[#E9AA4B]/15 text-[#B86B11] dark:text-[#E9AA4B]'
                    : 'text-[var(--sk-ink-muted)] hover:bg-[var(--sk-surface-inset)]'
                }`}
              >
                <Grid className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Precision PCB Canvas Surface */}
      <div
        ref={containerRef}
        onDragOver={(e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'copy';
          if (!isDragOver) setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handleCanvasPointerMove}
        onPointerUp={handleCanvasPointerUp}
        onPointerCancel={handleCanvasPointerUp}
        onContextMenu={(e) => e.preventDefault()}
        onWheel={(e) => {
          const rect = containerRef.current?.getBoundingClientRect();
          if (!rect) return;
          e.preventDefault();
          const delta = e.deltaY > 0 ? -0.09 : 0.09;
          const prevZoom = zoomRef.current;
          const nextZoom = Math.max(0.35, Math.min(2.2, +(prevZoom + delta).toFixed(2)));
          if (nextZoom === prevZoom) return;
          const mx = e.clientX - rect.left;
          const my = e.clientY - rect.top;
          const ratio = nextZoom / prevZoom;
          setZoom(nextZoom);
          setPan({
            x: mx - (mx - panRef.current.x) * ratio,
            y: my - (my - panRef.current.y) * ratio,
          });
        }}
        className={`relative flex-1 min-h-0 overflow-hidden touch-none select-none transition-colors ${
          movingCompId ? 'cursor-grabbing' : 'cursor-grab active:cursor-grabbing'
        } ${isDragOver ? 'ring-2 ring-inset ring-amber-500 bg-amber-500/5' : ''}`}
        style={
          showGrid
            ? {
                backgroundImage: `
                  linear-gradient(to right, rgba(245,158,11,0.06) 1px, transparent 1px),
                  linear-gradient(to bottom, rgba(245,158,11,0.06) 1px, transparent 1px),
                  radial-gradient(circle, rgba(161,161,170,0.24) 1px, transparent 1px)
                `,
                backgroundSize: `${100 * zoom}px ${100 * zoom}px, ${100 * zoom}px ${100 * zoom}px, ${20 * zoom}px ${20 * zoom}px`,
                backgroundPosition: `${pan.x}px ${pan.y}px`,
              }
            : undefined
        }
      >
        {/* Active Routing Prompt */}
        {wiringFrom && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 px-3.5 py-1.5 rounded-lg bg-zinc-950/95 border border-amber-500/50 text-amber-300 text-xs font-medium shadow-xl pointer-events-none whitespace-nowrap">
            Click a destination terminal to finish trace · Tap canvas to cancel
          </div>
        )}

        {/* Active Long-Press Move Mode Indicator */}
        {movingCompId && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-500 text-zinc-950 text-xs font-semibold shadow-xl pointer-events-none whitespace-nowrap">
            <Move className="w-3.5 h-3.5" />
            <span>Moving component · Connected wires stay locked</span>
          </div>
        )}

        {/* Collapsible Circuit Health / Bench ERC Panel */}
        <ErcHealthPanel
          open={ercPanelOpen}
          report={ercReport}
          selectedComponentId={selectedComponentId}
          onClose={() => setErcPanelOpen(false)}
          onSelectComponent={(compId) => {
            onSelectComponent(compId);
            onSelectWire(null);
          }}
        />

        {/* Dismissible Quick-Start Starter Circuits Banner when Canvas or Breadboard is Empty */}
        {(() => {
          const isBoardEmpty =
            components.length === 0 ||
            (wires.length === 0 && components.every((c) => isBreadboardType(c.type)));
          if (!isBoardEmpty) return null;

          if (quickStartDismissed) {
            return (
              <div
                className="absolute bottom-4 left-4 z-20 pointer-events-auto"
                onPointerDown={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => setQuickStartDismissed(false)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-zinc-300 dark:border-[#2A3346] bg-[#FAF9F6]/95 dark:bg-[#10151F]/95 text-zinc-800 dark:text-zinc-200 hover:border-amber-500/70 shadow-lg transition-colors cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5 text-amber-500" />
                  <span>Show Starter Circuits</span>
                </button>
              </div>
            );
          }

          return (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute inset-0 z-20 flex items-center justify-center p-4 pointer-events-none"
            >
              <div className="sk-surface-elevated pointer-events-auto w-full max-w-xl max-h-full overflow-y-auto rounded-2xl backdrop-blur-xl">
                <div className="px-5 py-3.5 border-b border-[var(--sk-border)] flex items-start justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <Zap className="w-4 h-4 text-[#E9AA4B] shrink-0" />
                      <h3 className="font-display text-sm font-bold text-[var(--sk-ink)]">
                        Quick-Start: Load a Working Circuit in 1 Click
                      </h3>
                    </div>
                    <p className="text-xs text-[var(--sk-ink-muted)]">
                      Or drag components from the left catalog onto the breadboard.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setQuickStartDismissed(true)}
                    aria-label="Dismiss quick-start banner"
                    className="p-1.5 rounded-lg text-[var(--sk-ink-muted)] hover:bg-[var(--sk-surface-inset)] hover:text-[var(--sk-ink)] transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {FEATURED_STARTER_CIRCUITS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onLoadStarterCircuit(preset.id)}
                      className="text-left p-3.5 rounded-xl border border-[var(--sk-border)] bg-[var(--sk-surface)] hover:border-[#E9AA4B]/60 hover:bg-[var(--sk-surface-inset)] transition-all cursor-pointer space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-xs font-bold text-[var(--sk-ink)] truncate">
                          {preset.shortTitle || preset.name}
                        </span>
                        {preset.categoryLabel && (
                          <span className="font-mono text-[10px] text-[#0A8A68] dark:text-[#14C99A] shrink-0">
                            {preset.categoryLabel}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[var(--sk-ink-muted)] line-clamp-2 leading-snug">
                        {preset.summary}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          );
        })()}

        {/* World Stage */}
        <div
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: '0 0',
          }}
          className="absolute top-0 left-0 w-0 h-0"
        >
          {/* Layer 1: Routed PCB Traces (Sit Above Breadboards at z-[6], Below Placed Parts at z-10+) */}
          <svg
            className="absolute top-0 left-0 overflow-visible pointer-events-none z-[6]"
            width="1"
            height="1"
          >
            {wires.map((wire) => {
              const routed = routedWires[wire.id];
              if (!routed) return null;

              const isSelected = selectedWireId === wire.id;
              const isAttachedToMoving =
                movingCompId === wire.fromComponentId || movingCompId === wire.toComponentId;
              const powered = (snapshot.activeNets[wire.id] ?? 0) > 0.1;

              return (
                <g key={wire.id}>
                  {/* Wide hit target along visible wire corridors */}
                  <path
                    d={routed.path}
                    fill="none"
                    stroke="transparent"
                    strokeWidth="12"
                    className="pointer-events-auto cursor-pointer"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectWire(wire.id);
                      onSelectComponent(null);
                    }}
                  />
                  {/* Insulated outer jacket / highlight */}
                  <path
                    d={routed.path}
                    fill="none"
                    stroke={
                      isSelected
                        ? '#F59E0B'
                        : isAttachedToMoving
                        ? 'rgba(245,158,11,0.55)'
                        : 'rgba(9,12,17,0.72)'
                    }
                    strokeWidth={isSelected ? 7.2 : 4.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Core precision jumper trace */}
                  <path
                    d={routed.path}
                    fill="none"
                    stroke={wire.color}
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Animated current flow pulses when energized during simulation */}
                  {snapshot.running && powered && (
                    <path
                      d={routed.path}
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth="1.6"
                      strokeDasharray="5 11"
                      strokeLinecap="round"
                      className="animate-wire-flow"
                      opacity="0.85"
                    />
                  )}
                </g>
              );
            })}
          </svg>

          {/* Layer 0 (Breadboards z-[2]) & Layer 2 (Components & ICs z-10..z-30) */}
          {components.map((comp) => {
            const def = COMPONENT_MAP[comp.type];
            if (!def) return null;
            const isBreadboard = isBreadboardType(comp.type);
            const isSelected = selectedComponentId === comp.id;
            const isMoving = movingCompId === comp.id;
            const isHolding = holdingCompId === comp.id;
            const bridgeRails = Boolean(comp.props.bridgeRails ?? true);

            // Determine active highlighted breadboard copper strip (from hover or active wire source)
            let activeStripKey: string | null = null;
            if (isBreadboard) {
              if (hoveredBreadboardStrip?.compId === comp.id) {
                activeStripKey = hoveredBreadboardStrip.stripKey;
              } else if (wiringFrom?.compId === comp.id) {
                activeStripKey = getBreadboardStripGroup(wiringFrom.pinId, bridgeRails);
              }
            }

            const layerClass = isBreadboard
              ? isMoving
                ? 'ring-2 ring-amber-400 shadow-[0_14px_34px_rgba(245,158,11,0.22)] rounded-md z-[3] cursor-grabbing'
                : isSelected
                ? 'ring-2 ring-amber-500 ring-offset-2 ring-offset-transparent rounded-md z-[3] cursor-grab'
                : 'hover:ring-1 hover:ring-amber-400/50 rounded-md z-[2] cursor-pointer'
              : isMoving
              ? 'ring-2 ring-amber-400 shadow-[0_14px_34px_rgba(245,158,11,0.28)] rounded-md z-30 cursor-grabbing'
              : isHolding
              ? 'ring-2 ring-amber-400/80 rounded-md z-20 cursor-grab'
              : isSelected
              ? 'ring-2 ring-amber-500 ring-offset-2 ring-offset-transparent rounded-md z-20 cursor-grab'
              : 'hover:ring-1 hover:ring-amber-400/50 rounded-md z-10 cursor-pointer';

            return (
              <div
                key={comp.id}
                onPointerDown={(e) => handleComponentPointerDown(e, comp)}
                onContextMenu={(e) => e.preventDefault()}
                style={{
                  left: comp.x,
                  top: comp.y,
                  width: def.width,
                  height: def.height,
                  transform: `rotate(${comp.rotation || 0}deg) ${isMoving && !isBreadboard ? 'scale(1.02)' : ''}`,
                  transformOrigin: 'center center',
                }}
                className={`absolute group touch-none select-none transition-shadow duration-150 ${layerClass}`}
              >
                {/* Instant Move Handle when selected (works alongside 200ms long-press anywhere) */}
                {isSelected && !wiringFrom && (
                  <button
                    type="button"
                    onPointerDown={(e) => startImmediateDrag(e, comp)}
                    title="Drag to move component while staying connected"
                    aria-label={`Move ${def.name}`}
                    className="absolute -top-7 left-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500 hover:bg-amber-400 text-zinc-950 text-[10px] font-semibold shadow-md cursor-grab active:cursor-grabbing z-30 touch-none whitespace-nowrap"
                  >
                    <Move className="w-3 h-3" />
                    <span>Move</span>
                  </button>
                )}

                <ComponentSvg
                  type={comp.type}
                  props={comp.props}
                  runtime={snapshot.components[comp.id]}
                  interactive={!isMoving}
                  onPropChange={(patch) => onUpdateComponentProps(comp.id, patch)}
                />

                {/* Real-Time Bench ERC Warning / Critical Badge on Affected Components */}
                {(() => {
                  const compIssues = ercReport.byComponentId[comp.id];
                  if (!compIssues || compIssues.length === 0) return null;
                  const hasCritical = compIssues.some((i) => i.severity === 'critical');
                  return (
                    <button
                      type="button"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectComponent(comp.id);
                        onSelectWire(null);
                        setErcPanelOpen(true);
                      }}
                      title={`${compIssues[0].title}: ${compIssues[0].explanation}`}
                      aria-label={`Circuit health alert on ${def.name}: ${compIssues[0].title}`}
                      className={`absolute -top-2.5 -right-2.5 z-30 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[9px] font-bold shadow-md border cursor-pointer transition-transform hover:scale-110 ${
                        hasCritical
                          ? 'bg-red-600 text-white border-red-200/80'
                          : 'bg-amber-500 text-zinc-950 border-amber-200/80'
                      }`}
                    >
                      {hasCritical ? (
                        <AlertOctagon className="w-2.5 h-2.5 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-2.5 h-2.5 shrink-0" />
                      )}
                      {compIssues.length > 1 && <span className="tabular-nums">{compIssues.length}</span>}
                    </button>
                  );
                })()}

                {/* Live NE555 Astable Frequency & Duty-Cycle Readout */}
                {comp.type === 'ic-ne555' && (() => {
                  const runtimeState = snapshot.components[comp.id];
                  const timing = computeNe555Timing(comp, components, wires);
                  const freq = runtimeState?.frequency ?? timing.frequencyHz;
                  const duty = runtimeState?.dutyCycle ?? timing.dutyCyclePct;
                  const freqLabel =
                    freq >= 1000
                      ? `${(freq / 1000).toFixed(2)} kHz`
                      : `${freq.toFixed(freq < 10 ? 2 : 1)} Hz`;
                  return (
                    <div
                      title={`NE555 Astable Output (${timing.hasExternalNetwork ? 'Calculated from wired R1/R2/C1' : 'Default astable estimate'})`}
                      className="absolute left-1/2 -translate-x-1/2 -top-6 px-2 py-0.5 rounded-md bg-zinc-950/92 text-teal-300 border border-teal-500/45 font-mono text-[9px] font-semibold whitespace-nowrap pointer-events-none shadow-md tabular-nums z-20"
                    >
                      {freqLabel} · {duty.toFixed(1)}%
                    </div>
                  );
                })()}

                {/* Live Custom Value / Tag Silkscreen Caption on Canvas */}
                {(() => {
                  if (isBreadboard) return null;
                  const hasBuiltInStamp =
                    Boolean(def.dipIcSpec) ||
                    Boolean(def.packageSpec) ||
                    comp.type === 'resistor' ||
                    comp.type === 'capacitor-ceramic' ||
                    comp.type === 'capacitor-electrolytic' ||
                    comp.type === 'inductor' ||
                    comp.type === 'crystal-16mhz';
                  const displayVal = getDisplayedComponentValue(def, comp.props);
                  const hasCustomLabel =
                    typeof comp.props.customLabel === 'string' && comp.props.customLabel.trim().length > 0;
                  if (!displayVal || (hasBuiltInStamp && !hasCustomLabel)) return null;
                  return (
                    <div
                      className="absolute left-1/2 -translate-x-1/2 -bottom-6 px-1.5 py-0.5 rounded bg-[#080B10]/90 text-[#E9AA4B] border border-[#E9AA4B]/35 font-mono text-[9px] font-semibold whitespace-nowrap pointer-events-none shadow-sm"
                    >
                      {displayVal}
                    </div>
                  );
                })()}

                {/* Precision ENIG Terminal Pads & Interactive Breadboard Tie-Point Sockets */}
                {def.pins.map((pin) => {
                  const isSource = wiringFrom?.compId === comp.id && wiringFrom?.pinId === pin.id;

                  if (isBreadboard) {
                    const stripKey = getBreadboardStripGroup(pin.id, bridgeRails);
                    const isSameStrip = Boolean(activeStripKey && stripKey === activeStripKey);
                    return (
                      <button
                        key={pin.id}
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => handlePinClick(e, comp, pin.id)}
                        onMouseEnter={() => {
                          const geom = getPinWorldGeometry(comp, pin.id);
                          if (geom) {
                            setHoveredPin({
                              label: `${def.shortName} · ${pin.label}`,
                              x: geom.x,
                              y: geom.y,
                            });
                          }
                          if (stripKey) {
                            setHoveredBreadboardStrip({ compId: comp.id, stripKey });
                          }
                        }}
                        onMouseLeave={() => {
                          setHoveredPin(null);
                          setHoveredBreadboardStrip(null);
                        }}
                        aria-label={`Connect breadboard hole ${pin.label}`}
                        style={{ left: pin.x - 4, top: pin.y - 4 }}
                        className={`absolute w-[8px] h-[8px] rounded-[2px] border transition-all cursor-crosshair z-10 ${
                          isSource
                            ? 'bg-teal-400 border-white scale-135 shadow-[0_0_8px_#14B8A6]'
                            : isSameStrip
                            ? 'bg-emerald-400/90 border-emerald-100 scale-115 shadow-[0_0_6px_rgba(16,185,129,0.85)]'
                            : pin.role === 'power'
                            ? 'bg-transparent border-transparent hover:bg-red-500/80 hover:border-red-200 hover:scale-125'
                            : pin.role === 'gnd'
                            ? 'bg-transparent border-transparent hover:bg-blue-500/80 hover:border-blue-200 hover:scale-125'
                            : 'bg-transparent border-transparent hover:bg-emerald-400/85 hover:border-white hover:scale-125'
                        }`}
                      />
                    );
                  }

                  const isPlugged = pluggedPinKeys.has(`${comp.id}::${pin.id}`);
                  return (
                    <button
                      key={pin.id}
                      type="button"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => handlePinClick(e, comp, pin.id)}
                      onMouseEnter={() => {
                        const geom = getPinWorldGeometry(comp, pin.id);
                        if (geom) {
                          setHoveredPin({
                            label: `${def.shortName} · ${pin.label}${isPlugged ? ' (Seated in Breadboard)' : ''}`,
                            x: geom.x,
                            y: geom.y,
                          });
                        }
                      }}
                      onMouseLeave={() => setHoveredPin(null)}
                      aria-label={`Connect pin ${pin.label} on ${def.name}`}
                      style={{ left: pin.x - 5.5, top: pin.y - 5.5 }}
                      className={`absolute w-[11px] h-[11px] rounded-full border transition-transform cursor-crosshair z-20 ${
                        isSource
                          ? 'bg-teal-400 border-white scale-140 shadow-[0_0_8px_#14B8A6]'
                          : isPlugged
                          ? 'bg-emerald-400 border-zinc-950 ring-2 ring-emerald-400/50 hover:scale-140'
                          : pin.role === 'power'
                          ? 'bg-red-500/90 border-red-200 hover:scale-140'
                          : pin.role === 'gnd'
                          ? 'bg-zinc-900 border-zinc-300 hover:scale-140'
                          : 'bg-amber-400/90 border-zinc-950 hover:bg-teal-400 hover:border-white hover:scale-140'
                      }`}
                    />
                  );
                })}
              </div>
            );
          })}

          {/* Layer 2: Top Terminal Crimp Rings & Live Wire Preview Only */}
          <svg
            className="absolute top-0 left-0 overflow-visible pointer-events-none z-30"
            width="1"
            height="1"
          >
            {wires.map((wire) => {
              const routed = routedWires[wire.id];
              if (!routed) return null;
              return (
                <g key={`crimp-${wire.id}`}>
                  <circle
                    cx={routed.g1.x}
                    cy={routed.g1.y}
                    r="3.4"
                    fill={wire.color}
                    stroke="#FDE68A"
                    strokeWidth="1.2"
                  />
                  <circle
                    cx={routed.g2.x}
                    cy={routed.g2.y}
                    r="3.4"
                    fill={wire.color}
                    stroke="#FDE68A"
                    strokeWidth="1.2"
                  />
                </g>
              );
            })}

            {/* Live Orthogonal Wire Preview */}
            {wiringFrom && (
              <path
                d={buildPreviewWirePath(wiringFrom.geom, cursorWorld)}
                fill="none"
                stroke={activeWireColor}
                strokeWidth="2.8"
                strokeDasharray="6 4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </svg>

          {/* Floating Terminal Pin Tooltip */}
          {hoveredPin && (
            <div
              style={{ left: hoveredPin.x + 12, top: hoveredPin.y - 28 }}
              className="absolute z-40 px-2.5 py-1 rounded-md bg-zinc-950 text-amber-200 border border-amber-500/40 text-[10px] font-mono whitespace-nowrap shadow-lg pointer-events-none"
            >
              {hoveredPin.label}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Contextual Component / Wire Inspector Bar (Organized Line by Line) */}
      {(selectedComp && selectedCompDef) || selectedWire ? (
        <div className="shrink-0 z-20 px-3 sm:px-4 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] max-h-[42dvh] overflow-y-auto bg-[var(--sk-surface)] border-t border-[var(--sk-border)] text-xs space-y-2">
          {selectedComp && selectedCompDef ? (
            <>
              {/* Row 1: Component Details + Rotate / Duplicate / Delete Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                  <span className="font-display font-semibold text-[var(--sk-ink)]">
                    {selectedCompDef.name}
                  </span>
                  <span className="text-[var(--sk-ink-subtle)]">·</span>
                  <span className="font-mono text-[11px] text-[#B86B11] dark:text-[#E9AA4B]">
                    {selectedCompDef.partNumber || selectedComp.id}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onRotateComponent(selectedComp.id)}
                    className="sk-btn-ghost inline-flex items-center gap-1 px-2.5 py-1 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCw className="w-3.5 h-3.5 shrink-0" />
                    Rotate
                  </button>
                  <button
                    type="button"
                    onClick={() => onDuplicateComponent(selectedComp.id)}
                    className="sk-btn-ghost inline-flex items-center gap-1 px-2.5 py-1 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5 shrink-0" />
                    Duplicate
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteComponent(selectedComp.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-500/12 hover:bg-red-500/22 border border-red-500/25 text-red-600 dark:text-red-400 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5 shrink-0" />
                    Delete
                  </button>
                </div>
              </div>

              {/* Row 2: Component Value, Unit, Rating & Tag */}
              {selectedValueSpec && !isBreadboardType(selectedComp.type) && (
                <div className="space-y-1.5 pt-1.5 border-t border-zinc-200/80 dark:border-[#1E2534]">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5">
                      <span className="text-zinc-600 dark:text-zinc-400 font-medium whitespace-nowrap">
                        {selectedValueSpec.label}:
                      </span>
                      <input
                        type={selectedValueSpec.inputType}
                        min={selectedValueSpec.min}
                        max={selectedValueSpec.max}
                        step={selectedValueSpec.step}
                        placeholder={selectedValueSpec.placeholder || 'Custom value'}
                        value={String(
                          selectedComp.props[selectedValueSpec.propKey] ??
                            selectedCompDef.defaultProps?.[selectedValueSpec.propKey] ??
                            ''
                        )}
                        onChange={(e) => {
                          const raw = e.target.value;
                          if (selectedValueSpec.inputType === 'number') {
                            const parsed = raw === '' ? '' : Number(raw);
                            if (raw === '' || Number.isFinite(parsed)) {
                              onUpdateComponentProps(selectedComp.id, {
                                [selectedValueSpec.propKey]: parsed,
                              });
                            }
                          } else {
                            onUpdateComponentProps(selectedComp.id, {
                              [selectedValueSpec.propKey]: raw,
                            });
                          }
                        }}
                        aria-label={`Custom ${selectedValueSpec.label} for ${selectedCompDef.name}`}
                        className="w-24 px-2 py-1 rounded-md font-mono text-[11px] bg-white dark:bg-[#0A0D12] border border-zinc-300 dark:border-[#2C364A] text-zinc-900 dark:text-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500"
                      />
                    </label>

                    {selectedValueSpec.units && selectedValueSpec.units.length > 0 ? (
                      <select
                        aria-label="Value unit"
                        value={String(
                          selectedComp.props[selectedValueSpec.unitPropKey || 'unit'] ??
                            selectedCompDef.defaultProps?.[selectedValueSpec.unitPropKey || 'unit'] ??
                            selectedValueSpec.unit ??
                            selectedValueSpec.units[0]
                        )}
                        onChange={(e) =>
                          onUpdateComponentProps(selectedComp.id, {
                            [selectedValueSpec.unitPropKey || 'unit']: e.target.value,
                          })
                        }
                        className="px-1.5 py-1 rounded-md font-mono text-[11px] bg-white dark:bg-[#0A0D12] border border-zinc-300 dark:border-[#2C364A] text-zinc-800 dark:text-zinc-200 focus:outline-none focus:border-amber-500 cursor-pointer"
                      >
                        {selectedValueSpec.units.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                    ) : selectedValueSpec.unit ? (
                      <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                        {selectedValueSpec.unit}
                      </span>
                    ) : null}

                    {/* Parametric Resistor Wattage Rating Selector */}
                    {selectedComp.type === 'resistor' && (
                      <label className="inline-flex items-center gap-1">
                        <span className="text-zinc-500 dark:text-zinc-400 whitespace-nowrap">Rating:</span>
                        <select
                          aria-label="Resistor wattage rating"
                          value={String(selectedComp.props.wattage ?? 0.25)}
                          onChange={(e) =>
                            onUpdateComponentProps(selectedComp.id, { wattage: Number(e.target.value) })
                          }
                          className="px-1.5 py-1 rounded-md font-mono text-[11px] bg-white dark:bg-[#0A0D12] border border-zinc-300 dark:border-[#2C364A] text-zinc-800 dark:text-zinc-200 focus:outline-none focus:border-amber-500 cursor-pointer"
                        >
                          <option value="0.25">1/4 W (0.25W)</option>
                          <option value="0.5">1/2 W (0.5W)</option>
                          <option value="1">1 W</option>
                          <option value="2">2 W</option>
                          <option value="5">5 W</option>
                        </select>
                      </label>
                    )}

                    {/* Parametric Capacitor Voltage Rating Selector */}
                    {(selectedComp.type === 'capacitor-ceramic' ||
                      selectedComp.type === 'capacitor-electrolytic' ||
                      selectedComp.type === 'cap-film' ||
                      selectedComp.type === 'cap-tantalum') && (
                      <label className="inline-flex items-center gap-1">
                        <span className="text-zinc-500 dark:text-zinc-400 whitespace-nowrap">Voltage:</span>
                        <select
                          aria-label="Capacitor voltage rating"
                          value={String(
                            selectedComp.props.voltageRating ??
                              (selectedComp.type === 'cap-film'
                                ? 250
                                : selectedComp.type === 'capacitor-ceramic'
                                ? 50
                                : 25)
                          )}
                          onChange={(e) =>
                            onUpdateComponentProps(selectedComp.id, {
                              voltageRating: Number(e.target.value),
                            })
                          }
                          className="px-1.5 py-1 rounded-md font-mono text-[11px] bg-white dark:bg-[#0A0D12] border border-zinc-300 dark:border-[#2C364A] text-zinc-800 dark:text-zinc-200 focus:outline-none focus:border-amber-500 cursor-pointer"
                        >
                          <option value="16">16V</option>
                          <option value="25">25V</option>
                          <option value="50">50V</option>
                          <option value="100">100V</option>
                          {selectedComp.type === 'cap-film' && (
                            <>
                              <option value="250">250V</option>
                              <option value="400">400V</option>
                              <option value="630">630V</option>
                            </>
                          )}
                        </select>
                      </label>
                    )}

                    <label className="inline-flex items-center gap-1">
                      <span className="text-zinc-500 dark:text-zinc-400 whitespace-nowrap">Tag:</span>
                      <input
                        type="text"
                        placeholder="e.g. R1"
                        value={String(selectedComp.props.customLabel ?? '')}
                        onChange={(e) =>
                          onUpdateComponentProps(selectedComp.id, { customLabel: e.target.value })
                        }
                        aria-label={`Custom label for ${selectedCompDef.name}`}
                        className="w-20 px-2 py-1 rounded-md font-mono text-[11px] bg-white dark:bg-[#0A0D12] border border-zinc-300 dark:border-[#2C364A] text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500"
                      />
                    </label>
                  </div>

                  {/* Row 3: Quick Standard Value Presets */}
                  {selectedValueSpec.presets && selectedValueSpec.presets.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="text-[11px] text-zinc-500 dark:text-zinc-400 mr-1">
                        Presets:
                      </span>
                      {selectedValueSpec.presets.slice(0, 9).map((preset) => {
                        const currentVal =
                          selectedComp.props[selectedValueSpec.propKey] ??
                          selectedCompDef.defaultProps?.[selectedValueSpec.propKey];
                        const isActive = String(currentVal) === String(preset);
                        const isOhmKey =
                          selectedValueSpec.propKey === 'ohms' ||
                          selectedValueSpec.propKey === 'maxOhms';
                        const presetText =
                          isOhmKey && typeof preset === 'number'
                            ? formatOhms(preset)
                            : `${preset}${selectedValueSpec.units ? '' : selectedValueSpec.unit || ''}`;
                        return (
                          <button
                            key={String(preset)}
                            type="button"
                            onClick={() =>
                              onUpdateComponentProps(selectedComp.id, {
                                [selectedValueSpec.propKey]: preset,
                              })
                            }
                            className={`px-1.5 py-0.5 rounded font-mono text-[10px] transition-colors cursor-pointer whitespace-nowrap ${
                              isActive
                                ? 'bg-amber-500 text-zinc-950 font-semibold'
                                : 'bg-zinc-200/80 dark:bg-[#1D2432] hover:bg-zinc-300 dark:hover:bg-[#283246] text-zinc-700 dark:text-zinc-300'
                            }`}
                          >
                            {presetText}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Component-Specific Live Controls Row */}
              {selectedComp.type === 'led' && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-zinc-200/80 dark:border-[#1E2534]">
                  <span className="text-zinc-500 dark:text-zinc-400">Lens:</span>
                  {LED_PRESET_COLORS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      title={c.name}
                      onClick={() => onUpdateComponentProps(selectedComp.id, { color: c.value })}
                      className={`w-4 h-4 rounded-full cursor-pointer ${
                        selectedComp.props.color === c.value
                          ? 'ring-2 ring-amber-500 ring-offset-1 dark:ring-offset-[#11151D]'
                          : ''
                      }`}
                      style={{ backgroundColor: c.value }}
                    />
                  ))}
                </div>
              )}

              {selectedComp.type === 'potentiometer' && (
                <div className="pt-1.5 border-t border-zinc-200/80 dark:border-[#1E2534]">
                  <label className="flex flex-wrap items-center gap-2">
                    <span className="text-zinc-500 dark:text-zinc-400">ADC Dial:</span>
                    <input
                      type="range"
                      min={0}
                      max={1023}
                      value={Number(selectedComp.props.value ?? 512)}
                      onChange={(e) =>
                        onUpdateComponentProps(selectedComp.id, { value: Number(e.target.value) })
                      }
                      className="w-32 accent-amber-500"
                    />
                    <span className="font-mono tabular-nums w-10 text-zinc-800 dark:text-zinc-200">
                      {String(selectedComp.props.value ?? 512)}
                    </span>
                  </label>
                </div>
              )}

              {selectedComp.type === 'ultrasonic-hcsr04' && (
                <div className="pt-1.5 border-t border-zinc-200/80 dark:border-[#1E2534]">
                  <label className="flex flex-wrap items-center gap-2">
                    <span className="text-zinc-500 dark:text-zinc-400">Distance:</span>
                    <input
                      type="range"
                      min={2}
                      max={400}
                      value={Number(selectedComp.props.distanceCm ?? 48)}
                      onChange={(e) =>
                        onUpdateComponentProps(selectedComp.id, { distanceCm: Number(e.target.value) })
                      }
                      className="w-32 accent-amber-500"
                    />
                    <span className="font-mono tabular-nums text-zinc-800 dark:text-zinc-200">
                      {String(selectedComp.props.distanceCm ?? 48)} cm
                    </span>
                  </label>
                </div>
              )}

              {selectedComp.type === 'photoresistor' && (
                <div className="pt-1.5 border-t border-zinc-200/80 dark:border-[#1E2534]">
                  <label className="flex flex-wrap items-center gap-2">
                    <span className="text-zinc-500 dark:text-zinc-400">Lux:</span>
                    <input
                      type="range"
                      min={0}
                      max={1023}
                      value={Number(selectedComp.props.lux ?? 620)}
                      onChange={(e) =>
                        onUpdateComponentProps(selectedComp.id, { lux: Number(e.target.value) })
                      }
                      className="w-28 accent-amber-500"
                    />
                    <span className="font-mono tabular-nums">{String(selectedComp.props.lux ?? 620)}</span>
                  </label>
                </div>
              )}

              {selectedComp.type === 'mq2-gas' && (
                <div className="pt-1.5 border-t border-zinc-200/80 dark:border-[#1E2534]">
                  <label className="flex flex-wrap items-center gap-2">
                    <span className="text-zinc-500 dark:text-zinc-400">Gas PPM:</span>
                    <input
                      type="range"
                      min={50}
                      max={1000}
                      value={Number(selectedComp.props.gasPpm ?? 240)}
                      onChange={(e) =>
                        onUpdateComponentProps(selectedComp.id, { gasPpm: Number(e.target.value) })
                      }
                      className="w-28 accent-amber-500"
                    />
                    <span className="font-mono tabular-nums">{String(selectedComp.props.gasPpm ?? 240)}</span>
                  </label>
                </div>
              )}

              {selectedComp.type === 'pir-sensor' && (
                <div className="pt-1.5 border-t border-zinc-200/80 dark:border-[#1E2534]">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateComponentProps(selectedComp.id, { motion: !selectedComp.props.motion })
                    }
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                      selectedComp.props.motion
                        ? 'bg-amber-500 text-zinc-950'
                        : 'bg-zinc-200 dark:bg-[#1E2533] text-zinc-700 dark:text-zinc-200'
                    }`}
                  >
                    {selectedComp.props.motion ? 'Motion Active' : 'Trigger Motion'}
                  </button>
                </div>
              )}

              {selectedComp.type === 'dht22' && (
                <div className="flex flex-wrap items-center gap-3 pt-1.5 border-t border-zinc-200/80 dark:border-[#1E2534]">
                  <label className="flex items-center gap-1.5">
                    <span className="text-zinc-500 dark:text-zinc-400">Temp:</span>
                    <input
                      type="range"
                      min={-10}
                      max={60}
                      step={0.5}
                      value={Number(selectedComp.props.temperature ?? 24.5)}
                      onChange={(e) =>
                        onUpdateComponentProps(selectedComp.id, { temperature: Number(e.target.value) })
                      }
                      className="w-20 accent-amber-500"
                    />
                    <span className="font-mono tabular-nums">{String(selectedComp.props.temperature ?? 24.5)}°C</span>
                  </label>
                  <label className="flex items-center gap-1.5">
                    <span className="text-zinc-500 dark:text-zinc-400">Hum:</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Number(selectedComp.props.humidity ?? 52)}
                      onChange={(e) =>
                        onUpdateComponentProps(selectedComp.id, { humidity: Number(e.target.value) })
                      }
                      className="w-20 accent-amber-500"
                    />
                    <span className="font-mono tabular-nums">{String(selectedComp.props.humidity ?? 52)}%</span>
                  </label>
                </div>
              )}

              {selectedComp.type === 'pushbutton' && (
                <div className="pt-1.5 border-t border-zinc-200/80 dark:border-[#1E2534]">
                  <button
                    type="button"
                    onPointerDown={() => onUpdateComponentProps(selectedComp.id, { pressed: true })}
                    onPointerUp={() => onUpdateComponentProps(selectedComp.id, { pressed: false })}
                    onPointerLeave={() => onUpdateComponentProps(selectedComp.id, { pressed: false })}
                    className="px-2.5 py-1 rounded-md bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold cursor-pointer"
                  >
                    Hold to Press
                  </button>
                </div>
              )}

              {isBreadboardType(selectedComp.type) && (
                <div className="flex flex-wrap items-center gap-2.5 pt-1.5 border-t border-zinc-200/80 dark:border-[#1E2534]">
                  {BREADBOARD_GEOMETRIES[selectedComp.type].hasPowerRails && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateComponentProps(selectedComp.id, {
                            railPowerOn: !Boolean(selectedComp.props.railPowerOn),
                          })
                        }
                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          selectedComp.props.railPowerOn
                            ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                            : 'bg-zinc-200 dark:bg-[#1E2533] text-zinc-700 dark:text-zinc-200 hover:bg-zinc-300 dark:hover:bg-[#2A3344]'
                        }`}
                      >
                        {selectedComp.props.railPowerOn ? 'Built-in 5V: ON' : 'Built-in 5V: OFF'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateComponentProps(selectedComp.id, {
                            bridgeRails: !Boolean(selectedComp.props.bridgeRails ?? true),
                          })
                        }
                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          Boolean(selectedComp.props.bridgeRails ?? true)
                            ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/40'
                            : 'bg-zinc-200 dark:bg-[#1E2533] text-zinc-700 dark:text-zinc-300'
                        }`}
                      >
                        {Boolean(selectedComp.props.bridgeRails ?? true)
                          ? 'Top & Bot Rails Bridged'
                          : 'Independent Rails'}
                      </button>
                    </>
                  )}
                  <div className="flex items-center gap-1.5">
                    <span className="text-zinc-500 dark:text-zinc-400">Finish:</span>
                    {BREADBOARD_FINISHES.map((fin) => {
                      const activeFinish =
                        String(
                          selectedComp.props.boardFinish ??
                            (selectedComp.type === 'breadboard-tiny' ? 'teal' : 'ivory')
                        ) === fin.id;
                      return (
                        <button
                          key={fin.id}
                          type="button"
                          title={fin.name}
                          onClick={() =>
                            onUpdateComponentProps(selectedComp.id, { boardFinish: fin.id })
                          }
                          className={`w-4 h-4 rounded-full border border-zinc-400/70 cursor-pointer ${
                            activeFinish
                              ? 'ring-2 ring-amber-500 ring-offset-1 dark:ring-offset-[#11151D]'
                              : ''
                          }`}
                          style={{ backgroundColor: fin.swatch }}
                        />
                      );
                    })}
                  </div>
                  <span className="hidden xl:inline text-[11px] text-zinc-500 dark:text-zinc-400">
                    Hover holes to trace copper strips · Drop parts onto holes to plug in
                  </span>
                </div>
              )}
            </>
          ) : selectedWire ? (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100">PCB Trace</span>
                  <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                    {selectedWire.fromComponentId}:{selectedWire.fromPinId} → {selectedWire.toComponentId}:{selectedWire.toPinId}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteWire(selectedWire.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-red-500/12 hover:bg-red-500/22 text-red-600 dark:text-red-400 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5 shrink-0" />
                  Remove Trace
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-zinc-200/80 dark:border-[#1E2534]">
                <span className="text-zinc-500 dark:text-zinc-400 mr-1">Trace Color:</span>
                {WIRE_COLORS.map((wc) => (
                  <button
                    key={wc.value}
                    type="button"
                    title={wc.name}
                    onClick={() => onUpdateWireColor(selectedWire.id, wc.value)}
                    className={`w-4 h-4 rounded-full shrink-0 cursor-pointer ${
                      selectedWire.color === wc.value
                        ? 'ring-2 ring-amber-500 ring-offset-1 dark:ring-offset-[#11151D]'
                        : ''
                    }`}
                    style={{ backgroundColor: wc.value }}
                  />
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="shrink-0 z-20 px-3 sm:px-4 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] bg-[var(--sk-surface)] border-t border-[var(--sk-border)] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--sk-ink-subtle)]">
          <span>
            Long-press any component to move while staying wired · Click pins to route orthogonal traces · R rotates
          </span>
          <span className="font-mono tabular-nums shrink-0 text-[var(--sk-ink-muted)]">
            {components.length} parts · {wires.length} traces
          </span>
        </div>
      )}
    </section>
  );
};
