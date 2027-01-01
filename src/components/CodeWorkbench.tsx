import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Cpu,
  Download,
  FileJson,
  Hammer,
  Send,
  Terminal,
  Trash2,
  Usb,
} from 'lucide-react';
import { motion } from 'motion/react';
import { CompileResult, SerialEntry, WorkspaceConfig } from '../types/circuit';
import { FlashBuildTab } from './FlashBuildModal';

export type CodeTab = 'sketch' | 'diagram' | 'serial' | 'hex';

interface CodeWorkbenchProps {
  code: string;
  onCodeChange: (nextCode: string) => void;
  workspaceConfig: WorkspaceConfig;
  onApplyWorkspaceJson: (jsonText: string) => { ok: boolean; error?: string };
  serialLogs: SerialEntry[];
  onClearSerial: () => void;
  onSendSerial: (msg: string) => void;
  compileResult: CompileResult | null;
  onCompile: () => void;
  onExportHex: () => void;
  onOpenFlashBuildModal: (tab?: FlashBuildTab) => void;
  onSaveWorkspaceJson: () => void;
  activeTab: CodeTab;
  onTabChange: (tab: CodeTab) => void;
}

function renderHighlightedCppLine(line: string): React.ReactNode {
  if (!line) return '\u00A0';

  const commentIdx = line.indexOf('//');
  const codePart = commentIdx >= 0 ? line.slice(0, commentIdx) : line;
  const commentPart = commentIdx >= 0 ? line.slice(commentIdx) : '';

  if (/^\s*#\w+/.test(codePart)) {
    return (
      <>
        <span className="text-fuchsia-600 dark:text-fuchsia-400">{codePart}</span>
        {commentPart && <span className="text-zinc-400 dark:text-zinc-500 italic">{commentPart}</span>}
      </>
    );
  }

  const tokenRegex =
    /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b(?:void|int|const|float|double|bool|boolean|long|unsigned|char|byte|String|if|else|for|while|return|switch|case|break|continue|true|false|uint8_t|uint16_t|uint32_t)\b|\b(?:HIGH|LOW|INPUT|OUTPUT|INPUT_PULLUP|LED_BUILTIN|A0|A1|A2|A3|A4|A5)\b|\b(?:setup|loop|pinMode|digitalWrite|digitalRead|analogRead|analogWrite|delay|delayMicroseconds|millis|micros|tone|noTone|map|constrain|Serial|lcd|oled|tm1637)\b|\b\d+(?:\.\d+)?\b)/g;

  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = tokenRegex.exec(codePart)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(<React.Fragment key={key++}>{codePart.slice(lastIndex, match.index)}</React.Fragment>);
    }
    const tok = match[0];
    let cls = '';
    if (tok.startsWith('"') || tok.startsWith("'")) {
      cls = 'text-emerald-600 dark:text-emerald-400';
    } else if (/^\d/.test(tok)) {
      cls = 'text-amber-600 dark:text-amber-300';
    } else if (/^(HIGH|LOW|INPUT|OUTPUT|INPUT_PULLUP|LED_BUILTIN|A[0-5])$/.test(tok)) {
      cls = 'text-teal-600 dark:text-teal-300 font-medium';
    } else if (
      /^(setup|loop|pinMode|digitalWrite|digitalRead|analogRead|analogWrite|delay|delayMicroseconds|millis|micros|tone|noTone|map|constrain|Serial|lcd|oled|tm1637)$/.test(
        tok
      )
    ) {
      cls = 'text-amber-700 dark:text-amber-400';
    } else {
      cls = 'text-violet-600 dark:text-purple-400 font-medium';
    }
    nodes.push(
      <span key={key++} className={cls}>
        {tok}
      </span>
    );
    lastIndex = match.index + tok.length;
  }

  if (lastIndex < codePart.length) {
    nodes.push(<React.Fragment key={key++}>{codePart.slice(lastIndex)}</React.Fragment>);
  }
  if (commentPart) {
    nodes.push(
      <span key={key++} className="text-zinc-400 dark:text-zinc-500 italic">
        {commentPart}
      </span>
    );
  }
  return nodes;
}

