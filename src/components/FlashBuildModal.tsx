import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  Cpu,
  Download,
  Hammer,
  ShieldAlert,
  Terminal,
  Usb,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { CompileResult, PlacedComponent } from '../types/circuit';
import {
  AVR_MCU_OPTIONS,
  AVR_PROGRAMMER_OPTIONS,
  buildAvrdudeCommand,
  detectAvrMcuOptionId,
  flashHexViaWebSerial,
  formatBomAsCsv,
  formatBomAsText,
  generateBomRows,
  isWebSerialSupported,
} from '../utils/hardwareBridge';

export type FlashBuildTab = 'flash' | 'avrdude' | 'bom';

interface FlashBuildModalProps {
  open: boolean;
  initialTab?: FlashBuildTab;
  projectName: string;
  components: PlacedComponent[];
  compileResult: CompileResult | null;
  hasValidHex: boolean;
  onClose: () => void;
  onCompile: () => void;
  onDownloadHex: () => void;
  onDownloadCsv: (csvText: string, fileName: string) => void;
}

const PORT_PRESETS = ['/dev/ttyACM0', 'COM3', '/dev/cu.usbmodem1101'];

export const FlashBuildModal: React.FC<FlashBuildModalProps> = ({
  open,
  initialTab = 'flash',
  projectName,
  components,
  compileResult,
  hasValidHex,
  onClose,
  onCompile,
  onDownloadHex,
  onDownloadCsv,
}) => {
  const [activeTab, setActiveTab] = useState<FlashBuildTab>(initialTab);
  const [mcuId, setMcuId] = useState<string>(() => detectAvrMcuOptionId(compileResult?.targetChip));
  const [programmerId, setProgrammerId] = useState<string>('arduino-optiboot');
  const [portName, setPortName] = useState<string>('/dev/ttyACM0');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Web Serial state
  const webSerialSupported = useMemo(() => isWebSerialSupported(), []);
  const [serialBaud, setSerialBaud] = useState<number>(115200);
  const [flashing, setFlashing] = useState(false);
  const [flashProgress, setFlashProgress] = useState(0);
  const [flashLogs, setFlashLogs] = useState<string[]>([]);
  const [flashStatus, setFlashStatus] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    if (!open) return;
    setActiveTab(initialTab);
    const detectedMcu = detectAvrMcuOptionId(compileResult?.targetChip);
    setMcuId(detectedMcu);
    const mcuOpt = AVR_MCU_OPTIONS.find((m) => m.id === detectedMcu);
    if (mcuOpt) setProgrammerId(mcuOpt.defaultProgrammerId);
  }, [open, initialTab, compileResult?.targetChip]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !flashing) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, flashing, onClose]);

  const selectedMcu = useMemo(
    () => AVR_MCU_OPTIONS.find((m) => m.id === mcuId) ?? AVR_MCU_OPTIONS[0],
    [mcuId]
  );
  const selectedProg = useMemo(
    () => AVR_PROGRAMMER_OPTIONS.find((p) => p.id === programmerId) ?? AVR_PROGRAMMER_OPTIONS[0],
    [programmerId]
  );

  const fallbackHexBase = (projectName || 'firmware').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'firmware';
  const hexFileName =
    compileResult?.hexFileName ||
    `${fallbackHexBase.startsWith('sukartronics') ? fallbackHexBase : `sukartronics_${fallbackHexBase}`}.hex`;

  const avrdudeCommand = useMemo(
    () =>
      buildAvrdudeCommand({
        mcuId,
        programmerId,
        port: portName,
        hexFileName,
      }),
    [mcuId, programmerId, portName, hexFileName]
  );

  const bomRows = useMemo(() => generateBomRows(components), [components]);
  const totalPartsCount = useMemo(
    () => bomRows.reduce((acc, row) => acc + row.quantity, 0),
    [bomRows]
  );

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Ignore clipboard restriction
    }
  };

  const handleWebSerialFlash = async () => {
    if (!compileResult?.success || !compileResult.hexContent) {
      onCompile();
      return;
    }
    setFlashing(true);
    setFlashProgress(2);
    setFlashLogs([]);
    setFlashStatus(null);
    const result = await flashHexViaWebSerial({
      hexContent: compileResult.hexContent,
      baudRate: serialBaud,
      onLog: (line) => setFlashLogs((prev) => [...prev.slice(-24), line]),
      onProgress: (pct) => setFlashProgress(pct),
    });
    setFlashStatus(result);
    setFlashing(false);
  };

  const handleExportBomCsv = () => {
    const base =
      (projectName || 'project')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_|_$/g, '') || 'project';
    const slug = base.startsWith('sukartronics') ? base : `sukartronics_${base}`;
    const csv = formatBomAsCsv(bomRows, projectName);
    onDownloadCsv(csv, `${slug}_bom.csv`);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="flash-build-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="flash-build-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[2px]"
          onClick={() => {
            if (!flashing) onClose();
          }}
        >
          <motion.div
            key="flash-build-dialog"
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30, mass: 0.75 }}
            className="w-full max-w-2xl max-h-[88dvh] flex flex-col rounded-xl bg-[#FAF9F6] dark:bg-[#11151E] border border-zinc-200 dark:border-[#262F3F] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-[#222936] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-teal-500/15 border border-teal-500/35 flex items-center justify-center shrink-0">
              <Cpu className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            </div>
            <div className="min-w-0">
              <h2
                id="flash-build-modal-title"
                className="font-display text-base sm:text-lg font-bold tracking-tight text-zinc-950 dark:text-zinc-50"
              >
                Flash &amp; Build · Hardware Bridge
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                {projectName} · Intel HEX, AVRDUDE CLI, Web Serial &amp; Bill of Materials
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={flashing}
            onClick={onClose}
            aria-label="Close Flash and Build modal"
            className="p-2 rounded-lg text-zinc-500 dark:text-zinc-400 hover:bg-zinc-200/70 dark:hover:bg-[#1D2432] hover:text-zinc-900 dark:hover:text-zinc-100 disabled:opacity-40 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Strip */}
        <div
          role="tablist"
          aria-label="Hardware export tools"
          className="px-5 pt-2.5 bg-[#F4F3EF] dark:bg-[#0D1017] border-b border-zinc-200 dark:border-[#222936] flex items-center gap-1 overflow-x-auto shrink-0"
        >
          {(
            [
              { id: 'flash', label: 'Intel HEX & USB Flash', icon: <Usb className="w-3.5 h-3.5" /> },
              { id: 'avrdude', label: 'AVRDUDE & Fuses', icon: <Terminal className="w-3.5 h-3.5" /> },
              {
                id: 'bom',
                label: `Bill of Materials (${totalPartsCount})`,
                icon: <ClipboardList className="w-3.5 h-3.5" />,
              },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-amber-500 text-zinc-950 dark:text-zinc-50 bg-[#FAF9F6] dark:bg-[#11151E]'
                    : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* TAB 1: INTEL HEX DOWNLOAD + WEB SERIAL */}
          {activeTab === 'flash' && (
            <>
              {/* Build Verification Summary Card */}
              <div className="rounded-xl border border-zinc-200 dark:border-[#242D3E] bg-white dark:bg-[#0C1017] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    {compileResult?.success && hasValidHex ? (
                      <CheckCircle2 className="w-4 h-4 text-teal-500 shrink-0" />
                    ) : compileResult && !compileResult.success ? (
                      <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                    ) : (
                      <Hammer className="w-4 h-4 text-amber-500 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-zinc-950 dark:text-zinc-50">
                        {compileResult?.success && hasValidHex
                          ? `Compiled & Ready (${compileResult.targetChip})`
                          : compileResult && !compileResult.success
                          ? 'Compilation Errors Detected'
                          : 'Sketch Modified — Compile Before Flashing'}
                      </p>
                      <p className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 truncate">
                        {hexFileName}
                        {compileResult?.success
                          ? ` · ${compileResult.flashUsedBytes.toLocaleString()} / ${compileResult.flashMaxBytes.toLocaleString()} B Flash · ${compileResult.sramUsedBytes.toLocaleString()} B SRAM`
                          : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={onCompile}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Hammer className="w-3.5 h-3.5" />
                      <span>{compileResult ? 'Recompile' : 'Compile Sketch'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onDownloadHex}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-teal-600 hover:bg-teal-500 text-white transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download .hex</span>
                    </button>
                  </div>
                </div>

                {compileResult && !compileResult.success && (
                  <div className="rounded-lg bg-red-500/10 border border-red-500/30 p-3 space-y-1">
                    {compileResult.diagnostics
                      .filter((d) => d.severity === 'error')
                      .slice(0, 3)
                      .map((diag, i) => (
                        <p key={i} className="text-[11px] text-red-700 dark:text-red-300 font-mono">
                          Line {diag.line}: {diag.message}
                        </p>
                      ))}
                  </div>
                )}
              </div>

              {/* Progressive Enhancement: Web Serial USB Flasher */}
              <div className="rounded-xl border border-zinc-200 dark:border-[#242D3E] bg-white dark:bg-[#0C1017] p-4 space-y-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Usb className="w-4 h-4 text-amber-500 shrink-0" />
                      <h3 className="font-display text-sm font-bold text-zinc-950 dark:text-zinc-50">
                        Flash via USB (Web Serial · Optiboot)
                      </h3>
                    </div>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                      Upload Intel HEX directly from Chromium desktop browsers to Arduino Uno / Nano boards over USB without installing local tools.
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md font-mono text-[10px] font-semibold whitespace-nowrap shrink-0 ${
                      webSerialSupported
                        ? 'bg-teal-500/15 text-teal-700 dark:text-teal-300 border border-teal-500/35'
                        : 'bg-zinc-200 dark:bg-[#1D2432] text-zinc-600 dark:text-zinc-400 border border-zinc-300 dark:border-[#2A3346]'
                    }`}
                  >
                    {webSerialSupported ? 'Browser Ready' : 'Fallback Mode'}
                  </span>
                </div>

                {webSerialSupported ? (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <label className="inline-flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300">
                        <span className="font-medium">Bootloader Baud:</span>
                        <select
                          value={serialBaud}
                          disabled={flashing}
                          onChange={(e) => setSerialBaud(Number(e.target.value))}
                          className="px-2.5 py-1.5 rounded-lg font-mono text-xs bg-[#FAF9F6] dark:bg-[#121722] border border-zinc-300 dark:border-[#2C364A] text-zinc-900 dark:text-zinc-100 cursor-pointer"
                        >
                          <option value={115200}>115200 (Uno / New Nano Optiboot)</option>
                          <option value={57600}>57600 (Nano Old Bootloader)</option>
                        </select>
                      </label>

                      <button
                        type="button"
                        disabled={flashing}
                        onClick={handleWebSerialFlash}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-zinc-900 dark:bg-amber-500 hover:bg-zinc-800 dark:hover:bg-amber-400 text-zinc-50 dark:text-zinc-950 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Usb className="w-3.5 h-3.5" />
                        <span>{flashing ? 'Flashing Board...' : 'Flash via USB (Web Serial)'}</span>
                      </button>
                    </div>

                    {(flashing || flashProgress > 0) && (
                      <div className="space-y-1.5">
                        <div className="h-1.5 rounded-full bg-zinc-200 dark:bg-[#1D2433] overflow-hidden">
                          <div
                            className="h-full bg-teal-500 transition-all duration-200"
                            style={{ width: `${flashProgress}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {flashStatus && (
                      <div
                        className={`p-3 rounded-lg border text-xs flex items-start gap-2 ${
                          flashStatus.ok
                            ? 'bg-teal-500/10 border-teal-500/35 text-teal-800 dark:text-teal-200'
                            : 'bg-amber-500/10 border-amber-500/35 text-amber-900 dark:text-amber-200'
                        }`}
                      >
                        {flashStatus.ok ? (
                          <CheckCircle2 className="w-4 h-4 text-teal-500 shrink-0 mt-0.5" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                        )}
                        <span>{flashStatus.message}</span>
                      </div>
                    )}

                    {flashLogs.length > 0 && (
                      <pre className="p-3 rounded-lg bg-[#080B0F] border border-[#202735] font-mono text-[11px] leading-5 text-teal-300 max-h-36 overflow-y-auto whitespace-pre-wrap">
                        {flashLogs.join('\n')}
                      </pre>
                    )}
                  </>
                ) : (
                  <div className="rounded-lg border border-amber-500/35 bg-amber-500/8 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
                      Your current browser does not expose the Web Serial API (supported on desktop Chrome, Edge, and Brave). Download the <code className="font-mono">.hex</code> file above and flash with our ready-to-run <code className="font-mono">avrdude</code> command instead.
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('avrdude')}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      View AVRDUDE CLI
                    </button>
                  </div>
                )}
              </div>
            </>
          )}

          {/* TAB 2: AUTO-GENERATED AVRDUDE COMMAND + FUSE SAFETY NOTE */}
          {activeTab === 'avrdude' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1.5 text-xs">
                  <span className="font-semibold text-zinc-800 dark:text-zinc-200">Target Microcontroller</span>
                  <select
                    value={mcuId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setMcuId(nextId);
                      const found = AVR_MCU_OPTIONS.find((m) => m.id === nextId);
                      if (found) setProgrammerId(found.defaultProgrammerId);
                    }}
                    className="w-full px-3 py-2 rounded-lg text-xs bg-white dark:bg-[#0B0F16] border border-zinc-300 dark:border-[#2A3346] text-zinc-900 dark:text-zinc-100 cursor-pointer"
                  >
                    {AVR_MCU_OPTIONS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1.5 text-xs">
                  <span className="font-semibold text-zinc-800 dark:text-zinc-200">Programmer / Protocol</span>
                  <select
                    value={programmerId}
                    onChange={(e) => setProgrammerId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-xs bg-white dark:bg-[#0B0F16] border border-zinc-300 dark:border-[#2A3346] text-zinc-900 dark:text-zinc-100 cursor-pointer"
                  >
                    {AVR_PROGRAMMER_OPTIONS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {selectedProg.needsPort && (
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <label htmlFor="avrdude-port-input" className="font-semibold text-zinc-800 dark:text-zinc-200">
                      Serial Port
                    </label>
                    <div className="flex items-center gap-1">
                      {PORT_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setPortName(preset)}
                          className={`px-2 py-0.5 rounded font-mono text-[10px] cursor-pointer transition-colors ${
                            portName === preset
                              ? 'bg-amber-500 text-zinc-950 font-semibold'
                              : 'bg-zinc-200 dark:bg-[#1B2230] text-zinc-700 dark:text-zinc-300 hover:bg-zinc-300 dark:hover:bg-[#252E40]'
                          }`}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    id="avrdude-port-input"
                    type="text"
                    value={portName}
                    onChange={(e) => setPortName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg font-mono text-xs bg-white dark:bg-[#0B0F16] border border-zinc-300 dark:border-[#2A3346] text-zinc-900 dark:text-amber-200"
                  />
                </div>
              )}

              {/* Generated Command Block */}
              <div className="rounded-xl border border-zinc-200 dark:border-[#242D3E] bg-[#080B0F] overflow-hidden">
                <div className="px-3.5 py-2 border-b border-[#1E2534] flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] text-zinc-400">
                    Copy &amp; Run in Terminal (after downloading {hexFileName})
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText('avrdude', avrdudeCommand)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[#18202E] hover:bg-amber-500 hover:text-zinc-950 text-zinc-200 transition-colors cursor-pointer"
                  >
                    {copiedKey === 'avrdude' ? (
                      <>
                        <Check className="w-3 h-3 text-teal-400" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy Command</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-3.5 font-mono text-xs text-amber-300 overflow-x-auto whitespace-pre-wrap break-all">
                  {avrdudeCommand}
                </pre>
              </div>

              {/* Compact AVR Fuse-Bit Safety Notice */}
              <div className="rounded-xl border border-amber-500/40 bg-amber-500/8 p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>AVR Fuse-Bit Safety Note ({selectedMcu.avrdudePart})</span>
                </div>
                <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
                  {selectedMcu.fuseNote}
                </p>
                <p className="font-mono text-[11px] text-zinc-800 dark:text-amber-200/90 pt-1">
                  Factory Reference Fuses: {selectedMcu.defaultFuses}
                </p>
              </div>
            </>
          )}

          {/* TAB 3: BILL OF MATERIALS (BOM) */}
          {activeTab === 'bom' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-sm font-bold text-zinc-950 dark:text-zinc-50">
                    Project Bill of Materials
                  </h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                    {bomRows.length} unique line item{bomRows.length === 1 ? '' : 's'} · {totalPartsCount} total component{totalPartsCount === 1 ? '' : 's'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={bomRows.length === 0}
                    onClick={() => copyText('bom', formatBomAsText(bomRows, projectName))}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-zinc-300 dark:border-[#2C364A] bg-white dark:bg-[#151B26] text-zinc-800 dark:text-zinc-200 hover:border-amber-500/70 disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {copiedKey === 'bom' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-teal-500" />
                        <span>Copied BOM</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy BOM</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={bomRows.length === 0}
                    onClick={handleExportBomCsv}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download CSV</span>
                  </button>
                </div>
              </div>

              {bomRows.length === 0 ? (
                <div className="p-8 rounded-xl border border-dashed border-zinc-300 dark:border-[#2A3346] text-center text-xs text-zinc-500 dark:text-zinc-400">
                  Place components on the breadboard canvas to generate a Bill of Materials.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-[#242D3E]">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-zinc-100/90 dark:bg-[#141A25] border-b border-zinc-200 dark:border-[#242D3E]">
                        <th className="px-3.5 py-2.5 font-semibold text-zinc-900 dark:text-zinc-100">Component</th>
                        <th className="px-3.5 py-2.5 font-semibold text-zinc-900 dark:text-zinc-100">Value / Part #</th>
                        <th className="px-3.5 py-2.5 font-semibold text-zinc-900 dark:text-zinc-100 text-right">Quantity</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200 dark:divide-[#202735] bg-white dark:bg-[#0C1017]">
                      {bomRows.map((row) => (
                        <tr key={row.key}>
                          <td className="px-3.5 py-2 font-medium text-zinc-900 dark:text-zinc-100">
                            {row.partName}
                          </td>
                          <td className="px-3.5 py-2 font-mono text-[11px] text-zinc-600 dark:text-zinc-300">
                            <span>{row.spec}</span>
                            {row.partNumber && row.partNumber !== '—' && (
                              <span className="text-zinc-400 dark:text-zinc-500"> · {row.partNumber}</span>
                            )}
                          </td>
                          <td className="px-3.5 py-2 font-mono font-bold text-amber-700 dark:text-amber-400 tabular-nums text-right">
                            {row.quantity}×
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      </motion.div>
    </motion.div>
      )}
    </AnimatePresence>
  );
};
