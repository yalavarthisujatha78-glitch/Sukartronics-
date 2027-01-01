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

  return (
    <>
      <header className="h-14 px-3 sm:px-4 bg-[#FAF9F6] dark:bg-[#0E1218] border-b border-zinc-200 dark:border-[#222936] flex flex-nowrap items-center justify-between gap-2.5 shrink-0 z-30">
        {/* Hidden File Input for Load Project (.json) */}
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

        {/* Zone 1: Sukartronics Brand Mark + Theme Switch (Pinned Left) */}
        <div className="flex flex-nowrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onGoHome}
            title="Return to Sukartronics Webpage"
            className="flex items-center gap-2 shrink-0 hover:opacity-90 transition-opacity cursor-pointer"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="shrink-0 sm:w-6 sm:h-6"
            >
              <rect
                x="1.5"
                y="1.5"
                width="21"
                height="21"
                rx="5"
                className="fill-zinc-900 dark:fill-[#171D27] stroke-amber-500/80"
                strokeWidth="1.5"
              />
              <path
                d="M6.5 16.5V11L11 6.5H17.5"
                stroke="#F59E0B"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M11.5 17.5H17.5V12.5"
                stroke="#14B8A6"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="6.5" cy="16.5" r="2" fill="#F59E0B" />
              <circle cx="17.5" cy="6.5" r="2" fill="#F59E0B" />
              <circle cx="17.5" cy="12.5" r="2" fill="#14B8A6" />
            </svg>
            <span className="font-display text-[15px] sm:text-[16px] font-bold tracking-tight text-zinc-900 dark:text-zinc-50 whitespace-nowrap shrink-0">
              Sukartronics
            </span>
          </button>

          {/* Light / Dark Theme Toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            title={isDark ? 'Switch to light drafting theme' : 'Switch to dark solder-mask theme'}
            aria-label={isDark ? 'Switch to light drafting theme' : 'Switch to dark solder-mask theme'}
            className="p-1.5 rounded-lg border border-zinc-300/80 dark:border-[#273040] text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-[#1B222E] transition-colors cursor-pointer shrink-0"
          >
            {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-zinc-700" />}
          </button>

          <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-700 hidden lg:inline shrink-0">
            /
          </span>

          <div className="hidden lg:flex items-center gap-1.5 shrink-0">
            <input
              type="text"
              value={projectName}
              onChange={(e) => onProjectNameChange(e.target.value)}
              aria-label="Project name"
              className="w-28 xl:w-36 px-2 py-1 text-xs font-medium rounded-md bg-transparent hover:bg-zinc-200/60 dark:hover:bg-[#191F2A] focus:bg-white dark:focus:bg-[#191F2A] text-zinc-800 dark:text-zinc-200 border border-transparent focus:border-amber-500/60 focus:outline-none truncate transition-colors"
            />
            {isDirty && (
              <span className="text-[11px] text-amber-600 dark:text-amber-400 font-medium whitespace-nowrap shrink-0">
                Unsaved
              </span>
            )}
          </div>
        </div>

        {/* Zone 2: Single-Line Sideways-Sliding Action Strip (Never wraps to a second line) */}
        <div className="flex-1 min-w-0 h-scroll-bar py-1">
          <div className="flex flex-nowrap items-center gap-1.5 w-max ml-auto">
            {/* 1-Click Starter Circuits (Opens Centered Modal) */}
            <button
              type="button"
              onClick={() => setStarterModalOpen(true)}
              aria-expanded={starterModalOpen}
              aria-haspopup="dialog"
              title="Load a pre-wired starter circuit in one click"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                starterModalOpen
                  ? 'bg-amber-500/15 border-amber-500/60 text-amber-700 dark:text-amber-300'
                  : 'text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200/70 dark:hover:bg-[#1B222E] border-zinc-300/80 dark:border-[#273040]'
              }`}
            >
              <Zap className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span>Starter Circuits</span>
              <ChevronDown
                className={`w-3 h-3 text-zinc-400 transition-transform shrink-0 ${
                  starterModalOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {/* Circuit Chat Assistant Toggle (Docked in Header) */}
            <button
              type="button"
              onClick={onToggleChat}
              aria-expanded={chatOpen}
              aria-controls="chat-container"
              title="Open Circuit Chat assistant"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                chatOpen
                  ? 'bg-amber-500/20 border-amber-500/70 text-amber-800 dark:text-amber-300'
                  : 'text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200/70 dark:hover:bg-[#1B222E] border-zinc-300/80 dark:border-[#273040]'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span>Circuit Chat</span>
            </button>

            {/* Google Tasks Toggle (Docked in Header) */}
            <button
              type="button"
              onClick={onToggleTasks}
              aria-expanded={tasksOpen}
              aria-controls="google-tasks-container"
              title="Open Google Tasks bench checklist"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tasksOpen
                  ? 'bg-teal-500/20 border-teal-500/70 text-teal-800 dark:text-teal-300'
                  : 'text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200/70 dark:hover:bg-[#1B222E] border-zinc-300/80 dark:border-[#273040]'
              }`}
            >
              <CheckSquare className="w-3.5 h-3.5 text-teal-500 shrink-0" />
              <span>Tasks</span>
              {tasksConnected && (
                <span
                  aria-label="Connected to Google Tasks"
                  className="w-1.5 h-1.5 rounded-full bg-teal-500 shrink-0"
                />
              )}
            </button>

            {/* Primary Action 1: Compile C++ */}
            <button
              type="button"
              onClick={onCompile}
              title="Compile & verify C++ microcontroller code"
              className="motion-btn-sheen inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 shadow-sm active:scale-[0.97] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Hammer className="w-3.5 h-3.5 shrink-0" />
              <span>Compile</span>
            </button>

            {/* Primary Action 2: Flash & Build (HEX, AVRDUDE, Web Serial, BOM) */}
            <button
              type="button"
              onClick={onOpenFlashBuildModal}
              title="Open Flash & Build bridge (Intel HEX, AVRDUDE CLI, Web Serial USB Flash & BOM)"
              className={`motion-btn-sheen inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border active:scale-[0.97] transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                hasValidHex
                  ? 'bg-teal-600 hover:bg-teal-500 text-white border-teal-500/40 shadow-sm'
                  : 'bg-zinc-900 dark:bg-[#1B222E] hover:bg-zinc-800 dark:hover:bg-[#242D3C] text-zinc-100 border-teal-500/40'
              }`}
            >
              <Cpu className="w-3.5 h-3.5 text-teal-300 shrink-0" />
              <span>Flash &amp; Build</span>
              <Download className="w-3 h-3 opacity-85 hidden 2xl:inline shrink-0" />
            </button>

            <div className="w-px h-5 bg-zinc-200 dark:bg-[#262F3F] mx-0.5 shrink-0" />

            {/* Local Projects & JSON Persistence Controls */}
            <button
              type="button"
              onClick={onOpenProjectsModal}
              title="Open Projects, create a new project, or manage local saves"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200/70 dark:hover:bg-[#1B222E] border border-zinc-300/80 dark:border-[#273040] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FolderKanban className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span>Projects{savedCount > 0 ? ` (${savedCount})` : ''}</span>
            </button>

            <button
              type="button"
              onClick={onSaveProject}
              title={
                isSavedProject
                  ? 'Save changes to this project (Ctrl+S)'
                  : 'Save current workspace to My Projects (Ctrl+S)'
              }
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isDirty
                  ? 'bg-amber-500/15 border-amber-500/60 text-amber-700 dark:text-amber-300 hover:bg-amber-500/25'
                  : 'text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200/70 dark:hover:bg-[#1B222E] border-zinc-300/80 dark:border-[#273040]'
              }`}
            >
              <Save className="w-3.5 h-3.5 shrink-0" />
              <span>Save</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Load Project (.json) — import breadboard state, wiring, and C++ code"
              aria-label="Load Project (.json)"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200/70 dark:hover:bg-[#1B222E] border border-zinc-300/80 dark:border-[#273040] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400 shrink-0" />
              <span>Load .json</span>
            </button>

            <button
              type="button"
              onClick={onSaveJson}
              title="Save Project (.json) — export breadboard state, wiring, and C++ code locally"
              aria-label="Save Project (.json)"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200/70 dark:hover:bg-[#1B222E] border border-zinc-300/80 dark:border-[#273040] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileJson className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span>Save .json</span>
            </button>

            {/* Feedback & Support Modal Trigger */}
            <button
              type="button"
              onClick={onOpenSupportModal}
              title="Feedback, Bug Reports & Privacy Summary"
              aria-label="Open Feedback and Support modal"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-zinc-300/80 dark:border-[#273040] text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-[#1B222E] hover:text-amber-600 dark:hover:text-amber-400 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer shrink-0"
            >
              <MessageSquareHeart className="w-3.5 h-3.5 shrink-0" />
              <span className="xl:hidden">Support</span>
            </button>
          </div>
        </div>
      </header>

      {/* Centered Starter Circuits Modal Dialog (Always Opens in the Middle of the Screen) */}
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
            transition={{ duration: 0.18 }}
            onClick={() => setStarterModalOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/60 backdrop-blur-xs"
          >
            <motion.div
              key="starter-circuits-dialog"
              initial={{ opacity: 0, scale: 0.95, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ type: 'spring', stiffness: 400, damping: 30, mass: 0.75 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl max-h-[85dvh] flex flex-col rounded-2xl border border-zinc-200 dark:border-[#262F3F] bg-[#FAF9F6] dark:bg-[#11151E] shadow-2xl overflow-hidden"
            >
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-zinc-200 dark:border-[#222936] flex items-start justify-between gap-3 shrink-0">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-amber-500 shrink-0" />
                  <h2
                    id="starter-circuits-modal-title"
                    className="font-display text-base font-bold text-zinc-950 dark:text-zinc-50"
                  >
                    1-Click Starter Circuits
                  </h2>
                </div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Pre-wired &amp; bench-checked circuits — pick one to load straight onto the breadboard and press Run.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStarterModalOpen(false)}
                aria-label="Close Starter Circuits"
                className="p-1.5 rounded-lg text-zinc-500 dark:text-zinc-400 hover:bg-zinc-200/70 dark:hover:bg-[#1C2434] hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 sm:p-5 overflow-y-auto space-y-5">
              {/* Featured Starter Circuits Grid */}
              <div className="space-y-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                  Featured Starter Demos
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
                      className="text-left p-3.5 rounded-xl border border-zinc-200 dark:border-[#242D3E] bg-white dark:bg-[#0B0F16] hover:border-amber-500/75 hover:bg-amber-50/40 dark:hover:bg-[#151C28] transition-colors cursor-pointer space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-xs sm:text-sm font-bold text-zinc-950 dark:text-zinc-50 truncate">
                          {preset.shortTitle || preset.name}
                        </span>
                        {preset.categoryLabel && (
                          <span className="font-mono text-[10px] text-amber-700 dark:text-amber-400 whitespace-nowrap shrink-0">
                            {preset.categoryLabel}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                        {preset.summary}
                      </p>
                      <div className="pt-1 flex items-center justify-between text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                        <span>{preset.config.components.length} parts · {preset.config.wires.length} traces</span>
                        <span className="font-sans font-semibold text-amber-600 dark:text-amber-400">
                          Load Circuit →
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Additional Reference Circuits */}
              {extraPresets.length > 0 && (
                <div className="space-y-2.5 pt-4 border-t border-zinc-200 dark:border-[#222936]">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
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
                        className="text-left px-3.5 py-2.5 rounded-xl border border-zinc-200/80 dark:border-[#222B3B] bg-white/80 dark:bg-[#0D1119] hover:border-amber-500/70 hover:bg-amber-50/30 dark:hover:bg-[#171E2C] transition-colors flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                            {preset.shortTitle || preset.name}
                          </div>
                          <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                            {preset.summary}
                          </div>
                        </div>
                        <span className="font-mono text-[10px] text-zinc-500 dark:text-zinc-400 shrink-0 tabular-nums">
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
