import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Code2, Cpu, Layers } from 'lucide-react';
import { CircuitCanvas } from './components/CircuitCanvas';
import { CodeTab, CodeWorkbench } from './components/CodeWorkbench';
import { ComponentLibrary } from './components/ComponentLibrary';
import { ProjectsModal, ProjectsModalTab } from './components/ProjectsModal';
import { SukartronicsWebpage } from './components/SukartronicsWebpage';
import { WorkspaceHeader } from './components/WorkspaceHeader';
import { COMPONENT_MAP, WIRE_COLORS } from './data/componentsCatalog';
import { CIRCUIT_PRESETS } from './data/presets';
import { CircuitSimulatorEngine } from './engine/cppSimulator';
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
import {
  AdBannerId,
  AdBannerSlotData,
  DEFAULT_AD_BANNERS,
  loadAdBanners,
  saveAdBanners,
} from './utils/adBannerStorage';
import {
  AdSenseConfig,
  ensureAdSenseScriptLoaded,
  loadAdSenseConfig,
  saveAdSenseConfig,
} from './utils/adsense';
import {
  createSavedProjectRecord,
  getStoredActiveProjectId,
  loadSavedProjects,
  NEW_PROJECT_BASES,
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
  return (
    (name || 'sukartronics_project')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '') || 'sukartronics_project'
  );
}

const INITIAL_PRESET = CIRCUIT_PRESETS[0];

