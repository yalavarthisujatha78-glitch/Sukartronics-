import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Code2, Cpu, Layers } from 'lucide-react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { CircuitCanvas } from './components/CircuitCanvas';
import { CircuitChatPanel } from './components/CircuitChatPanel';
import { CodeTab, CodeWorkbench } from './components/CodeWorkbench';
import { ComponentLibrary } from './components/ComponentLibrary';
import { FeedbackSupportModal } from './components/FeedbackSupportModal';
import { FlashBuildModal, FlashBuildTab } from './components/FlashBuildModal';
import { GoogleTasksPanel, TaskDraft } from './components/GoogleTasksPanel';
import { ProjectsModal, ProjectsModalTab } from './components/ProjectsModal';
import { SukartronicsWebpage } from './components/SukartronicsWebpage';
import { WorkspaceHeader } from './components/WorkspaceHeader';
import { COMPONENT_MAP, WIRE_COLORS } from './data/componentsCatalog';
import { CIRCUIT_PRESETS } from './data/presets';
import { CircuitSimulatorEngine } from './engine/cppSimulator';
import { runBenchErc } from './engine/ercChecker';
import { compileCppToIntelHex } from './engine/hexCompiler';
import {
  CompileResult,
  ComponentCategory,
  NewProjectBaseId,
  PlacedComponent,
  SavedProject,
  SerialEntry,
  SimulationSnapshot,
  WireConnection,
  WorkspaceConfig,
} from './types/circuit';
import { AdBannerSlotData, loadAdBanners } from './utils/adBannerStorage';
import {
  AdSenseConfig,
  ensureAdSenseScriptLoaded,
  loadAdSenseConfig,
} from './utils/adsense';
import {
  attachPostMessageBridge,
  ConnectWireParams,
  LoadStarterCircuitParams,
  PlaceComponentParams,
  RemoveComponentParams,
  SetArduinoCodeParams,
  UpdateComponentPropsParams,
} from './utils/postMessageBridge';
import {
  createSavedProjectRecord,
  getStoredActiveProjectId,
  loadAutoSavedWorkspace,
  loadSavedProjects,
  NEW_PROJECT_BASES,
  persistAutoSavedWorkspace,
  persistSavedProjects,
  setStoredActiveProjectId,
} from './utils/projectStorage';

interface CircuitHistoryState {
  components: PlacedComponent[];
  wires: WireConnection[];
}

function triggerFileDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function slugifyName(name: string): string {
  const base =
    (name || 'project')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '') || 'project';
  return base.startsWith('sukartronics') ? base : `sukartronics_${base}`;
}

const INITIAL_PRESET = CIRCUIT_PRESETS[0];

