import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FilePlus2,
  FolderOpen,
  Layers,
  Pencil,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { CIRCUIT_PRESETS } from '../data/presets';
import { NewProjectBaseId, SavedProject } from '../types/circuit';
import { NEW_PROJECT_BASES } from '../utils/projectStorage';

export type ProjectsModalTab = 'projects' | 'new' | 'templates';

interface ProjectsModalProps {
  open: boolean;
  initialTab: ProjectsModalTab;
  projects: SavedProject[];
  activeProjectId: string | null;
  currentProjectName: string;
  isDirty: boolean;
  onClose: () => void;
  onCreateProject: (name: string, baseId: NewProjectBaseId) => void;
  onOpenProject: (projectId: string) => void;
  onSaveCurrentProject: () => void;
  onSaveCurrentAsNew: (name: string) => void;
  onRenameProject: (projectId: string, newName: string) => void;
  onDuplicateProject: (projectId: string) => void;
  onDeleteProject: (projectId: string) => void;
  onExportProjectJson: (project: SavedProject) => void;
  onLoadTemplate: (presetId: string, saveToLibrary: boolean) => void;
}

function formatRelativeTime(isoDate: string): string {
  const ts = new Date(isoDate).getTime();
  if (Number.isNaN(ts)) return 'Recently';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(isoDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export const ProjectsModal: React.FC<ProjectsModalProps> = ({
  open,
  initialTab,
  projects,
  activeProjectId,
  currentProjectName,
  isDirty,
  onClose,
  onCreateProject,
  onOpenProject,
  onSaveCurrentProject,
  onSaveCurrentAsNew,
  onRenameProject,
  onDuplicateProject,
  onDeleteProject,
  onExportProjectJson,
  onLoadTemplate,
}) => {
  const [tab, setTab] = useState<ProjectsModalTab>(initialTab);
  const [search, setSearch] = useState('');
  const [newName, setNewName] = useState('');
  const [selectedBase, setSelectedBase] = useState<NewProjectBaseId>('arduino-uno');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setSearch('');
      setNewName('');
      setRenamingId(null);
      setConfirmDeleteId(null);
    }
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.targetBoard.toLowerCase().includes(q)
    );
  }, [projects, search]);

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newName.trim() || `My Circuit ${projects.length + 1}`;
    onCreateProject(cleaned, selectedBase);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="projects-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sukartronics-projects-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[2px]"
          onClick={onClose}
        >
          <motion.div
            key="projects-modal-dialog"
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30, mass: 0.75 }}
            className="w-full max-w-3xl max-h-[85vh] flex flex-col rounded-xl bg-[#FAF9F6] dark:bg-[#12161F] border border-zinc-200 dark:border-[#262F3F] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-[#222936] flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2
              id="sukartronics-projects-title"
              className="font-display text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-50"
            >
              Sukartronics Projects
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 truncate">
              Create, save, and organize your circuits locally in this browser, or launch a starter lab.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close projects modal"
            className="p-2 rounded-lg text-zinc-500 dark:text-zinc-400 hover:bg-zinc-200/70 dark:hover:bg-[#1D2432] hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Segmented Navigation Bar */}
        <div className="px-6 py-3 border-b border-zinc-200 dark:border-[#222936] bg-[#F4F3EF]/80 dark:bg-[#0E1218] flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-zinc-200/75 dark:bg-[#19202C]">
            {(
              [
                { id: 'projects', label: `My Projects (${projects.length})`, icon: <FolderOpen className="w-3.5 h-3.5" /> },
                { id: 'new', label: 'New Project', icon: <FilePlus2 className="w-3.5 h-3.5" /> },
                { id: 'templates', label: `Templates (${CIRCUIT_PRESETS.length})`, icon: <Layers className="w-3.5 h-3.5" /> },
              ] as const
            ).map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-[#0B0E14] text-zinc-950 dark:text-amber-400 shadow-sm'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              onSaveCurrentProject();
              setTab('projects');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>
              {activeProjectId ? (isDirty ? 'Save Current Changes' : 'Save Current') : 'Save Open Workbench'}
            </span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* TAB 1: MY PROJECTS */}
          {tab === 'projects' && (
            <div className="space-y-4">
              {projects.length > 0 && (
                <div className="relative">
                  <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filter saved projects by name or board..."
                    className="w-full pl-9 pr-3 py-2 rounded-lg text-xs bg-white dark:bg-[#0C1016] border border-zinc-200 dark:border-[#242D3D] text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-amber-500/70"
                  />
                </div>
              )}

              {projects.length === 0 ? (
                <div className="py-12 px-6 text-center rounded-xl border border-dashed border-zinc-300 dark:border-[#2A3446]">
                  <p className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    No Saved Projects Yet
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1.5 max-w-md mx-auto">
                    Save your current workbench (&ldquo;{currentProjectName}&rdquo;) to keep your circuit and C++ code stored locally, or create a brand-new project.
                  </p>
                  <div className="mt-5 flex items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => onSaveCurrentAsNew(currentProjectName)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 transition-colors cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      Save Current Workbench
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('new')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold border border-zinc-300 dark:border-[#2C3648] text-zinc-800 dark:text-zinc-200 hover:bg-zinc-200/60 dark:hover:bg-[#1B2230] transition-colors cursor-pointer"
                    >
                      <FilePlus2 className="w-3.5 h-3.5" />
                      Create New Project
                    </button>
                  </div>
                </div>
              ) : filteredProjects.length === 0 ? (
                <div className="py-10 text-center text-xs text-zinc-500 dark:text-zinc-400">
                  No saved projects match &ldquo;{search}&rdquo;.
                </div>
              ) : (
                <div className="divide-y divide-zinc-200 dark:divide-[#202736] border border-zinc-200 dark:border-[#232B3A] rounded-xl bg-white dark:bg-[#0E1219]">
                  {filteredProjects.map((project) => {
                    const isActive = project.id === activeProjectId;
                    const isRenaming = renamingId === project.id;
                    const isConfirmingDelete = confirmDeleteId === project.id;

                    return (
                      <div
                        key={project.id}
                        className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-zinc-50 dark:hover:bg-[#141A24] transition-colors"
                      >
                        <div className="min-w-0 flex-1">
                          {isRenaming ? (
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                const trimmed = renameDraft.trim();
                                if (trimmed) onRenameProject(project.id, trimmed);
                                setRenamingId(null);
                              }}
                              className="flex items-center gap-1.5"
                            >
                              <input
                                type="text"
                                value={renameDraft}
                                onChange={(e) => setRenameDraft(e.target.value)}
                                autoFocus
                                className="px-2 py-1 text-xs font-medium rounded-md bg-white dark:bg-[#0A0D13] border border-amber-500 text-zinc-900 dark:text-zinc-100 focus:outline-none w-56"
                              />
                              <button
                                type="submit"
                                className="p-1 rounded-md bg-amber-500 text-zinc-950 hover:bg-amber-400 cursor-pointer"
                                title="Confirm rename"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setRenamingId(null)}
                                className="p-1 rounded-md text-zinc-500 hover:bg-zinc-200 dark:hover:bg-[#222A3A] cursor-pointer"
                                title="Cancel rename"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </form>
                          ) : (
                            <div className="flex items-center gap-2 min-w-0">
                              <button
                                type="button"
                                onClick={() => {
                                  onOpenProject(project.id);
                                  onClose();
                                }}
                                className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 hover:text-amber-600 dark:hover:text-amber-400 truncate text-left cursor-pointer"
                              >
                                {project.name}
                              </button>
                              {isActive && (
                                <span className="text-[11px] font-medium text-teal-600 dark:text-teal-400 shrink-0">
                                  · Open
                                </span>
                              )}
                            </div>
                          )}

                          {/* Clean Unboxed Metadata */}
                          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400 font-mono tabular-nums">
                            <span className="font-sans font-medium text-zinc-600 dark:text-zinc-300">
                              {project.targetBoard}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{project.config.components.length} parts</span>
                            <span aria-hidden="true">·</span>
                            <span>{project.config.wires.length} traces</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-sans">Saved {formatRelativeTime(project.updatedAt)}</span>
                          </div>
                        </div>

                        {/* Project Row Actions */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              onOpenProject(project.id);
                              onClose();
                            }}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-zinc-900 dark:bg-[#1E2634] hover:bg-amber-500 hover:text-zinc-950 text-zinc-100 transition-colors cursor-pointer"
                          >
                            Open
                          </button>
                          <button
                            type="button"
                            title="Rename project"
                            onClick={() => {
                              setRenamingId(project.id);
                              setRenameDraft(project.name);
                              setConfirmDeleteId(null);
                            }}
                            className="p-1.5 rounded-lg text-zinc-500 dark:text-zinc-400 hover:bg-zinc-200/70 dark:hover:bg-[#1F2735] hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Duplicate project"
                            onClick={() => onDuplicateProject(project.id)}
                            className="p-1.5 rounded-lg text-zinc-500 dark:text-zinc-400 hover:bg-zinc-200/70 dark:hover:bg-[#1F2735] hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Download project JSON"
                            onClick={() => onExportProjectJson(project)}
                            className="p-1.5 rounded-lg text-zinc-500 dark:text-zinc-400 hover:bg-zinc-200/70 dark:hover:bg-[#1F2735] hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          {isConfirmingDelete ? (
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteProject(project.id);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-red-600 hover:bg-red-500 text-white transition-colors cursor-pointer"
                            >
                              Confirm Delete
                            </button>
                          ) : (
                            <button
                              type="button"
                              title="Delete project"
                              onClick={() => setConfirmDeleteId(project.id)}
                              className="p-1.5 rounded-lg text-zinc-500 dark:text-zinc-400 hover:bg-red-500/15 hover:text-red-500 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: CREATE NEW PROJECT */}
          {tab === 'new' && (
            <form onSubmit={handleCreateSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="new-project-name-input"
                  className="block text-xs font-semibold text-zinc-700 dark:text-zinc-200 mb-1.5"
                >
                  Project Name
                </label>
                <input
                  id="new-project-name-input"
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder={`e.g. Smart Motor Controller or Circuit ${projects.length + 1}`}
                  autoFocus
                  className="w-full px-3.5 py-2.5 rounded-lg text-sm bg-white dark:bg-[#0B0F15] border border-zinc-300 dark:border-[#283142] text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <span className="block text-xs font-semibold text-zinc-700 dark:text-zinc-200 mb-2">
                  Starting Hardware Base
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {NEW_PROJECT_BASES.map((base) => {
                    const active = selectedBase === base.id;
                    return (
                      <button
                        key={base.id}
                        type="button"
                        onClick={() => setSelectedBase(base.id)}
                        className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                          active
                            ? 'bg-amber-500/10 border-amber-500 dark:border-amber-500'
                            : 'bg-white dark:bg-[#0E1219] border-zinc-200 dark:border-[#232B3A] hover:border-zinc-400 dark:hover:border-[#37435A]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                            {base.name}
                          </span>
                          <span className="text-[11px] font-mono text-amber-600 dark:text-amber-400">
                            {base.boardLabel}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1.5 leading-relaxed">
                          {base.summary}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-zinc-200 dark:border-[#222936]">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-[#1D2432] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 transition-colors cursor-pointer"
                >
                  <FilePlus2 className="w-3.5 h-3.5" />
                  Create &amp; Save Project
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: STARTER TEMPLATES */}
          {tab === 'templates' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {CIRCUIT_PRESETS.map((preset) => (
                <div
                  key={preset.id}
                  className="p-4 rounded-xl bg-white dark:bg-[#0E1219] border border-zinc-200 dark:border-[#232B3A] flex flex-col justify-between gap-3"
                >
                  <div>
                    <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      {preset.name}
                    </h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
                      {preset.summary}
                    </p>
                    <div className="mt-2 text-[11px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                      <span>{preset.config.components.length} parts</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{preset.config.wires.length} traces</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-zinc-100 dark:border-[#1E2533]">
                    <button
                      type="button"
                      onClick={() => {
                        onLoadTemplate(preset.id, false);
                        onClose();
                      }}
                      className="flex-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-zinc-900 dark:bg-[#1D2533] hover:bg-zinc-800 dark:hover:bg-[#273144] text-zinc-100 transition-colors cursor-pointer"
                    >
                      Open Template
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onLoadTemplate(preset.id, true);
                        onClose();
                      }}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Save Copy
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
      )}
    </AnimatePresence>
  );
};
