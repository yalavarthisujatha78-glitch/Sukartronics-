import React, { useRef } from 'react';
import {
  Cpu,
  Download,
  FileJson,
  FolderKanban,
  FolderOpen,
  Hammer,
  Moon,
  Save,
  Sun,
} from 'lucide-react';

interface WorkspaceHeaderProps {
  projectName: string;
  isSavedProject: boolean;
  isDirty: boolean;
  savedCount: number;
  onProjectNameChange: (name: string) => void;
  onOpenProjectsModal: () => void;
  onSaveProject: () => void;
  onSaveJson: () => void;
  onLoadJsonFile: (file: File) => void;
  onCompile: () => void;
  onExportHex: () => void;
  hasValidHex: boolean;
  isDark: boolean;
  onToggleTheme: () => void;
  onGoHome?: () => void;
}

export const WorkspaceHeader: React.FC<WorkspaceHeaderProps> = ({
  projectName,
  isSavedProject,
  isDirty,
  savedCount,
  onProjectNameChange,
  onOpenProjectsModal,
  onSaveProject,
  onSaveJson,
  onLoadJsonFile,
  onCompile,
  onExportHex,
  hasValidHex,
  isDark,
  onToggleTheme,
  onGoHome,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <header className="h-14 px-3.5 sm:px-5 bg-[#FAF9F6] dark:bg-[#0E1218] border-b border-zinc-200 dark:border-[#222936] flex items-center justify-between gap-2 sm:gap-4 shrink-0 z-30">
      {/* Zone 1: Protected Sukartronics Brand Mark + Theme Switch + Project Title */}
      <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 shrink-0 lg:shrink">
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
          <span className="font-display text-[15px] sm:text-[17px] font-bold tracking-tight text-zinc-900 dark:text-zinc-50 whitespace-nowrap shrink-0">
            Sukartronics
          </span>
        </button>

        {/* Light / Dark Theme Toggle placed comfortably inside the bar, away from extreme screen edge */}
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

        <div className="hidden lg:flex items-center gap-2 min-w-0">
          <input
            type="text"
            value={projectName}
            onChange={(e) => onProjectNameChange(e.target.value)}
            aria-label="Project name"
            className="w-40 xl:w-48 px-2 py-1 text-xs font-medium rounded-md bg-transparent hover:bg-zinc-200/60 dark:hover:bg-[#191F2A] focus:bg-white dark:focus:bg-[#191F2A] text-zinc-800 dark:text-zinc-200 border border-transparent focus:border-amber-500/60 focus:outline-none truncate transition-colors"
          />
          {isDirty && (
            <span className="text-[11px] text-amber-600 dark:text-amber-400 font-medium whitespace-nowrap shrink-0">
              Unsaved
            </span>
          )}
        </div>
      </div>

      {/* Zone 2: Projects Modal Trigger, Save, JSON Import/Export, Separate Compile & HEX */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenProjectsModal}
          title="Open Projects, create a new project, or load starter templates"
          className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200/70 dark:hover:bg-[#1B222E] border border-zinc-300/80 dark:border-[#273040] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <FolderKanban className="w-3.5 h-3.5 text-amber-500 shrink-0" />
          <span className="hidden sm:inline">
            Projects{savedCount > 0 ? ` (${savedCount})` : ''}
          </span>
        </button>

        <button
          type="button"
          onClick={onSaveProject}
          title={
            isSavedProject
              ? 'Save changes to this project (Ctrl+S)'
              : 'Save current workspace to My Projects (Ctrl+S)'
          }
          className={`inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            isDirty
              ? 'bg-amber-500/15 border-amber-500/60 text-amber-700 dark:text-amber-300 hover:bg-amber-500/25'
              : 'text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200/70 dark:hover:bg-[#1B222E] border-zinc-300/80 dark:border-[#273040]'
          }`}
        >
          <Save className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden md:inline">Save</span>
        </button>

        {/* Hidden File Input for Load JSON */}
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

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          title="Load saved workspace .json file"
          className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200/70 dark:hover:bg-[#1B222E] border border-zinc-300/80 dark:border-[#273040] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <FolderOpen className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
          <span>Load JSON</span>
        </button>

        <button
          type="button"
          onClick={onSaveJson}
          title="Export workspace configuration and C++ code into a JSON file"
          className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200/70 dark:hover:bg-[#1B222E] border border-zinc-300/80 dark:border-[#273040] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <FileJson className="w-3.5 h-3.5 text-amber-500" />
          <span>Export JSON</span>
        </button>

        <div className="w-px h-5 bg-zinc-200 dark:bg-[#262F3F] mx-0.5 hidden sm:block" />

        {/* Separate Button 1: Compile C++ */}
        <button
          type="button"
          onClick={onCompile}
          title="Compile & verify C++ microcontroller code"
          className="inline-flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Hammer className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">Compile</span>
        </button>

        {/* Separate Button 2: Download Intel HEX */}
        <button
          type="button"
          onClick={onExportHex}
          title="Download compiled Intel .hex firmware file for physical microcontrollers"
          className={`inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            hasValidHex
              ? 'bg-teal-600 hover:bg-teal-500 text-white border-teal-500/40 shadow-sm'
              : 'bg-zinc-900 dark:bg-[#1B222E] hover:bg-zinc-800 dark:hover:bg-[#242D3C] text-zinc-100 border-teal-500/40'
          }`}
        >
          <Cpu className="w-3.5 h-3.5 text-teal-300 shrink-0" />
          <span>HEX</span>
          <Download className="w-3 h-3 opacity-85 hidden sm:inline shrink-0" />
        </button>
      </div>
    </header>
  );
};