export default function App() {
  const initialHydration = useMemo(() => {
    const saved = loadSavedProjects();
    const lastId = getStoredActiveProjectId();
    const matched = lastId ? saved.find((p) => p.id === lastId) || null : null;
    const autoSaved = loadAutoSavedWorkspace();

    let resolvedConfig: Omit<WorkspaceConfig, 'savedAt' | 'schemaVersion'> = INITIAL_PRESET.config;
    let recoveredDirty = false;

    if (matched && autoSaved) {
      const matchedTs = Date.parse(matched.updatedAt || matched.config.savedAt || '') || 0;
      const autoTs = Date.parse(autoSaved.savedAt || '') || 0;
      if (autoTs > matchedTs + 1500) {
        resolvedConfig = autoSaved;
        recoveredDirty = true;
      } else {
        resolvedConfig = matched.config;
      }
    } else if (autoSaved) {
      resolvedConfig = autoSaved;
    } else if (matched) {
      resolvedConfig = matched.config;
    }

    return { saved, matched, resolvedConfig, recoveredDirty };
  }, []);

  const [isDark, setIsDark] = useState(true);
  const [activeView, setActiveView] = useState<'webpage' | 'workbench'>('webpage');
  const adBanners: AdBannerSlotData[] = useMemo(() => loadAdBanners(), []);
  const adsenseConfig: AdSenseConfig = useMemo(() => loadAdSenseConfig(), []);

  // Saved browser localStorage projects state
  const [savedProjects, setSavedProjects] = useState<SavedProject[]>(initialHydration.saved);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(
    initialHydration.matched?.id ?? null
  );
  const [isDirty, setIsDirty] = useState(initialHydration.recoveredDirty);
  const [projectsModalOpen, setProjectsModalOpen] = useState(false);
  const [projectsModalTab, setProjectsModalTab] = useState<ProjectsModalTab>('projects');
  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [tasksOpen, setTasksOpen] = useState(false);
  const [tasksConnected, setTasksConnected] = useState(false);
  const [taskDraft, setTaskDraft] = useState<TaskDraft | null>(null);
  const [flashModalOpen, setFlashModalOpen] = useState(false);
  const [flashModalTab, setFlashModalTab] = useState<FlashBuildTab>('flash');
  const [fitViewToken, setFitViewToken] = useState(0);

  // Active workbench circuit & C++ code state (auto-hydrates from active saved project or autosave draft)
  const initialConfig = initialHydration.resolvedConfig;
  const [projectName, setProjectName] = useState(
    initialHydration.recoveredDirty
      ? initialConfig.projectName
      : (initialHydration.matched?.name ?? initialConfig.projectName)
  );
  const [components, setComponents] = useState<PlacedComponent[]>(initialConfig.components);
  const [wires, setWires] = useState<WireConnection[]>(initialConfig.wires);
  const [code, setCode] = useState<string>(initialConfig.code);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | ComponentCategory>('all');

  const [selectedComponentId, setSelectedComponentId] = useState<string | null>(null);
  const [selectedWireId, setSelectedWireId] = useState<string | null>(null);
  const [activeWireColor, setActiveWireColor] = useState(WIRE_COLORS[0].value);

  const [mobileSection, setMobileSection] = useState<'components' | 'workspace' | 'code'>('workspace');

  const [activeCodeTab, setActiveCodeTab] = useState<CodeTab>('sketch');
  const [serialLogs, setSerialLogs] = useState<SerialEntry[]>([]);
  const [compileResult, setCompileResult] = useState<CompileResult | null>(null);
  const [compiledCodeSnapshot, setCompiledCodeSnapshot] = useState<string>('');
  const [audioEnabled, setAudioEnabled] = useState(true);

  const [toast, setToast] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((kind: 'success' | 'error', message: string) => {
    setToast({ kind, message });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3600);
  }, []);

  const handleToggleChat = useCallback(() => {
    setChatOpen((prev) => {
      const next = !prev;
      if (next) setTasksOpen(false);
      return next;
    });
  }, []);

  const handleToggleTasks = useCallback(() => {
    setTasksOpen((prev) => {
      const next = !prev;
      if (next) setChatOpen(false);
      return next;
    });
  }, []);

  const handleSendToTasks = useCallback((title: string, notes: string) => {
    setTaskDraft({
      id: `draft-${Date.now()}`,
      title,
      notes,
    });
    setChatOpen(false);
    setTasksOpen(true);
  }, []);

  const handleConsumeTaskDraft = useCallback(() => {
    setTaskDraft(null);
  }, []);

  const handleTasksNotify = useCallback(
    (message: string, kind: 'success' | 'error') => {
      showToast(kind, message);
    },
    [showToast]
  );

  const [history, setHistory] = useState<CircuitHistoryState[]>([
    {
      components: initialConfig.components,
      wires: initialConfig.wires,
    },
  ]);
  const [historyIndex, setHistoryIndex] = useState(0);

  const componentsRef = useRef<PlacedComponent[]>(components);
  const wiresRef = useRef<WireConnection[]>(wires);
  const historyIndexRef = useRef<number>(historyIndex);
  const activeWireColorRef = useRef<string>(activeWireColor);
  const selectedComponentIdRef = useRef<string | null>(selectedComponentId);

  useEffect(() => {
    componentsRef.current = components;
  }, [components]);
  useEffect(() => {
    wiresRef.current = wires;
  }, [wires]);
  useEffect(() => {
    historyIndexRef.current = historyIndex;
  }, [historyIndex]);
  useEffect(() => {
    activeWireColorRef.current = activeWireColor;
  }, [activeWireColor]);
  useEffect(() => {
    selectedComponentIdRef.current = selectedComponentId;
  }, [selectedComponentId]);

  const pushHistory = useCallback(
    (nextComponents: PlacedComponent[], nextWires: WireConnection[]) => {
      const baseIdx = historyIndexRef.current;
      const nextIdx = Math.min(baseIdx + 1, 39);
      historyIndexRef.current = nextIdx;
      setHistory((prev) => {
        const sliced = prev.slice(0, baseIdx + 1);
        return [...sliced, { components: nextComponents, wires: nextWires }].slice(-40);
      });
      setHistoryIndex(nextIdx);
    },
    []
  );

  const [snapshot, setSnapshot] = useState<SimulationSnapshot>({
    running: false,
    paused: false,
    elapsedMs: 0,
    components: {},
    activeNets: {},
  });

  const engineRef = useRef<CircuitSimulatorEngine | null>(null);

  useEffect(() => {
    const engine = new CircuitSimulatorEngine(
      (snap) => setSnapshot(snap),
      (text, direction = 'rx') => {
        setSerialLogs((prev) => {
          const next: SerialEntry = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            timestampMs: engine.getElapsedMs(),
            text: text.replace(/\n$/, ''),
            direction,
          };
          return [...prev.slice(-199), next];
        });
      }
    );
    engineRef.current = engine;
    return () => {
      engine.stop();
    };
  }, []);

  useEffect(() => {
    engineRef.current?.updateCircuit(components, wires, code);
  }, [components, wires, code]);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [isDark]);

  // Inject Google AdSense script & verification meta tag whenever a valid ca-pub ID is configured
  useEffect(() => {
    if (adsenseConfig.clientId) {
      ensureAdSenseScriptLoaded(adsenseConfig.clientId);
    }
  }, [adsenseConfig.clientId]);

  const workspaceConfig: WorkspaceConfig = useMemo(
    () => ({
      schemaVersion: '1.0.0',
      projectName,
      savedAt: new Date().toISOString(),
      components,
      wires,
      code,
    }),
    [projectName, components, wires, code]
  );

  const latestWorkspaceConfigRef = useRef<WorkspaceConfig>(workspaceConfig);
  useEffect(() => {
    latestWorkspaceConfigRef.current = workspaceConfig;
  }, [workspaceConfig]);

  // Automatic debounced LocalStorage persistence + synchronous beforeunload flush so reloads never wipe work
  useEffect(() => {
    const timer = window.setTimeout(() => {
      persistAutoSavedWorkspace(workspaceConfig);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [workspaceConfig]);

  useEffect(() => {
    const flushAutoSave = () => {
      persistAutoSavedWorkspace({
        ...latestWorkspaceConfigRef.current,
        savedAt: new Date().toISOString(),
      });
    };
    window.addEventListener('beforeunload', flushAutoSave);
    return () => window.removeEventListener('beforeunload', flushAutoSave);
  }, []);

  // Live Bench-Ready Electrical Rule Check (ERC) report — debounced so 60fps dragging & typing stay lag-free
  const [ercReport, setErcReport] = useState(() =>
    runBenchErc(initialConfig.components, initialConfig.wires, initialConfig.code)
  );
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setErcReport(runBenchErc(components, wires, code));
    }, 120);
    return () => window.clearTimeout(timer);
  }, [components, wires, code]);

  // Persist helper updating React state + browser localStorage together
  const commitProjectsList = useCallback(
    (nextProjects: SavedProject[]) => {
      setSavedProjects(nextProjects);
      const ok = persistSavedProjects(nextProjects);
      if (!ok) {
        showToast('error', 'Browser storage is full. Export JSON to back up your project.');
      }
    },
    [showToast]
  );

  // Save active workbench to browser localStorage (updates active saved project or creates new entry)
  const handleSaveCurrentProject = useCallback(() => {
    const existing = activeProjectId
      ? savedProjects.find((p) => p.id === activeProjectId)
      : undefined;

    const record = createSavedProjectRecord(
      projectName,
      workspaceConfig,
      existing?.id,
      existing?.createdAt
    );

    const nextList = [record, ...savedProjects.filter((p) => p.id !== record.id)];
    commitProjectsList(nextList);
    setActiveProjectId(record.id);
    setStoredActiveProjectId(record.id);
    setProjectName(record.name);
    setIsDirty(false);
    showToast('success', `Saved "${record.name}" to My Projects`);
  }, [activeProjectId, savedProjects, projectName, workspaceConfig, commitProjectsList, showToast]);

  const handleSaveCurrentAsNew = useCallback(
    (name: string) => {
      const record = createSavedProjectRecord(name, workspaceConfig);
      const nextList = [record, ...savedProjects];
      commitProjectsList(nextList);
      setActiveProjectId(record.id);
      setStoredActiveProjectId(record.id);
      setProjectName(record.name);
      setIsDirty(false);
      showToast('success', `Saved "${record.name}" to My Projects`);
    },
    [workspaceConfig, savedProjects, commitProjectsList, showToast]
  );

  // Ctrl+S / Cmd+S global save shortcut (active inside workbench)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeView !== 'workbench') return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSaveCurrentProject();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeView, handleSaveCurrentProject]);

  const loadWorkspaceIntoWorkbench = useCallback(
    (config: WorkspaceConfig, projectId: string | null) => {
      engineRef.current?.stop();
      setProjectName(config.projectName);
      setComponents(config.components);
      setWires(config.wires);
      setCode(config.code);
      setActiveProjectId(projectId);
      setStoredActiveProjectId(projectId);
      setIsDirty(false);
      setSelectedComponentId(null);
      setSelectedWireId(null);
      setSerialLogs([]);
      setCompileResult(null);
      setCompiledCodeSnapshot('');
      setHistory([{ components: config.components, wires: config.wires }]);
      setHistoryIndex(0);
      setFitViewToken((t) => t + 1);
    },
    []
  );

  const handleCreateProject = useCallback(
    (name: string, baseId: NewProjectBaseId) => {
      const base = NEW_PROJECT_BASES.find((b) => b.id === baseId) ?? NEW_PROJECT_BASES[0];
      const config = base.createConfig(name);
      const record = createSavedProjectRecord(name, config);
      const nextList = [record, ...savedProjects];
      commitProjectsList(nextList);
      loadWorkspaceIntoWorkbench(record.config, record.id);
      showToast('success', `Created project "${record.name}"`);
    },
    [savedProjects, commitProjectsList, loadWorkspaceIntoWorkbench, showToast]
  );

  const handleOpenSavedProject = useCallback(
    (projectId: string) => {
      const found = savedProjects.find((p) => p.id === projectId);
      if (!found) return;
      loadWorkspaceIntoWorkbench(found.config, found.id);
      showToast('success', `Opened "${found.name}"`);
    },
    [savedProjects, loadWorkspaceIntoWorkbench, showToast]
  );

  const handleRenameSavedProject = useCallback(
    (projectId: string, newName: string) => {
      const trimmed = newName.trim();
      if (!trimmed) return;
      const now = new Date().toISOString();
      const nextList = savedProjects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              name: trimmed,
              updatedAt: now,
              config: { ...p.config, projectName: trimmed, savedAt: now },
            }
          : p
      );
      commitProjectsList(nextList);
      if (activeProjectId === projectId) {
        setProjectName(trimmed);
      }
      showToast('success', `Renamed project to "${trimmed}"`);
    },
    [savedProjects, activeProjectId, commitProjectsList, showToast]
  );

  const handleDuplicateSavedProject = useCallback(
    (projectId: string) => {
      const target = savedProjects.find((p) => p.id === projectId);
      if (!target) return;
      const copyName = `${target.name} (Copy)`;
      const record = createSavedProjectRecord(copyName, {
        ...target.config,
        components: target.config.components.map((c) => ({ ...c, props: { ...c.props } })),
        wires: target.config.wires.map((w) => ({ ...w })),
      });
      const nextList = [record, ...savedProjects];
      commitProjectsList(nextList);
      showToast('success', `Duplicated "${target.name}"`);
    },
    [savedProjects, commitProjectsList, showToast]
  );

  const handleDeleteSavedProject = useCallback(
    (projectId: string) => {
      const target = savedProjects.find((p) => p.id === projectId);
      const nextList = savedProjects.filter((p) => p.id !== projectId);
      commitProjectsList(nextList);
      if (activeProjectId === projectId) {
        setActiveProjectId(null);
        setStoredActiveProjectId(null);
        setIsDirty(true);
      }
      if (target) {
        showToast('success', `Deleted "${target.name}"`);
      }
    },
    [savedProjects, activeProjectId, commitProjectsList, showToast]
  );

  const handleExportSavedProjectJson = useCallback(
    (project: SavedProject) => {
      const slug = slugifyName(project.name);
      triggerFileDownload(JSON.stringify(project.config, null, 2), `${slug}.json`, 'application/json');
      showToast('success', `Exported ${slug}.json`);
    },
    [showToast]
  );

  const handleLoadTemplate = useCallback(
    (presetId: string, saveToLibrary: boolean) => {
      const found = CIRCUIT_PRESETS.find((p) => p.id === presetId);
      if (!found) return;
      const fullConfig: WorkspaceConfig = {
        schemaVersion: '1.0.0',
        savedAt: new Date().toISOString(),
        ...found.config,
      };
      if (saveToLibrary) {
        const record = createSavedProjectRecord(found.config.projectName, fullConfig);
        const nextList = [record, ...savedProjects];
        commitProjectsList(nextList);
        loadWorkspaceIntoWorkbench(record.config, record.id);
        showToast('success', `Saved template copy "${record.name}" to My Projects`);
      } else {
        loadWorkspaceIntoWorkbench(fullConfig, null);
        showToast('success', `Loaded template: ${found.config.projectName}`);
      }
    },
    [savedProjects, commitProjectsList, loadWorkspaceIntoWorkbench, showToast]
  );

  const loadTemplateRef = useRef(handleLoadTemplate);
  useEffect(() => {
    loadTemplateRef.current = handleLoadTemplate;
  }, [handleLoadTemplate]);

  const handleProjectNameChange = useCallback((name: string) => {
    setProjectName(name);
    setIsDirty(true);
  }, []);

  const handleCodeChange = useCallback((nextCode: string) => {
    setCode(nextCode);
    setIsDirty(true);
  }, []);

  const handleAddComponent = useCallback(
    (type: string, x?: number, y?: number) => {
      const def = COMPONENT_MAP[type];
      if (!def) return;
      const offset = (components.length % 6) * 24;
      const newComp: PlacedComponent = {
        id: `${type.split('-')[0]}-${Date.now().toString(36).slice(-4)}`,
        type,
        x: x ?? 120 + offset,
        y: y ?? 80 + offset,
        rotation: 0,
        props: { ...(def.defaultProps || {}) },
      };
      const nextComps = [...components, newComp];
      setComponents(nextComps);
      setSelectedComponentId(newComp.id);
      setSelectedWireId(null);
      setIsDirty(true);
      pushHistory(nextComps, wires);
      setMobileSection('workspace');
    },
    [components, wires, pushHistory]
  );

  const handleMoveComponent = useCallback((id: string, x: number, y: number) => {
    setComponents((prev) => prev.map((c) => (c.id === id ? { ...c, x, y } : c)));
  }, []);

  const handleMoveCommit = useCallback(() => {
    setIsDirty(true);
    pushHistory(components, wires);
  }, [components, wires, pushHistory]);

  const handleUpdateComponentProps = useCallback(
    (id: string, patch: Record<string, string | number | boolean>) => {
      setComponents((prev) =>
        prev.map((c) => (c.id === id ? { ...c, props: { ...c.props, ...patch } } : c))
      );
      setIsDirty(true);
    },
    []
  );

  const handleRotateComponent = useCallback(
    (id: string) => {
      const nextComps = components.map((c) =>
        c.id === id ? { ...c, rotation: ((c.rotation || 0) + 90) % 360 } : c
      );
      setComponents(nextComps);
      setIsDirty(true);
      pushHistory(nextComps, wires);
    },
    [components, wires, pushHistory]
  );

  const handleDuplicateComponent = useCallback(
    (id: string) => {
      const target = components.find((c) => c.id === id);
      if (!target) return;
      const copy: PlacedComponent = {
        ...target,
        id: `${target.type.split('-')[0]}-${Date.now().toString(36).slice(-4)}`,
        x: target.x + 30,
        y: target.y + 30,
        props: { ...target.props },
      };
      const nextComps = [...components, copy];
      setComponents(nextComps);
      setSelectedComponentId(copy.id);
      setIsDirty(true);
      pushHistory(nextComps, wires);
    },
    [components, wires, pushHistory]
  );

  const handleDeleteComponent = useCallback(
    (id: string) => {
      const nextComps = components.filter((c) => c.id !== id);
      const nextWires = wires.filter((w) => w.fromComponentId !== id && w.toComponentId !== id);
      setComponents(nextComps);
      setWires(nextWires);
      if (selectedComponentId === id) setSelectedComponentId(null);
      setIsDirty(true);
      pushHistory(nextComps, nextWires);
    },
    [components, wires, selectedComponentId, pushHistory]
  );

  const handleAddWire = useCallback(
    (fromComponentId: string, fromPinId: string, toComponentId: string, toPinId: string) => {
      const exists = wires.some(
        (w) =>
          (w.fromComponentId === fromComponentId &&
            w.fromPinId === fromPinId &&
            w.toComponentId === toComponentId &&
            w.toPinId === toPinId) ||
          (w.fromComponentId === toComponentId &&
            w.fromPinId === toPinId &&
            w.toComponentId === fromComponentId &&
            w.toPinId === fromPinId)
      );
      if (exists) return;

      const nextWire: WireConnection = {
        id: `w-${Date.now().toString(36).slice(-5)}`,
        fromComponentId,
        fromPinId,
        toComponentId,
        toPinId,
        color: activeWireColor,
      };
      const nextWires = [...wires, nextWire];
      setWires(nextWires);
      setSelectedWireId(nextWire.id);
      setIsDirty(true);
      pushHistory(components, nextWires);
    },
    [wires, components, activeWireColor, pushHistory]
  );

  const handleDeleteWire = useCallback(
    (wireId: string) => {
      const nextWires = wires.filter((w) => w.id !== wireId);
      setWires(nextWires);
      if (selectedWireId === wireId) setSelectedWireId(null);
      setIsDirty(true);
      pushHistory(components, nextWires);
    },
    [wires, components, selectedWireId, pushHistory]
  );

  // External postMessage API listener for programmatic component placement & wire connections
  useEffect(() => {
    return attachPostMessageBridge({
      placeComponent: (params: PlaceComponentParams) => {
        const def = COMPONENT_MAP[params.type];
        if (!def) {
          return { ok: false, error: `Unknown component type: "${params.type}".` };
        }
        const currentComps = componentsRef.current;
        const requestedId = params.id;
        if (requestedId && currentComps.some((c) => c.id === requestedId)) {
          return { ok: false, error: `Component id "${requestedId}" already exists.` };
        }

        const offset = (currentComps.length % 6) * 24;
        const newComp: PlacedComponent = {
          id:
            requestedId ||
            `${params.type.split('-')[0]}-${Date.now().toString(36).slice(-4)}-${Math.random().toString(36).slice(2, 5)}`,
          type: params.type,
          x: params.x ?? 120 + offset,
          y: params.y ?? 80 + offset,
          rotation: params.rotation ?? 0,
          props: { ...(def.defaultProps || {}), ...(params.props || {}) },
        };

        const nextComps = [...currentComps, newComp];
        componentsRef.current = nextComps;
        setComponents(nextComps);
        setSelectedComponentId(newComp.id);
        setSelectedWireId(null);
        setIsDirty(true);
        pushHistory(nextComps, wiresRef.current);
        setActiveView('workbench');
        setMobileSection('workspace');
        showToast('success', `Placed ${def.shortName}`);
        return { ok: true, component: newComp };
      },
      connectWire: (params: ConnectWireParams) => {
        const currentComps = componentsRef.current;
        const currentWires = wiresRef.current;

        const fromComp = currentComps.find((c) => c.id === params.fromComponentId);
        const toComp = currentComps.find((c) => c.id === params.toComponentId);
        if (!fromComp) {
          return { ok: false, error: `Source component "${params.fromComponentId}" not found.` };
        }
        if (!toComp) {
          return { ok: false, error: `Target component "${params.toComponentId}" not found.` };
        }

        const fromDef = COMPONENT_MAP[fromComp.type];
        const toDef = COMPONENT_MAP[toComp.type];
        if (!fromDef?.pins.some((p) => p.id === params.fromPinId)) {
          return {
            ok: false,
            error: `Pin "${params.fromPinId}" does not exist on "${fromComp.id}".`,
          };
        }
        if (!toDef?.pins.some((p) => p.id === params.toPinId)) {
          return {
            ok: false,
            error: `Pin "${params.toPinId}" does not exist on "${toComp.id}".`,
          };
        }
        if (
          params.fromComponentId === params.toComponentId &&
          params.fromPinId === params.toPinId
        ) {
          return { ok: false, error: 'Cannot connect a pin to itself.' };
        }

        const exists = currentWires.some(
          (w) =>
            (w.fromComponentId === params.fromComponentId &&
              w.fromPinId === params.fromPinId &&
              w.toComponentId === params.toComponentId &&
              w.toPinId === params.toPinId) ||
            (w.fromComponentId === params.toComponentId &&
              w.fromPinId === params.toPinId &&
              w.toComponentId === params.fromComponentId &&
              w.toPinId === params.fromPinId)
        );
        if (exists) {
          return { ok: false, error: 'That wire connection already exists.' };
        }

        if (params.id && currentWires.some((w) => w.id === params.id)) {
          return { ok: false, error: `Wire id "${params.id}" already exists.` };
        }

        const nextWire: WireConnection = {
          id:
            params.id ||
            `w-${Date.now().toString(36).slice(-5)}-${Math.random().toString(36).slice(2, 5)}`,
          fromComponentId: params.fromComponentId,
          fromPinId: params.fromPinId,
          toComponentId: params.toComponentId,
          toPinId: params.toPinId,
          color: params.color || activeWireColorRef.current,
        };

        const nextWires = [...currentWires, nextWire];
        wiresRef.current = nextWires;
        setWires(nextWires);
        setSelectedWireId(nextWire.id);
        setIsDirty(true);
        pushHistory(currentComps, nextWires);
        setActiveView('workbench');
        setMobileSection('workspace');
        showToast('success', `Connected ${fromComp.id}.${params.fromPinId} → ${toComp.id}.${params.toPinId}`);
        return { ok: true, wire: nextWire };
      },
      removeComponent: (params: RemoveComponentParams) => {
        const currentComps = componentsRef.current;
        const target = currentComps.find((c) => c.id === params.id);
        if (!target) {
          return { ok: false, error: `Component "${params.id}" not found.` };
        }
        const nextComps = currentComps.filter((c) => c.id !== params.id);
        const nextWires = wiresRef.current.filter(
          (w) => w.fromComponentId !== params.id && w.toComponentId !== params.id
        );
        componentsRef.current = nextComps;
        wiresRef.current = nextWires;
        setComponents(nextComps);
        setWires(nextWires);
        if (selectedComponentIdRef.current === params.id) {
          setSelectedComponentId(null);
        }
        setIsDirty(true);
        pushHistory(nextComps, nextWires);
        showToast('success', `Removed ${target.id}`);
        return { ok: true, removedId: params.id };
      },
      updateComponentProps: (params: UpdateComponentPropsParams) => {
        const currentComps = componentsRef.current;
        const idx = currentComps.findIndex((c) => c.id === params.id);
        if (idx === -1) {
          return { ok: false, error: `Component "${params.id}" not found.` };
        }
        const updatedComp: PlacedComponent = {
          ...currentComps[idx],
          props: { ...currentComps[idx].props, ...params.props },
        };
        const nextComps = currentComps.map((c, i) => (i === idx ? updatedComp : c));
        componentsRef.current = nextComps;
        setComponents(nextComps);
        setSelectedComponentId(updatedComp.id);
        setIsDirty(true);
        pushHistory(nextComps, wiresRef.current);
        showToast('success', `Updated ${updatedComp.id}`);
        return { ok: true, component: updatedComp };
      },
      setArduinoCode: (params: SetArduinoCodeParams) => {
        setCode(params.code);
        setIsDirty(true);
        setActiveCodeTab('sketch');
        setActiveView('workbench');
        setMobileSection('code');
        showToast('success', 'Updated Arduino C++ sketch');
        return { ok: true };
      },
      loadStarterCircuit: (params: LoadStarterCircuitParams) => {
        const preset = CIRCUIT_PRESETS.find((p) => p.id === params.presetId);
        if (!preset) {
          return { ok: false, error: `Starter circuit "${params.presetId}" not found.` };
        }
        loadTemplateRef.current(params.presetId, false);
        setActiveView('workbench');
        setMobileSection('workspace');
        return { ok: true, presetName: preset.config.projectName };
      },
    });
  }, [pushHistory, showToast]);

  const handleApplyAiCode = useCallback(
    (nextCode: string) => {
      setCode(nextCode);
      setIsDirty(true);
      setActiveCodeTab('sketch');
      setActiveView('workbench');
      setMobileSection('code');
      showToast('success', 'Applied C++ code to sketch editor');
    },
    [showToast]
  );

  const handleUpdateWireColor = useCallback(
    (wireId: string, color: string) => {
      const nextWires = wires.map((w) => (w.id === wireId ? { ...w, color } : w));
      setWires(nextWires);
      setIsDirty(true);
      pushHistory(components, nextWires);
    },
    [wires, components, pushHistory]
  );

  const handleUndo = useCallback(() => {
    if (historyIndex <= 0) return;
    const target = history[historyIndex - 1];
    setHistoryIndex(historyIndex - 1);
    setComponents(target.components);
    setWires(target.wires);
    setSelectedComponentId(null);
    setSelectedWireId(null);
    setIsDirty(true);
  }, [history, historyIndex]);

  const handleRedo = useCallback(() => {
    if (historyIndex >= history.length - 1) return;
    const target = history[historyIndex + 1];
    setHistoryIndex(historyIndex + 1);
    setComponents(target.components);
    setWires(target.wires);
    setSelectedComponentId(null);
    setSelectedWireId(null);
    setIsDirty(true);
  }, [history, historyIndex]);

  const handleSaveWorkspaceJson = useCallback(() => {
    const slug = slugifyName(projectName);
    const jsonString = JSON.stringify(workspaceConfig, null, 2);
    triggerFileDownload(jsonString, `${slug}.json`, 'application/json');
    showToast('success', `Exported workspace & C++ code to ${slug}.json`);
  }, [workspaceConfig, projectName, showToast]);

  const handleApplyWorkspaceJson = useCallback(
    (jsonText: string): { ok: boolean; error?: string } => {
      try {
        const parsed = JSON.parse(jsonText) as Partial<WorkspaceConfig>;
        if (!Array.isArray(parsed.components) || !Array.isArray(parsed.wires)) {
          return { ok: false, error: 'JSON must contain "components" and "wires" arrays.' };
        }
        engineRef.current?.stop();
        const validComps = parsed.components.filter(
          (c) => c && typeof c.type === 'string' && COMPONENT_MAP[c.type]
        );
        setProjectName(parsed.projectName || 'Imported Workspace');
        setComponents(validComps);
        setWires(parsed.wires);
        if (typeof parsed.code === 'string') setCode(parsed.code);
        setSelectedComponentId(null);
        setSelectedWireId(null);
        setIsDirty(true);
        pushHistory(validComps, parsed.wires);
        setFitViewToken((t) => t + 1);
        showToast('success', `Loaded workspace (${validComps.length} parts, ${parsed.wires.length} traces)`);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Invalid JSON syntax' };
      }
    },
    [pushHistory, showToast]
  );

  const handleLoadJsonFile = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        const text = String(reader.result || '');
        const res = handleApplyWorkspaceJson(text);
        if (!res.ok) {
          showToast('error', res.error || 'Could not parse workspace JSON file.');
        }
      };
      reader.onerror = () => showToast('error', 'Failed to read selected file.');
      reader.readAsText(file);
    },
    [handleApplyWorkspaceJson, showToast]
  );

  // Separate Action 1: Compile C++ only
  const handleCompileOnly = useCallback(() => {
    const result = compileCppToIntelHex(code, components, projectName);
    setCompileResult(result);
    setCompiledCodeSnapshot(code);
    setActiveCodeTab('hex');
    setMobileSection('code');

    if (result.success) {
      showToast(
        'success',
        `Compiled ${result.targetChip} (${result.flashUsedBytes} B flash). Click HEX to download.`
      );
    } else {
      const errCount = result.diagnostics.filter((d) => d.severity === 'error').length;
      showToast('error', `Compile failed with ${errCount} error${errCount === 1 ? '' : 's'}.`);
    }
  }, [code, components, projectName, showToast]);

  // Separate Action 2: Download Intel HEX firmware file
  const handleExportHex = useCallback(() => {
    let targetResult = compileResult;
    if (!targetResult || !targetResult.success || compiledCodeSnapshot !== code) {
      targetResult = compileCppToIntelHex(code, components, projectName);
      setCompileResult(targetResult);
      setCompiledCodeSnapshot(code);
    }

    if (targetResult.success && targetResult.hexContent) {
      triggerFileDownload(
        targetResult.hexContent,
        targetResult.hexFileName,
        'application/octet-stream'
      );
      showToast('success', `Downloaded ${targetResult.hexFileName} for flashing`);
    } else {
      setActiveCodeTab('hex');
      setMobileSection('code');
      const errCount = targetResult.diagnostics.filter((d) => d.severity === 'error').length;
      showToast(
        'error',
        `Cannot export HEX: fix ${errCount} C++ compile error${errCount === 1 ? '' : 's'} first.`
      );
    }
  }, [compileResult, compiledCodeSnapshot, code, components, projectName, showToast]);

  const hasValidHex = Boolean(compileResult?.success && compiledCodeSnapshot === code);

  const handleOpenFlashBuildModal = useCallback(
    (tab: FlashBuildTab = 'flash') => {
      if (!compileResult || compiledCodeSnapshot !== code) {
        const result = compileCppToIntelHex(code, components, projectName);
        setCompileResult(result);
        setCompiledCodeSnapshot(code);
      }
      setFlashModalTab(tab);
      setFlashModalOpen(true);
    },
    [compileResult, compiledCodeSnapshot, code, components, projectName]
  );

  const handleDownloadBomCsv = useCallback(
    (csvText: string, fileName: string) => {
      triggerFileDownload(csvText, fileName, 'text/csv;charset=utf-8');
      showToast('success', `Exported ${fileName}`);
    },
    [showToast]
  );

  const activeProjectSummary = `${projectName} (${components.length} parts, ${wires.length} traces)`;

  const handleOpenPrivacyPolicyFromModal = useCallback(() => {
    setActiveView('webpage');
    if (typeof window !== 'undefined') {
      window.location.hash = '#privacy-policy';
    }
  }, []);

  if (activeView === 'webpage') {
    return (
      <MotionConfig reducedMotion="user">
        <SukartronicsWebpage
          isDark={isDark}
          onToggleTheme={() => setIsDark((d) => !d)}
          onLaunchWorkbench={() => setActiveView('workbench')}
          onLaunchWithTemplate={(presetId) => {
            handleLoadTemplate(presetId, false);
            setActiveView('workbench');
          }}
          onLaunchWithComponent={(componentType) => {
            handleAddComponent(componentType);
            setActiveView('workbench');
          }}
          savedProjectsCount={savedProjects.length}
          adBanners={adBanners}
          adsenseConfig={adsenseConfig}
          onOpenSupportModal={() => setSupportModalOpen(true)}
        />

        <FeedbackSupportModal
          open={supportModalOpen}
          onClose={() => setSupportModalOpen(false)}
          onOpenPrivacyPolicy={handleOpenPrivacyPolicyFromModal}
          activeProjectSummary={activeProjectSummary}
        />

        <AnimatePresence>
          {toast && (
            <motion.div
              key="webpage-toast"
              role="status"
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className={`fixed bottom-4 right-4 z-50 flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-xs font-medium shadow-2xl border ${
                toast.kind === 'success'
                  ? 'bg-zinc-950 text-zinc-100 border-amber-500/40'
                  : 'bg-red-950 text-red-100 border-red-500/50'
              }`}
            >
              {toast.kind === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              )}
              <span>{toast.message}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-[var(--sk-bg)] text-[var(--sk-ink)]">
      <WorkspaceHeader
        projectName={projectName}
        isSavedProject={Boolean(activeProjectId)}
        isDirty={isDirty}
        savedCount={savedProjects.length}
        onProjectNameChange={handleProjectNameChange}
        onOpenProjectsModal={() => {
          setProjectsModalTab(savedProjects.length > 0 ? 'projects' : 'new');
          setProjectsModalOpen(true);
        }}
        onLoadStarterCircuit={(presetId) => handleLoadTemplate(presetId, false)}
        onSaveProject={handleSaveCurrentProject}
        onSaveJson={handleSaveWorkspaceJson}
        onLoadJsonFile={handleLoadJsonFile}
        onCompile={handleCompileOnly}
        onOpenFlashBuildModal={() => handleOpenFlashBuildModal('flash')}
        hasValidHex={hasValidHex}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
        onOpenSupportModal={() => setSupportModalOpen(true)}
        chatOpen={chatOpen}
        onToggleChat={handleToggleChat}
        tasksOpen={tasksOpen}
        onToggleTasks={handleToggleTasks}
        tasksConnected={tasksConnected}
        onGoHome={() => setActiveView('webpage')}
      />

      {/* Mobile Section Tabs */}
      <div className="lg:hidden flex items-center bg-[var(--sk-surface)] border-b border-[var(--sk-border)] shrink-0">
        {(
          [
            { id: 'components', label: 'Parts', icon: <Layers className="w-3.5 h-3.5 shrink-0" /> },
            { id: 'workspace', label: 'Breadboard', icon: <Cpu className="w-3.5 h-3.5 shrink-0" /> },
            { id: 'code', label: 'C++ Code', icon: <Code2 className="w-3.5 h-3.5 shrink-0" /> },
          ] as const
        ).map((tab) => {
          const active = mobileSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMobileSection(tab.id)}
              className={`flex-1 min-w-0 inline-flex items-center justify-center gap-1.5 px-2 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
                active
                  ? 'border-[#E9AA4B] text-[#B86B11] dark:text-[#E9AA4B]'
                  : 'border-transparent text-[var(--sk-ink-muted)]'
              }`}
            >
              {tab.icon}
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main 3-Pane Precision Hardware Workbench */}
      <main className="flex-1 flex min-h-0 overflow-hidden">
        {/* SECTION 1: Searchable Components & ICs Catalog */}
        <div
          className={`${
            mobileSection === 'components' ? 'flex w-full' : 'hidden'
          } lg:flex lg:w-[258px] xl:w-[288px] 2xl:w-[310px] shrink-0 h-full min-h-0 flex-col`}
        >
          <ComponentLibrary
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
            onQuickAdd={(type) => handleAddComponent(type)}
          />
        </div>

        {/* SECTION 2: Drag-and-Drop Circuit Canvas with Obstacle-Avoiding Under-Layer Wiring */}
        <div
          className={`${
            mobileSection === 'workspace' ? 'flex w-full' : 'hidden'
          } lg:flex flex-1 min-w-0 h-full min-h-0 flex-col`}
        >
          <CircuitCanvas
            components={components}
            wires={wires}
            snapshot={snapshot}
            ercReport={ercReport}
            fitViewToken={fitViewToken}
            selectedComponentId={selectedComponentId}
            selectedWireId={selectedWireId}
            activeWireColor={activeWireColor}
            canUndo={historyIndex > 0}
            canRedo={historyIndex < history.length - 1}
            audioEnabled={audioEnabled}
            onSelectComponent={setSelectedComponentId}
            onSelectWire={setSelectedWireId}
            onChangeWireColor={setActiveWireColor}
            onDropNewComponent={(type, x, y) => handleAddComponent(type, x, y)}
            onMoveComponent={handleMoveComponent}
            onMoveCommit={handleMoveCommit}
            onUpdateComponentProps={handleUpdateComponentProps}
            onRotateComponent={handleRotateComponent}
            onDuplicateComponent={handleDuplicateComponent}
            onDeleteComponent={handleDeleteComponent}
            onAddWire={handleAddWire}
            onDeleteWire={handleDeleteWire}
            onUpdateWireColor={handleUpdateWireColor}
            onStartSim={() => {
              setSerialLogs([]);
              engineRef.current?.start();
            }}
            onPauseSim={() => engineRef.current?.pause()}
            onResumeSim={() => engineRef.current?.resume()}
            onStopSim={() => engineRef.current?.stop()}
            onRestartSim={() => {
              setSerialLogs([]);
              engineRef.current?.start();
            }}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onToggleAudio={() => {
              const next = !audioEnabled;
              setAudioEnabled(next);
              engineRef.current?.setAudioEnabled(next);
            }}
            onLoadStarterCircuit={(presetId) => handleLoadTemplate(presetId, false)}
          />
        </div>

        {/* SECTION 3: Microcontroller C++ Code, JSON, Serial & Intel HEX */}
        <div
          className={`${
            mobileSection === 'code' ? 'flex w-full' : 'hidden'
          } lg:flex lg:w-[344px] xl:w-[404px] 2xl:w-[448px] shrink-0 h-full min-h-0 flex-col`}
        >
          <CodeWorkbench
            code={code}
            onCodeChange={handleCodeChange}
            workspaceConfig={workspaceConfig}
            onApplyWorkspaceJson={handleApplyWorkspaceJson}
            serialLogs={serialLogs}
            onClearSerial={() => setSerialLogs([])}
            onSendSerial={(msg) => engineRef.current?.pushSerialInput(msg)}
            compileResult={compileResult}
            onCompile={handleCompileOnly}
            onExportHex={handleExportHex}
            onOpenFlashBuildModal={handleOpenFlashBuildModal}
            onSaveWorkspaceJson={handleSaveWorkspaceJson}
            activeTab={activeCodeTab}
            onTabChange={setActiveCodeTab}
          />
        </div>
      </main>

      {/* Sukartronics Projects & Starter Templates Modal */}
      <ProjectsModal
        open={projectsModalOpen}
        initialTab={projectsModalTab}
        projects={savedProjects}
        activeProjectId={activeProjectId}
        currentProjectName={projectName}
        isDirty={isDirty}
        onClose={() => setProjectsModalOpen(false)}
        onCreateProject={handleCreateProject}
        onOpenProject={handleOpenSavedProject}
        onSaveCurrentProject={handleSaveCurrentProject}
        onSaveCurrentAsNew={handleSaveCurrentAsNew}
        onRenameProject={handleRenameSavedProject}
        onDuplicateProject={handleDuplicateSavedProject}
        onDeleteProject={handleDeleteSavedProject}
        onExportProjectJson={handleExportSavedProjectJson}
        onLoadTemplate={handleLoadTemplate}
      />

      {/* Hardware Export Bridge: Intel HEX, AVRDUDE CLI, Web Serial & BOM Modal */}
      <FlashBuildModal
        open={flashModalOpen}
        initialTab={flashModalTab}
        projectName={projectName}
        components={components}
        compileResult={compileResult}
        hasValidHex={hasValidHex}
        onClose={() => setFlashModalOpen(false)}
        onCompile={handleCompileOnly}
        onDownloadHex={handleExportHex}
        onDownloadCsv={handleDownloadBomCsv}
      />

      {/* Feedback, Bug Report & Privacy Summary Modal */}
      <FeedbackSupportModal
        open={supportModalOpen}
        onClose={() => setSupportModalOpen(false)}
        onOpenPrivacyPolicy={handleOpenPrivacyPolicyFromModal}
        activeProjectSummary={activeProjectSummary}
      />

      {/* Interactive Circuit Chat Assistant */}
      <CircuitChatPanel
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        projectName={projectName}
        components={components}
        wires={wires}
        code={code}
        ercReport={ercReport}
        compileResult={compileResult}
        serialLogs={serialLogs}
        selectedComponentId={selectedComponentId}
        activeCodeTab={activeCodeTab}
        onApplyCode={handleApplyAiCode}
        onSendToTasks={handleSendToTasks}
      />

      {/* Google Tasks Bench Checklist Drawer */}
      <GoogleTasksPanel
        open={tasksOpen}
        onClose={() => setTasksOpen(false)}
        projectName={projectName}
        components={components}
        wires={wires}
        ercReport={ercReport}
        compileResult={compileResult}
        code={code}
        incomingDraft={taskDraft}
        onConsumeDraft={handleConsumeTaskDraft}
        onNotify={handleTasksNotify}
        onAuthChange={setTasksConnected}
      />

      {/* Non-Intrusive Feedback Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key="workbench-toast"
            role="status"
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-medium shadow-2xl border backdrop-blur-md whitespace-nowrap ${
              toast.kind === 'success'
                ? 'bg-[#0D1118]/95 text-[#F2F4F8] border-[#E9AA4B]/40'
                : 'bg-red-950/95 text-red-100 border-red-500/50'
            }`}
          >
            {toast.kind === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-[#14C99A] shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            )}
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
    </MotionConfig>
  );
}
