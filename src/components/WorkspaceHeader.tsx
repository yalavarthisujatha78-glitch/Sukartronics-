import React, { useEffect, useRef, useState } from 'react';
import {
  CheckSquare,
  ChevronDown,
  Cpu,
  Download,
  FileJson,
  FolderKanban,
  FolderOpen,
  Hammer,
  MessageSquare,
  MessageSquareHeart,
  Moon,
  Save,
  Sun,
  X,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { CIRCUIT_PRESETS, FEATURED_STARTER_CIRCUITS } from '../data/presets';

interface WorkspaceHeaderProps {
  projectName: string;
  isSavedProject: boolean;
  isDirty: boolean;
  savedCount: number;
  onProjectNameChange: (name: string) => void;
  onOpenProjectsModal: () => void;
  onLoadStarterCircuit: (presetId: string) => void;
  onSaveProject: () => void;
  onSaveJson: () => void;
  onLoadJsonFile: (file: File) => void;
  onCompile: () => void;
  onOpenFlashBuildModal: () => void;
  hasValidHex: boolean;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenSupportModal: () => void;
  chatOpen: boolean;
  onToggleChat: () => void;
  tasksOpen: boolean;
  onToggleTasks: () => void;
  tasksConnected?: boolean;
  onGoHome?: () => void;
}

export const WorkspaceHeader: React.FC<WorkspaceHeaderProps> = ({
  projectName,
  isSavedProject,
  isDirty,
  savedCount,
  onProjectNameChange,
  onOpenProjectsModal,
  onLoadStarterCircuit,
  onSaveProject,
  onSaveJson,
  onLoadJsonFile,
  onCompile,
  onOpenFlashBuildModal,
  hasValidHex,
  isDark,
  onToggleTheme,
  onOpenSupportModal,
  chatOpen,
  onToggleChat,
  tasksOpen,
  onToggleTasks,
  tasksConnected = false,
  onGoHome,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [starterModalOpen, setStarterModalOpen] = useState(false);

  const extraPresets = CIRCUIT_PRESETS.filter((p) => !p.featuredStarter);

  useEffect(() => {
    if (!starterModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setStarterModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [starterModalOpen]);

  const toolBtnBase =
    'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer';
  const toolBtnIdle =
    'text-[var(--sk-ink-muted)] hover:text-[var(--sk-ink)] bg-[var(--sk-surface)]/70 hover:bg-[var(--sk-surface-inset)] border-[var(--sk-border)] hover:border-[var(--sk-border-strong)]';

  return (
    <>
      <header className="sk-header h-14 px-3 sm:px-4 flex flex-nowrap items-center justify-between gap-2.5 shrink-0 z-30">
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onLoadJsonFile(file);
            e.target.value = '';
          }}
        />

        {/* Zone 1: Brand + Theme + Project Name */}
        <div className="flex flex-nowrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onGoHome}
            title="Return to Sukartronics Home"
            className="flex items-center gap-2 shrink-0 hover:opacity-90 transition-opacity cursor-pointer"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
              <rect
                x="1.5"
                y="1.5"
                width="21"
                height="21"
                rx="6"
                className="fill-[#111318] dark:fill-[#121722] stroke-[#E9AA4B]/75"
                strokeWidth="1.4"
              />
              <path d="M6.5 16.5V11L11 6.5H17.5" stroke="#E9AA4B" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M11.5 17.5H17.5V12.5" stroke="#14C99A" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="6.5" cy="16.5" r="2" fill="#E9AA4B" />
              <circle cx="17.5" cy="6.5" r="2" fill="#E9AA4B" />
              <circle cx="17.5" cy="12.5" r="2" fill="#14C99A" />
            </svg>
            <span className="font-display text-[15px] sm:text-[16px] font-bold tracking-[-0.02em] text-[var(--sk-ink)] whitespace-nowrap shrink-0">
              Sukartronics
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            title={isDark ? 'Switch to light drafting theme' : 'Switch to dark obsidian theme'}
            aria-label={isDark ? 'Switch to light drafting theme' : 'Switch to dark obsidian theme'}
            className="p-1.5 rounded-lg border border-[var(--sk-border)] bg-[var(--sk-surface)]/70 text-[var(--sk-ink-muted)] hover:text-[var(--sk-ink)] hover:bg-[var(--sk-surface-inset)] transition-colors cursor-pointer shrink-0"
          >
            {isDark ? <Sun className="w-3.5 h-3.5 text-[#E9AA4B]" /> : <Moon className="w-3.5 h-3.5" />}
          </button>

          <span aria-hidden="true" className="text-[var(--sk-border-strong)] hidden lg:inline shrink-0">
            /
          </span>

          <div className="hidden lg:flex items-center gap-1.5 shrink-0">
            <input
              type="text"
              value={projectName}
              onChange={(e) => onProjectNameChange(e.target.value)}
              aria-label="Project name"
              className="w-28 xl:w-40 px-2.5 py-1 text-xs font-medium rounded-lg bg-[var(--sk-surface-inset)]/60 hover:bg-[var(--sk-surface-inset)] focus:bg-[var(--sk-surface)] text-[var(--sk-ink)] border border-transparent focus:border-[#E9AA4B]/60 focus:outline-none truncate transition-colors"
            />
            {isDirty && (
              <span className="text-[10.5px] font-mono text-[#B86B11] dark:text-[#E9AA4B] font-semibold whitespace-nowrap shrink-0">
                Unsaved
              </span>
            )}
          </div>
        </div>

        {/* Zone 2: Single-line Action Strip */}
        <div className="flex-1 min-w-0 h-scroll-bar py-1">
          <div className="flex flex-nowrap items-center gap-1.5 w-max ml-auto">
            <button
              type="button"
              onClick={() => setStarterModalOpen(true)}
              aria-expanded={starterModalOpen}
              aria-haspopup="dialog"
              title="Load a pre-wired starter circuit in one click"
              className={`${toolBtnBase} ${
                starterModalOpen
                  ? 'bg-[#E9AA4B]/15 border-[#E9AA4B]/55 text-[#B86B11] dark:text-[#E9AA4B]'
                  : toolBtnIdle
              }`}
            >
              <Zap className="w-3.5 h-3.5 text-[#E9AA4B] shrink-0" />
              <span>Starters</span>
              <ChevronDown
                className={`w-3 h-3 opacity-60 transition-transform shrink-0 ${
                  starterModalOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            <button
              type="button"
              onClick={onToggleChat}
              aria-expanded={chatOpen}
              aria-controls="chat-container"
              title="Open Circuit Chat assistant"
              className={`${toolBtnBase} ${
                chatOpen
                  ? 'bg-[#E9AA4B]/18 border-[#E9AA4B]/60 text-[#B86B11] dark:text-[#E9AA4B]'
                  : toolBtnIdle
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5 text-[#E9AA4B] shrink-0" />
              <span>AI Chat</span>
            </button>

            <button
              type="button"
              onClick={onToggleTasks}
              aria-expanded={tasksOpen}
              aria-controls="google-tasks-container"
              title="Open Google Tasks bench checklist"
              className={`${toolBtnBase} ${
                tasksOpen
                  ? 'bg-[#14C99A]/18 border-[#14C99A]/55 text-[#0A8A68] dark:text-[#14C99A]'
                  : toolBtnIdle
              }`}
            >
              <CheckSquare className="w-3.5 h-3.5 text-[#14C99A] shrink-0" />
              <span>Tasks</span>
              {tasksConnected && (
                <span aria-label="Connected to Google Tasks" className="w-1.5 h-1.5 rounded-full bg-[#14C99A] shrink-0" />
              )}
            </button>

            <div className="w-px h-5 bg-[var(--sk-border)] mx-0.5 shrink-0" />

            <button
              type="button"
              onClick={onCompile}
              title="Compile & verify C++ microcontroller code"
              className="sk-btn-primary motion-btn-sheen inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Hammer className="w-3.5 h-3.5 shrink-0" />
              <span>Compile</span>
            </button>

            <button
              type="button"
              onClick={onOpenFlashBuildModal}
              title="Open Flash & Build bridge (Intel HEX, AVRDUDE CLI, Web Serial USB Flash & BOM)"
              className={`motion-btn-sheen inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                hasValidHex
                  ? 'sk-btn-signal'
                  : 'border border-[#14C99A]/40 bg-[var(--sk-surface-muted)] hover:bg-[#14C99A]/12 text-[var(--sk-ink)]'
              }`}
            >
              <Cpu className={`w-3.5 h-3.5 shrink-0 ${hasValidHex ? 'text-[#04130F]' : 'text-[#14C99A]'}`} />
              <span>Flash &amp; Build</span>
              <Download className="w-3 h-3 opacity-80 hidden 2xl:inline shrink-0" />
            </button>

            <div className="w-px h-5 bg-[var(--sk-border)] mx-0.5 shrink-0" />

            <button
              type="button"
              onClick={onOpenProjectsModal}
              title="Open Projects, create a new project, or manage local saves"
              className={`${toolBtnBase} ${toolBtnIdle}`}
            >
              <FolderKanban className="w-3.5 h-3.5 text-[#E9AA4B] shrink-0" />
              <span>Projects{savedCount > 0 ? ` (${savedCount})` : ''}</span>
            </button>

            <button
              type="button"
              onClick={onSaveProject}
              title={isSavedProject ? 'Save changes (Ctrl+S)' : 'Save to My Projects (Ctrl+S)'}
              className={`${toolBtnBase} ${
                isDirty
                  ? 'bg-[#E9AA4B]/15 border-[#E9AA4B]/55 text-[#B86B11] dark:text-[#E9AA4B]'
                  : toolBtnIdle
              }`}
            >
              <Save className="w-3.5 h-3.5 shrink-0" />
              <span>Save</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Load Project (.json)"
              aria-label="Load Project (.json)"
              className={`${toolBtnBase} ${toolBtnIdle}`}
            >
              <FolderOpen className="w-3.5 h-3.5 opacity-75 shrink-0" />
              <span>Load</span>
            </button>

            <button
              type="button"
              onClick={onSaveJson}
              title="Export Project (.json)"
              aria-label="Save Project (.json)"
              className={`${toolBtnBase} ${toolBtnIdle}`}
            >
              <FileJson className="w-3.5 h-3.5 text-[#E9AA4B] shrink-0" />
              <span>.json</span>
            </button>

            <button
              type="button"
              onClick={onOpenSupportModal}
              title="Feedback, Bug Reports & Privacy Summary"
              aria-label="Open Feedback and Support modal"
              className={`${toolBtnBase} ${toolBtnIdle}`}
            >
              <MessageSquareHeart className="w-3.5 h-3.5 shrink-0" />
            </button>
          </div>
        </div>
      </header>

      {/* Starter Circuits Modal */}
      <AnimatePresence>
        {starterModalOpen && (
          <motion.div
            key="starter-circuits-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="starter-circuits-modal-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setStarterModalOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          >
            <motion.div
              key="starter-circuits-dialog"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.72 }}
              onClick={(e) => e.stopPropagation()}
              className="sk-surface-elevated w-full max-w-2xl max-h-[85dvh] flex flex-col rounded-2xl overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-[var(--sk-border)] flex items-start justify-between gap-3 shrink-0">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-[#E9AA4B] shrink-0" />
                    <h2
                      id="starter-circuits-modal-title"
                      className="font-display text-base font-bold text-[var(--sk-ink)]"
                    >
                      1-Click Starter Circuits
                    </h2>
                  </div>
                  <p className="text-xs text-[var(--sk-ink-muted)]">
                    Pre-wired &amp; bench-checked circuits — load straight onto the breadboard and run.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStarterModalOpen(false)}
                  aria-label="Close Starter Circuits"
                  className="p-1.5 rounded-lg text-[var(--sk-ink-muted)] hover:bg-[var(--sk-surface-inset)] hover:text-[var(--sk-ink)] transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 overflow-y-auto space-y-5">
                <div className="space-y-2.5">
                  <p className="text-[10.5px] font-mono font-semibold uppercase tracking-[0.12em] text-[#B86B11] dark:text-[#E9AA4B]">
                    Featured Demos
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {FEATURED_STARTER_CIRCUITS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          onLoadStarterCircuit(preset.id);
                          setStarterModalOpen(false);
                        }}
                        className="text-left p-4 rounded-xl border border-[var(--sk-border)] bg-[var(--sk-surface)] hover:border-[#E9AA4B]/60 hover:bg-[var(--sk-surface-inset)] transition-all cursor-pointer space-y-1.5"
                      >
                        <div className="space-y-1">
                          {preset.categoryLabel && (
                            <span className="inline-block font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0A8A68] dark:text-[#14C99A]">
                              {preset.categoryLabel}
                            </span>
                          )}
                          <h3 className="font-display text-sm font-bold text-[var(--sk-ink)] leading-snug">
                            {preset.shortTitle || preset.name}
                          </h3>
                        </div>
                        <p className="text-xs text-[var(--sk-ink-muted)] line-clamp-2 leading-relaxed">
                          {preset.summary}
                        </p>
                        <div className="pt-1.5 flex items-center justify-between text-[11px] font-mono text-[var(--sk-ink-subtle)]">
                          <span>{preset.config.components.length} parts · {preset.config.wires.length} traces</span>
                          <span className="font-sans font-semibold text-[#B86B11] dark:text-[#E9AA4B]">
                            Load →
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {extraPresets.length > 0 && (
                  <div className="space-y-2.5 pt-4 border-t border-[var(--sk-border)]">
                    <p className="text-[10.5px] font-mono font-semibold uppercase tracking-[0.12em] text-[var(--sk-ink-subtle)]">
                      More Reference Circuits
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {extraPresets.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            onLoadStarterCircuit(preset.id);
                            setStarterModalOpen(false);
                          }}
                          className="text-left px-3.5 py-2.5 rounded-xl border border-[var(--sk-border)] bg-[var(--sk-surface)] hover:border-[#E9AA4B]/55 hover:bg-[var(--sk-surface-inset)] transition-colors flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[var(--sk-ink)] truncate">
                              {preset.shortTitle || preset.name}
                            </div>
                            <div className="text-[11px] text-[var(--sk-ink-subtle)] truncate mt-0.5">
                              {preset.summary}
                            </div>
                          </div>
                          <span className="font-mono text-[10px] text-[var(--sk-ink-subtle)] shrink-0 tabular-nums">
                            {preset.config.components.length}P
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