export const CodeWorkbench: React.FC<CodeWorkbenchProps> = ({
  code,
  onCodeChange,
  workspaceConfig,
  onApplyWorkspaceJson,
  serialLogs,
  onClearSerial,
  onSendSerial,
  compileResult,
  onCompile,
  onExportHex,
  onOpenFlashBuildModal,
  onSaveWorkspaceJson,
  activeTab,
  onTabChange,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const highlightRef = useRef<HTMLDivElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const serialBottomRef = useRef<HTMLDivElement>(null);

  const [serialInput, setSerialInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [diagramDraft, setDiagramDraft] = useState('');
  const [diagramError, setDiagramError] = useState<string | null>(null);
  const [diagramApplied, setDiagramApplied] = useState(false);

  const serializedWorkspace = useMemo(
    () => JSON.stringify(workspaceConfig, null, 2),
    [workspaceConfig]
  );

  useEffect(() => {
    if (activeTab === 'diagram') {
      setDiagramDraft(serializedWorkspace);
      setDiagramError(null);
    }
  }, [activeTab, serializedWorkspace]);

  useEffect(() => {
    if (activeTab === 'serial') {
      serialBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [serialLogs, activeTab]);

  const codeLines = useMemo(() => code.split('\n'), [code]);

  const syncScroll = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    if (highlightRef.current) {
      highlightRef.current.scrollTop = ta.scrollTop;
      highlightRef.current.scrollLeft = ta.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = ta.scrollTop;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const ta = e.currentTarget;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const updated = code.substring(0, start) + '  ' + code.substring(end);
      onCodeChange(updated);
      requestAnimationFrame(() => {
        ta.selectionStart = ta.selectionEnd = start + 2;
      });
    }
  };

  const handleCopyCode = async () => {
    const text =
      activeTab === 'sketch'
        ? code
        : activeTab === 'diagram'
        ? diagramDraft
        : compileResult?.hexContent || '';
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard restriction
    }
  };

  const tabs: { id: CodeTab; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'sketch', label: 'Sketch', icon: <Code2 className="w-3.5 h-3.5 shrink-0" /> },
    { id: 'diagram', label: 'JSON', icon: <FileJson className="w-3.5 h-3.5 shrink-0" /> },
    {
      id: 'serial',
      label: 'Serial',
      icon: <Terminal className="w-3.5 h-3.5 shrink-0" />,
      count: serialLogs.length > 0 ? serialLogs.length : undefined,
    },
    { id: 'hex', label: 'HEX', icon: <Cpu className="w-3.5 h-3.5 shrink-0" /> },
  ];

  return (
    <section
      aria-label="Microcontroller C++ Code and Firmware Workbench"
      className="flex flex-col h-full bg-[#FAF9F6] dark:bg-[#10141B] border-l border-zinc-200 dark:border-[#222936]"
    >
      {/* Top Tabs Strip (Single-line sideways slide) */}
      <div className="flex flex-nowrap items-center justify-between gap-1.5 px-2 pt-1.5 bg-[#F4F3EF] dark:bg-[#0D1016] border-b border-zinc-200 dark:border-[#222936] shrink-0">
        <div className="flex-1 min-w-0 flex flex-nowrap items-center gap-0.5 h-scroll-bar" role="tablist">
          {tabs.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onTabChange(t.id)}
                className={`relative inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-t-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'text-zinc-900 dark:text-zinc-50 bg-[#FAF9F6] dark:bg-[#10141B]'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
                {t.count !== undefined && (
                  <span className="text-[10px] font-mono tabular-nums text-zinc-400">
                    ({t.count})
                  </span>
                )}
                {active && (
                  <motion.span
                    layoutId="code-workbench-tab"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-amber-500 rounded-full"
                  />
                )}
              </button>
            );
          })}
        </div>

        {(activeTab === 'sketch' ||
          activeTab === 'diagram' ||
          (activeTab === 'hex' && compileResult?.hexContent)) && (
          <button
            type="button"
            onClick={handleCopyCode}
            title="Copy content"
            className="mb-1 inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] text-zinc-500 dark:text-zinc-400 hover:bg-zinc-200/70 dark:hover:bg-[#1C2330] hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-teal-500 shrink-0" /> : <Copy className="w-3.5 h-3.5 shrink-0" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        )}
      </div>

      {/* TAB 1: C++ SKETCH EDITOR */}
      {activeTab === 'sketch' && (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="flex items-center justify-between gap-2 px-3 py-1.5 text-[11px] bg-[#F4F3EF]/80 dark:bg-[#131821] border-b border-zinc-200 dark:border-[#1E2533] text-zinc-500 dark:text-zinc-400 shrink-0">
            <span>Microcontroller C++ · AVR / ESP32 / RP2040 / STM32</span>
            <span className="font-mono tabular-nums">{codeLines.length} lines</span>
          </div>

          <div className="relative flex-1 flex min-h-0 overflow-hidden bg-white dark:bg-[#0D1117]">
            {/* Line Numbers */}
            <div
              ref={gutterRef}
              aria-hidden="true"
              className="w-11 py-3 pr-2.5 text-right font-mono text-xs leading-6 text-zinc-400 dark:text-zinc-600 bg-[#F7F6F2] dark:bg-[#0B0E14] border-r border-zinc-200/80 dark:border-[#1D2432] overflow-hidden select-none shrink-0 tabular-nums"
            >
              {codeLines.map((_, idx) => (
                <div key={idx}>{idx + 1}</div>
              ))}
            </div>

            {/* Editor Surface */}
            <div className="relative flex-1 min-w-0 overflow-hidden">
              <div
                ref={highlightRef}
                aria-hidden="true"
                className="absolute inset-0 p-3 font-mono text-xs leading-6 whitespace-pre overflow-hidden pointer-events-none text-zinc-800 dark:text-zinc-200"
              >
                {codeLines.map((line, idx) => (
                  <div key={idx}>{renderHighlightedCppLine(line)}</div>
                ))}
              </div>

              <textarea
                ref={textareaRef}
                value={code}
                onChange={(e) => onCodeChange(e.target.value)}
                onScroll={syncScroll}
                onKeyDown={handleKeyDown}
                spellCheck={false}
                autoCapitalize="off"
                autoComplete="off"
                autoCorrect="off"
                aria-label="Microcontroller C++ code editor"
                className="absolute inset-0 w-full h-full p-3 font-mono text-xs leading-6 whitespace-pre bg-transparent text-transparent caret-zinc-900 dark:caret-amber-400 resize-none focus:outline-none overflow-auto"
              />
            </div>
          </div>

          {/* Bottom Editor Action Deck — Single-line sideways slide */}
          <div className="px-2.5 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] border-t border-zinc-200 dark:border-[#222936] bg-[#F4F3EF] dark:bg-[#0E1218] h-scroll-bar shrink-0">
            <div className="flex flex-nowrap items-center justify-between gap-2 w-max min-w-full">
              <button
                type="button"
                onClick={onSaveWorkspaceJson}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium bg-white dark:bg-[#171C26] border border-zinc-300/80 dark:border-[#262F40] text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-[#1E2634] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <FileJson className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                Save .json
              </button>

              <div className="flex flex-nowrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={onCompile}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Hammer className="w-3.5 h-3.5 shrink-0" />
                  Compile
                </button>
                <button
                  type="button"
                  onClick={() => onOpenFlashBuildModal('flash')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold bg-teal-600 hover:bg-teal-500 text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Usb className="w-3.5 h-3.5 shrink-0" />
                  Flash &amp; HEX
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: WORKSPACE JSON */}
      {activeTab === 'diagram' && (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="px-3 py-2 bg-[#F4F3EF] dark:bg-[#131821] border-b border-zinc-200 dark:border-[#1E2533] h-scroll-bar shrink-0">
            <div className="flex flex-nowrap items-center justify-between gap-2 w-max min-w-full">
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400 whitespace-nowrap shrink-0">
                Workspace JSON (parts, traces &amp; C++)
              </span>
              <div className="flex flex-nowrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const res = onApplyWorkspaceJson(diagramDraft);
                    if (res.ok) {
                      setDiagramError(null);
                      setDiagramApplied(true);
                      setTimeout(() => setDiagramApplied(false), 1800);
                    } else {
                      setDiagramError(res.error || 'Invalid JSON configuration');
                    }
                  }}
                  className="px-2.5 py-1 rounded text-[11px] font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {diagramApplied ? 'Applied' : 'Apply JSON'}
                </button>
                <button
                  type="button"
                  onClick={onSaveWorkspaceJson}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium bg-zinc-200 dark:bg-[#1D2432] hover:bg-zinc-300 dark:hover:bg-[#273041] text-zinc-800 dark:text-zinc-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3 h-3 shrink-0" />
                  Save .json
                </button>
              </div>
            </div>
          </div>

          {diagramError && (
            <div className="px-3 py-2 bg-red-500/10 border-b border-red-500/30 text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{diagramError}</span>
            </div>
          )}

          <textarea
            value={diagramDraft}
            onChange={(e) => setDiagramDraft(e.target.value)}
            spellCheck={false}
            aria-label="Workspace JSON editor"
            className="flex-1 w-full p-3 font-mono text-xs leading-5 bg-white dark:bg-[#0D1117] text-zinc-800 dark:text-zinc-200 resize-none focus:outline-none overflow-auto"
          />
        </div>
      )}

      {/* TAB 3: SERIAL MONITOR */}
      {activeTab === 'serial' && (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="px-3 py-2 bg-[#F4F3EF] dark:bg-[#131821] border-b border-zinc-200 dark:border-[#1E2533] flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400 shrink-0">
            <span>UART Telemetry · 115200 baud</span>
            <button
              type="button"
              onClick={onClearSerial}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded hover:bg-zinc-200 dark:hover:bg-[#1F2735] text-zinc-600 dark:text-zinc-300 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              Clear
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 font-mono text-xs space-y-1 bg-[#080B0F] text-zinc-200">
            {serialLogs.length === 0 ? (
              <p className="text-zinc-500 text-[11px]">
                Run the simulation to capture Serial.print() and Serial.println() output.
              </p>
            ) : (
              serialLogs.map((entry) => (
                <div key={entry.id} className="flex items-start gap-2.5 leading-5">
                  <span className="text-[10px] text-zinc-500 tabular-nums shrink-0 pt-0.5">
                    {(entry.timestampMs / 1000).toFixed(2)}s
                  </span>
                  <span
                    className={
                      entry.direction === 'system'
                        ? 'text-amber-400'
                        : entry.direction === 'tx'
                        ? 'text-sky-400'
                        : 'text-teal-300 whitespace-pre-wrap break-all'
                    }
                  >
                    {entry.text}
                  </span>
                </div>
              ))
            )}
            <div ref={serialBottomRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!serialInput.trim()) return;
              onSendSerial(serialInput);
              setSerialInput('');
            }}
            className="p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] border-t border-zinc-200 dark:border-[#222936] bg-[#F4F3EF] dark:bg-[#0E1218] flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={serialInput}
              onChange={(e) => setSerialInput(e.target.value)}
              placeholder="Send UART input to Serial.read()..."
              className="flex-1 px-2.5 py-1.5 text-xs font-mono rounded-md bg-white dark:bg-[#141A24] border border-zinc-300/80 dark:border-[#252E3F] text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 cursor-pointer"
            >
              <Send className="w-3 h-3" />
              Send
            </button>
          </form>
        </div>
      )}

      {/* TAB 4: BUILD & INTEL HEX FIRMWARE */}
      {activeTab === 'hex' && (
        <div className="flex-1 flex flex-col min-h-0 overflow-y-auto p-3.5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Firmware Build &amp; Intel HEX
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Verify your C++ sketch first, then export the compiled .hex firmware image.
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onCompile}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 cursor-pointer"
              >
                <Hammer className="w-3.5 h-3.5" />
                Compile
              </button>
              <button
                type="button"
                onClick={() => onOpenFlashBuildModal('flash')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-teal-600 hover:bg-teal-500 text-white cursor-pointer whitespace-nowrap"
              >
                <Usb className="w-3.5 h-3.5" />
                Flash &amp; BOM
              </button>
            </div>
          </div>

          {!compileResult ? (
            <div className="p-5 rounded-lg border border-dashed border-zinc-300 dark:border-[#283142] text-center space-y-2">
              <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Ready to compile
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Click &ldquo;Compile&rdquo; to verify C++ syntax and inspect Flash/SRAM usage, then click &ldquo;HEX&rdquo; to download the flashable Intel HEX image.
              </p>
            </div>
          ) : (
            <>
              <div
                className={`p-3 rounded-lg border text-xs space-y-1.5 ${
                  compileResult.success
                    ? 'bg-teal-500/10 border-teal-500/35 text-teal-900 dark:text-teal-200'
                    : 'bg-red-500/10 border-red-500/35 text-red-900 dark:text-red-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-semibold">
                    {compileResult.success ? (
                      <CheckCircle2 className="w-4 h-4 text-teal-500 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                    )}
                    <span>{compileResult.success ? 'Build Verified' : 'Build Failed'}</span>
                  </div>
                  <span className="font-mono text-[11px] opacity-80">{compileResult.compiledAt}</span>
                </div>
                <div className="text-[11px] opacity-90">
                  Target: <span className="font-mono font-medium">{compileResult.targetBoard}</span> ({compileResult.targetChip} · {compileResult.architecture})
                </div>
              </div>

              {compileResult.success && (
                <div className="space-y-3 p-3 rounded-lg bg-white dark:bg-[#0B0E14] border border-zinc-200 dark:border-[#202735]">
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-zinc-600 dark:text-zinc-300 font-medium">Flash Storage</span>
                      <span className="font-mono tabular-nums text-zinc-800 dark:text-zinc-200">
                        {compileResult.flashUsedBytes.toLocaleString()} / {compileResult.flashMaxBytes.toLocaleString()} B (
                        {Math.max(1, Math.round((compileResult.flashUsedBytes / compileResult.flashMaxBytes) * 100))}%)
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-zinc-200 dark:bg-[#1E2533] overflow-hidden">
                      <div
                        className="h-full bg-amber-500 rounded-full"
                        style={{
                          width: `${Math.min(100, Math.max(2, (compileResult.flashUsedBytes / compileResult.flashMaxBytes) * 100))}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-zinc-600 dark:text-zinc-300 font-medium">Dynamic SRAM</span>
                      <span className="font-mono tabular-nums text-zinc-800 dark:text-zinc-200">
                        {compileResult.sramUsedBytes.toLocaleString()} / {compileResult.sramMaxBytes.toLocaleString()} B (
                        {Math.max(1, Math.round((compileResult.sramUsedBytes / compileResult.sramMaxBytes) * 100))}%)
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-zinc-200 dark:bg-[#1E2533] overflow-hidden">
                      <div
                        className="h-full bg-teal-500 rounded-full"
                        style={{
                          width: `${Math.min(100, Math.max(2, (compileResult.sramUsedBytes / compileResult.sramMaxBytes) * 100))}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <h4 className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Compiler Diagnostics
                </h4>
                <div className="space-y-1">
                  {compileResult.diagnostics.map((diag, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-2 p-2 rounded-md bg-white dark:bg-[#0B0E14] border border-zinc-200 dark:border-[#202735] text-xs"
                    >
                      {diag.severity === 'error' ? (
                        <AlertCircle className="w-3.5 h-3.5 text-red-500 mt-0.5 shrink-0" />
                      ) : diag.severity === 'warning' ? (
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-500 mt-0.5 shrink-0" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5 text-teal-500 mt-0.5 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <span className="font-mono text-[11px] text-zinc-500 mr-1.5">
                          Line {diag.line}:
                        </span>
                        <span className="text-zinc-800 dark:text-zinc-200">{diag.message}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {compileResult.success && compileResult.hexContent && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 font-mono truncate">
                      {compileResult.hexFileName}
                    </span>
                    <button
                      type="button"
                      onClick={onExportHex}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-teal-600 hover:bg-teal-500 text-white shrink-0 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download .hex
                    </button>
                  </div>
                  <pre className="p-3 rounded-lg bg-[#080B0F] text-teal-300 font-mono text-[11px] leading-5 overflow-x-auto max-h-56 border border-[#202735]">
                    {compileResult.hexContent}
                  </pre>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
};