export default function App() {
  const initialHydration = useMemo(() => {
    const saved = loadSavedProjects();
    const lastId = getStoredActiveProjectId();
    const matched = lastId ? saved.find((p) => p.id === lastId) || null : null;
    return { saved, matched };
  }, []);

  const [isDark, setIsDark] = useState(true);
  const [activeView, setActiveView] = useState<'webpage' | 'workbench'>('webpage');
  const [adBanners, setAdBanners] = useState<AdBannerSlotData[]>(() => loadAdBanners());
  const [adsenseConfig, setAdsenseConfig] = useState<AdSenseConfig>(() => loadAdSenseConfig());

  // Saved browser localStorage projects state
  const [savedProjects, setSavedProjects] = useState<SavedProject[]>(initialHydration.saved);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(
    initialHydration.matched?.id ?? null
  );
  const [isDirty, setIsDirty] = useState(false);
  const [projectsModalOpen, setProjectsModalOpen] = useState(false);
  const [projectsModalTab, setProjectsModalTab] = useState<ProjectsModalTab>('projects');

  // Active workbench circuit & C++ code state
  const [projectName, setProjectName] = useState(
    initialHydration.matched?.name ?? INITIAL_PRESET.config.projectName
  );
  const [components, setComponents] = useState<PlacedComponent[]>(
    initialHydration.matched?.config.components ?? INITIAL_PRESET.config.components
  );
  const [wires, setWires] = useState<WireConnection[]>(
    initialHydration.matched?.config.wires ?? INITIAL_PRESET.config.wires
  );
  const [code, setCode] = useState<string>(
    initialHydration.matched?.config.code ?? INITIAL_PRESET.config.code
  );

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

  const [history, setHistory] = useState<CircuitHistoryState[]>([
    {
      components: initialHydration.matched?.config.components ?? INITIAL_PRESET.config.components,
      wires: initialHydration.matched?.config.wires ?? INITIAL_PRESET.config.wires,
    },
  ]);
  const [historyIndex, setHistoryIndex] = useState(0);

  const pushHistory = useCallback(
    (nextComponents: PlacedComponent[], nextWires: WireConnection[]) => {
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIndex + 1);
        return [...sliced, { components: nextComponents, wires: nextWires }].slice(-40);
      });
      setHistoryIndex((idx) => Math.min(idx + 1, 39));
    },
    [historyIndex]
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

  const handleSaveAdBanner = useCallback(
    (updated: AdBannerSlotData) => {
      setAdBanners((prev) => {
        const next = prev.map((b) => (b.id === updated.id ? updated : b));
        const ok = saveAdBanners(next);
        if (!ok) {
          showToast('error', 'Browser storage is full. Try a smaller banner image.');
        } else {
          showToast(
            'success',
            updated.published
              ? `Published Ad Banner ${updated.slotNumber} (${updated.sponsorName})`
              : `Paused Ad Banner ${updated.slotNumber}`
          );
        }
        return next;
      });
    },
    [showToast]
  );

  const handleResetAdBanner = useCallback(
    (id: AdBannerId) => {
      const def = DEFAULT_AD_BANNERS.find((b) => b.id === id);
      if (!def) return;
      setAdBanners((prev) => {
        const next = prev.map((b) => (b.id === id ? { ...def, updatedAt: new Date().toISOString() } : b));
        saveAdBanners(next);
        return next;
      });
      showToast('success', `Reset Ad Banner ${def.slotNumber} to default`);
    },
    [showToast]
  );

  const handleTrackAdClick = useCallback((id: AdBannerId) => {
    setAdBanners((prev) => {
      const next = prev.map((b) => (b.id === id ? { ...b, clicks: b.clicks + 1 } : b));
      saveAdBanners(next);
      return next;
    });
  }, []);

  const handleSaveAllAdSense = useCallback(
    (nextConfig: AdSenseConfig, slotIds: Record<AdBannerId, string>) => {
      setAdsenseConfig(nextConfig);
      saveAdSenseConfig(nextConfig);
      ensureAdSenseScriptLoaded(nextConfig.clientId);

      setAdBanners((prev) => {
        const next = prev.map((banner) => {
          const slot = (slotIds[banner.id] || '').trim();
          if (slot) {
            return {
              ...banner,
              published: true,
              adMode: 'adsense' as const,
              adsenseSlotId: slot,
              updatedAt: new Date().toISOString(),
            };
          }
          return {
            ...banner,
            adsenseSlotId: '',
          };
        });
        saveAdBanners(next);
        return next;
      });

      const activeSlots = Object.values(slotIds).filter((s) => s.trim().length > 0).length;
      showToast(
        'success',
        `Connected Google AdSense (${nextConfig.clientId}) across ${activeSlots} banner${activeSlots === 1 ? '' : 's'}`
      );
    },
    [showToast]
  );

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

  if (activeView === 'webpage') {
    return (
      <>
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
          onSaveAdBanner={handleSaveAdBanner}
          onSaveAllAdSense={handleSaveAllAdSense}
          onResetAdBanner={handleResetAdBanner}
          onTrackAdClick={handleTrackAdClick}
        />

        {toast && (
          <div
            role="status"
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
          </div>
        )}
      </>
    );
  }

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#F4F3EF] dark:bg-[#0B0E13] text-zinc-900 dark:text-zinc-100">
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
        onSaveProject={handleSaveCurrentProject}
        onSaveJson={handleSaveWorkspaceJson}
        onLoadJsonFile={handleLoadJsonFile}
        onCompile={handleCompileOnly}
        onExportHex={handleExportHex}
        hasValidHex={hasValidHex}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
        onGoHome={() => setActiveView('webpage')}
      />

      {/* Mobile Section Tabs */}
      <div className="lg:hidden flex items-center bg-[#FAF9F6] dark:bg-[#10141B] border-b border-zinc-200 dark:border-[#222936] shrink-0">
        {(
          [
            { id: 'components', label: 'Components & ICs', icon: <Layers className="w-3.5 h-3.5" /> },
            { id: 'workspace', label: 'Workspace', icon: <Cpu className="w-3.5 h-3.5" /> },
            { id: 'code', label: 'C++ Code', icon: <Code2 className="w-3.5 h-3.5" /> },
          ] as const
        ).map((tab) => {
          const active = mobileSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMobileSection(tab.id)}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
                active
                  ? 'border-amber-500 text-amber-600 dark:text-amber-400'
                  : 'border-transparent text-zinc-500 dark:text-zinc-400'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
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
          } lg:flex lg:w-[300px] xl:w-[322px] shrink-0 h-full flex-col`}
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
          } lg:flex flex-1 min-w-0 h-full`}
        >
          <CircuitCanvas
            components={components}
            wires={wires}
            snapshot={snapshot}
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
          />
        </div>

        {/* SECTION 3: Microcontroller C++ Code, JSON, Serial & Intel HEX */}
        <div
          className={`${
            mobileSection === 'code' ? 'flex w-full' : 'hidden'
          } lg:flex lg:w-[400px] xl:w-[464px] shrink-0 h-full flex-col`}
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

      {/* Non-Intrusive Feedback Toast */}
      {toast && (
        <div
          role="status"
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
        </div>
      )}
    </div>
  );
}
