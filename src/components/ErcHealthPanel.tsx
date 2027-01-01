import React from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  ShieldAlert,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ErcReport } from '../types/circuit';

interface ErcHealthPanelProps {
  open: boolean;
  report: ErcReport;
  selectedComponentId: string | null;
  onClose: () => void;
  onSelectComponent: (componentId: string) => void;
}

export const ErcHealthPanel: React.FC<ErcHealthPanelProps> = ({
  open,
  report,
  selectedComponentId,
  onClose,
  onSelectComponent,
}) => {
  const isHealthy = report.issues.length === 0;

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          key="erc-health-panel"
          aria-label="Circuit Health and Electrical Rule Check"
          initial={{ opacity: 0, x: 16, scale: 0.98 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: 12, scale: 0.98 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="sk-surface-elevated absolute top-3 right-3 z-30 w-[min(360px,calc(100%-1.5rem))] max-h-[calc(100%-1.5rem)] flex flex-col rounded-2xl backdrop-blur-xl overflow-hidden origin-top-right"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="px-4 py-3 border-b border-[var(--sk-border)] flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              {isHealthy ? (
                <CheckCircle2 className="w-4 h-4 text-[#14C99A] shrink-0" />
              ) : report.criticalCount > 0 ? (
                <AlertOctagon className="w-4 h-4 text-red-500 shrink-0" />
              ) : (
                <ShieldAlert className="w-4 h-4 text-[#E9AA4B] shrink-0" />
              )}
              <div className="min-w-0">
                <h3 className="font-display text-xs font-bold tracking-tight text-[var(--sk-ink)] truncate">
                  Circuit Health · Bench ERC
                </h3>
                <p className="text-[11px] text-[var(--sk-ink-subtle)] tabular-nums">
                  {isHealthy
                    ? 'All 6 hardware checks passed'
                    : `${report.criticalCount} critical · ${report.warningCount} warning${report.warningCount === 1 ? '' : 's'}`}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Collapse Circuit Health panel"
              className="p-1.5 rounded-lg text-[var(--sk-ink-muted)] hover:bg-[var(--sk-surface-inset)] hover:text-[var(--sk-ink)] transition-colors cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {isHealthy ? (
              <div className="rounded-xl border border-[#14C99A]/30 bg-[#14C99A]/10 p-4 space-y-1.5">
                <p className="text-xs font-semibold text-[#0A8A68] dark:text-[#14C99A]">
                  Bench-Ready Hardware Check Passed
                </p>
                <p className="text-[11px] text-[var(--sk-ink-muted)] leading-relaxed">
                  No LED overcurrent, GPIO pin overloads, 1/4 W resistor overheating, floating inputs, missing IC decoupling caps, or non-logic MOSFET gate pitfalls detected.
                </p>
              </div>
            ) : (
              report.issues.map((issue) => {
                const isCritical = issue.severity === 'critical';
                const isSelected = selectedComponentId === issue.componentId;
                return (
                  <button
                    key={issue.id}
                    type="button"
                    onClick={() => onSelectComponent(issue.componentId)}
                    className={`w-full text-left rounded-xl border p-3 transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#E9AA4B] bg-[#E9AA4B]/12'
                        : isCritical
                        ? 'border-red-500/35 bg-red-500/8 hover:border-red-500/60'
                        : 'border-[#E9AA4B]/30 bg-[#E9AA4B]/8 hover:border-[#E9AA4B]/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0">
                        {isCritical ? (
                          <AlertOctagon className="w-3.5 h-3.5 text-red-500 shrink-0 mt-0.5" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5 text-[#E9AA4B] shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[var(--sk-ink)] leading-snug">
                            {issue.title}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] font-mono text-[var(--sk-ink-subtle)]">
                            <span className="truncate">{issue.componentLabel}</span>
                            {issue.metric && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span
                                  className={
                                    isCritical
                                      ? 'text-red-500 font-semibold'
                                      : 'text-[#B86B11] dark:text-[#E9AA4B] font-semibold'
                                  }
                                >
                                  {issue.metric}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-[var(--sk-ink-subtle)] shrink-0 mt-0.5" />
                    </div>

                    <p className="mt-2 text-[11px] text-[var(--sk-ink-muted)] leading-relaxed">
                      {issue.explanation}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
};
