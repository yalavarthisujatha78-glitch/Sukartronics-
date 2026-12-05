import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Copy,
  Grid,
  Maximize2,
  Move,
  Pause,
  Play,
  Redo2,
  RotateCcw,
  RotateCw,
  Square,
  Trash2,
  Undo2,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { COMPONENT_MAP, WIRE_COLORS } from '../data/componentsCatalog';
import {
  buildPreviewWirePath,
  getComponentWorldRect,
  getPinWorldGeometry,
  PinWorldGeom,
  routeAllWires,
} from '../engine/wireRouter';
import { PlacedComponent, SimulationSnapshot, WireConnection } from '../types/circuit';
import {
  BREADBOARD_GEOMETRIES,
  getBreadboardStripGroup,
  getLocalPinWorldPos,
  isBreadboardType,
} from '../utils/breadboard';
import { formatOhms, getComponentValueSpec, getDisplayedComponentValue } from '../utils/componentValues';
import { ComponentSvg } from './ComponentSvg';

interface CircuitCanvasProps {
  components: PlacedComponent[];
  wires: WireConnection[];
  snapshot: SimulationSnapshot;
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

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const compType =
      e.dataTransfer.getData('application/sukartronics-component') ||
      e.dataTransfer.getData('application/circuitforge-component');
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
      className="relative flex-1 min-h-0 h-full overflow-hidden bg-[#F1EFE9] dark:bg-[#0D1117] flex flex-col"
    >
      {/* Top Instrument Simulation & Canvas Controls Bar */}
      <div className="shrink-0 z-20 flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-[#FAF9F6]/95 dark:bg-[#11151D]/95 backdrop-blur-sm border-b border-zinc-200 dark:border-[#222936]">
        {/* Left: Simulation Playback Deck */}
        <div className="flex items-center gap-1.5">
          {!snapshot.running ? (
            <button
              type="button"
              onClick={onStartSim}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-teal-600 hover:bg-teal-500 text-white shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Run Simulation
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onRestartSim}
                title="Restart Simulation"
                className="p-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={snapshot.paused ? onResumeSim : onPauseSim}
                title={snapshot.paused ? 'Resume Simulation' : 'Pause Simulation'}
                className="p-1.5 rounded-lg bg-zinc-200 dark:bg-[#1F2633] hover:bg-zinc-300 dark:hover:bg-[#2A3344] text-zinc-800 dark:text-zinc-100 transition-colors cursor-pointer"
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
          <div className="ml-1 flex items-center gap-2 text-xs font-mono tabular-nums text-zinc-800 dark:text-amber-300 px-2.5 py-1 rounded-md bg-white dark:bg-[#090C11] border border-zinc-200 dark:border-[#242C3B]">
            <span>{formatSimTime(snapshot.elapsedMs)}</span>
            <span aria-hidden="true" className="text-zinc-400 dark:text-zinc-600">·</span>
            <span className="font-sans text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
              {snapshot.running ? (snapshot.paused ? 'Paused' : 'Live') : 'Ready'}
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleAudio}
            title={audioEnabled ? 'Mute Piezo Audio' : 'Unmute Piezo Audio'}
            className="p-1.5 rounded-lg text-zinc-500 dark:text-zinc-400 hover:bg-zinc-200/70 dark:hover:bg-[#1E2533] hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
          >
            {audioEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Right: Wire Color Selector + Canvas Precision Controls */}
        <div className="flex items-center gap-2">
          <div className="hidden xl:flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-[#0A0D13] border border-zinc-200 dark:border-[#242C3B]">
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400 mr-1">Trace</span>
            {WIRE_COLORS.slice(0, 7).map((wc) => (
              <button
                key={wc.value}
                type="button"
                title={`${wc.name} wire`}
                onClick={() => {
                  onChangeWireColor(wc.value);
                  if (selectedWireId) onUpdateWireColor(selectedWireId, wc.value);
                }}
                className={`w-4 h-4 rounded-full transition-transform cursor-pointer ${
                  activeWireColor === wc.value
                    ? 'ring-2 ring-amber-500 ring-offset-1 dark:ring-offset-[#0A0D13] scale-110'
                    : 'hover:scale-110'
                }`}
                style={{ backgroundColor: wc.value }}
              />
            ))}
          </div>

          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              title="Undo"
              className="p-1.5 rounded-md text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-[#1E2533] disabled:opacity-35 transition-colors cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              title="Redo"
              className="p-1.5 rounded-md text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-[#1E2533] disabled:opacity-35 transition-colors cursor-pointer"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
            <div className="w-px h-4 bg-zinc-300 dark:bg-[#273040] mx-1" />
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.45, +(z - 0.12).toFixed(2)))}
              title="Zoom Out"
              className="p-1.5 rounded-md text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-[#1E2533] transition-colors cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-[11px] font-mono tabular-nums text-zinc-600 dark:text-zinc-400 w-10 text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2, +(z + 0.12).toFixed(2)))}
              title="Zoom In"
              className="p-1.5 rounded-md text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-[#1E2533] transition-colors cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleFitView}
              title="Fit Circuit to View"
              className="p-1.5 rounded-md text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-[#1E2533] transition-colors cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setShowGrid((g) => !g)}
              title="Toggle Precision PCB Grid (G)"
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                showGrid
                  ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                  : 'text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-[#1E2533]'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
            </button>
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

        {/* Empty Board Prompt */}
        {components.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="text-center max-w-xs px-6 py-5 rounded-xl border border-dashed border-zinc-400/60 dark:border-[#2C3547] bg-white/80 dark:bg-[#121720]/80">
              <p className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Drop Microcontrollers or ICs Here
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                Drag parts from the left catalog, click pins to route orthogonal traces, and long-press any part to reposition it.
              </p>
            </div>
          </div>
        )}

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
                      className="absolute left-1/2 -translate-x-1/2 -bottom-4.5 px-1.5 py-0.25 rounded bg-zinc-950/85 text-amber-300 border border-amber-500/30 font-mono text-[9px] font-semibold whitespace-nowrap pointer-events-none shadow-sm"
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

      {/* Bottom Contextual Component / Wire Inspector Bar */}
      {(selectedComp && selectedCompDef) || selectedWire ? (
        <div className="shrink-0 z-20 px-3 sm:px-4 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] max-h-[42dvh] overflow-y-auto bg-[#FAF9F6] dark:bg-[#11151D] border-t border-zinc-200 dark:border-[#222936] flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 text-xs">
          {selectedComp && selectedCompDef ? (
            <>
              <div className="flex flex-wrap items-center gap-3">
                <div>
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                    {selectedCompDef.name}
                  </span>
                  <span className="text-zinc-400 mx-1.5">·</span>
                  <span className="font-mono text-[11px] text-amber-600 dark:text-amber-400">
                    {selectedCompDef.partNumber || selectedComp.id}
                  </span>
                </div>

                {/* Universal Custom Value Editor (Available for All Components) */}
                {selectedValueSpec && !isBreadboardType(selectedComp.type) && (
                  <div className="flex flex-wrap items-center gap-1.5 pl-2.5 border-l border-zinc-300 dark:border-[#283142]">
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

                    {selectedValueSpec.presets && selectedValueSpec.presets.length > 0 && (
                      <div className="flex items-center gap-1 ml-0.5">
                        {selectedValueSpec.presets.slice(0, 5).map((preset) => {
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

                    <label className="inline-flex items-center gap-1 ml-1">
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
                )}

                {/* Component-Specific Live Controls */}
                {selectedComp.type === 'led' && (
                  <div className="flex items-center gap-1.5">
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
                  <label className="flex items-center gap-2">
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
                )}

                {selectedComp.type === 'ultrasonic-hcsr04' && (
                  <label className="flex items-center gap-2">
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
                )}

                {selectedComp.type === 'photoresistor' && (
                  <label className="flex items-center gap-2">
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
                )}

                {selectedComp.type === 'mq2-gas' && (
                  <label className="flex items-center gap-2">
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
                )}

                {selectedComp.type === 'pir-sensor' && (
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
                )}

                {selectedComp.type === 'dht22' && (
                  <div className="flex items-center gap-3">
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
                  <button
                    type="button"
                    onPointerDown={() => onUpdateComponentProps(selectedComp.id, { pressed: true })}
                    onPointerUp={() => onUpdateComponentProps(selectedComp.id, { pressed: false })}
                    onPointerLeave={() => onUpdateComponentProps(selectedComp.id, { pressed: false })}
                    className="px-2.5 py-1 rounded-md bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold cursor-pointer"
                  >
                    Hold to Press
                  </button>
                )}

                {isBreadboardType(selectedComp.type) && (
                  <div className="flex flex-wrap items-center gap-2.5 pl-2.5 border-l border-zinc-300 dark:border-[#283142]">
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
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onRotateComponent(selectedComp.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-zinc-200/80 dark:bg-[#1C2330] hover:bg-zinc-300 dark:hover:bg-[#273041] text-zinc-800 dark:text-zinc-200 cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  Rotate
                </button>
                <button
                  type="button"
                  onClick={() => onDuplicateComponent(selectedComp.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-zinc-200/80 dark:bg-[#1C2330] hover:bg-zinc-300 dark:hover:bg-[#273041] text-zinc-800 dark:text-zinc-200 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Duplicate
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteComponent(selectedComp.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-red-500/12 hover:bg-red-500/22 text-red-600 dark:text-red-400 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              </div>
            </>
          ) : selectedWire ? (
            <>
              <div className="flex items-center gap-2.5">
                <span className="font-semibold text-zinc-900 dark:text-zinc-100">PCB Trace</span>
                <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                  {selectedWire.fromComponentId}:{selectedWire.fromPinId} → {selectedWire.toComponentId}:{selectedWire.toPinId}
                </span>
                <div className="flex items-center gap-1 ml-2">
                  {WIRE_COLORS.map((wc) => (
                    <button
                      key={wc.value}
                      type="button"
                      title={wc.name}
                      onClick={() => onUpdateWireColor(selectedWire.id, wc.value)}
                      className={`w-4 h-4 rounded-full cursor-pointer ${
                        selectedWire.color === wc.value
                          ? 'ring-2 ring-amber-500 ring-offset-1 dark:ring-offset-[#11151D]'
                          : ''
                      }`}
                      style={{ backgroundColor: wc.value }}
                    />
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onDeleteWire(selectedWire.id)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-red-500/12 hover:bg-red-500/22 text-red-600 dark:text-red-400 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove Trace
              </button>
            </>
          ) : null}
        </div>
      ) : (
        <div className="shrink-0 z-20 px-3 sm:px-4 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] bg-[#FAF9F6] dark:bg-[#11151D] border-t border-zinc-200 dark:border-[#222936] flex items-center justify-between gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
          <span>
            Long-press any component to move while staying wired · Click pins to route orthogonal traces · R rotates
          </span>
          <span className="font-mono tabular-nums">
            {components.length} parts · {wires.length} traces
          </span>
        </div>
      )}
    </section>
  );
};
