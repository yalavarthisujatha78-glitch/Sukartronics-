import React, { useEffect, useState } from 'react';
import {
  Bug,
  Check,
  Copy,
  ExternalLink,
  Lightbulb,
  MessageSquareHeart,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  ADSENSE_PUBLISHER_ID,
  SUPPORT_BUG_URL,
  SUPPORT_FEATURE_URL,
  SUPPORT_ISSUES_URL,
} from '../data/educationalContent';

interface FeedbackSupportModalProps {
  open: boolean;
  onClose: () => void;
  onOpenPrivacyPolicy?: () => void;
  activeProjectSummary?: string;
}

export const FeedbackSupportModal: React.FC<FeedbackSupportModalProps> = ({
  open,
  onClose,
  onOpenPrivacyPolicy,
  activeProjectSummary,
}) => {
  const [copiedDiag, setCopiedDiag] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleCopyDiagnostic = async () => {
    const info = [
      'App: Sukartronics Microcontroller & Circuit Workbench',
      activeProjectSummary ? `Workspace: ${activeProjectSummary}` : null,
      `Viewport: ${window.innerWidth}x${window.innerHeight}`,
      `User-Agent: ${navigator.userAgent}`,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(info);
      setCopiedDiag(true);
      window.setTimeout(() => setCopiedDiag(false), 2400);
    } catch {
      // Ignore clipboard restrictions
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sukartronics-support-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[86dvh] flex flex-col rounded-xl bg-[#FAF9F6] dark:bg-[#12161F] border border-zinc-200 dark:border-[#262F3F] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Pinned Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-zinc-200 dark:border-[#222936] flex items-center justify-between gap-3 shrink-0 bg-[#FAF9F6] dark:bg-[#12161F]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
              <MessageSquareHeart className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            </div>
            <div className="min-w-0">
              <h2
                id="sukartronics-support-title"
                className="font-display text-base sm:text-lg font-bold tracking-tight text-zinc-950 dark:text-zinc-50"
              >
                Feedback &amp; Support
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                Sukartronics Circuit Simulator &amp; Hardware Workbench
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Feedback and Support modal"
            className="p-2 rounded-lg text-zinc-600 dark:text-zinc-300 bg-zinc-200/50 dark:bg-[#1B2230] hover:bg-zinc-200 dark:hover:bg-[#252E40] hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-4 sm:space-y-5">
          {/* Action Links */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <a
              href={SUPPORT_BUG_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="group p-4 rounded-xl border border-zinc-200 dark:border-[#242D3D] bg-white dark:bg-[#0D1118] hover:border-amber-500/70 transition-colors flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between">
                <Bug className="w-4 h-4 text-red-500" />
                <ExternalLink className="w-3.5 h-3.5 text-zinc-400 group-hover:text-amber-500 transition-colors" />
              </div>
              <div className="space-y-1">
                <p className="font-display text-sm font-bold text-zinc-950 dark:text-zinc-50">
                  Report a Bug
                </p>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  Flag wiring, ERC rule, breadboard, or C++ simulation issues.
                </p>
              </div>
            </a>

            <a
              href={SUPPORT_FEATURE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="group p-4 rounded-xl border border-zinc-200 dark:border-[#242D3D] bg-white dark:bg-[#0D1118] hover:border-teal-500/70 transition-colors flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between">
                <Lightbulb className="w-4 h-4 text-teal-500" />
                <ExternalLink className="w-3.5 h-3.5 text-zinc-400 group-hover:text-teal-500 transition-colors" />
              </div>
              <div className="space-y-1">
                <p className="font-display text-sm font-bold text-zinc-950 dark:text-zinc-50">
                  Request a Component
                </p>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  Suggest new ICs, sensors, MCUs, or starter circuits.
                </p>
              </div>
            </a>
          </div>

          {/* Environment Summary Copy Helper */}
          <div className="rounded-xl border border-zinc-200 dark:border-[#242D3D] bg-zinc-100/70 dark:bg-[#0D1118] px-4 py-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                Include environment details with bug reports
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-snug mt-0.5">
                Copies browser viewport &amp; workspace stats locally—no data is sent automatically.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyDiagnostic}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-zinc-300 dark:border-[#2C364A] bg-white dark:bg-[#151B26] text-zinc-800 dark:text-zinc-200 hover:border-amber-500/70 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              {copiedDiag ? (
                <>
                  <Check className="w-3.5 h-3.5 text-teal-500" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Info</span>
                </>
              )}
            </button>
          </div>

          {/* Privacy Summary */}
          <div className="rounded-xl border border-zinc-200 dark:border-[#242D3D] bg-white dark:bg-[#0E1219] p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
              <ShieldCheck className="w-4 h-4 text-teal-500 shrink-0" />
              <span>Privacy &amp; Local-First Summary</span>
            </div>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Sukartronics requires no login or account. Your circuits, component values, and Arduino C++ sketches stay strictly in your browser’s local storage unless you export a <code className="font-mono text-[11px]">.json</code> or <code className="font-mono text-[11px]">.hex</code> file. Standard display ads are served by Google AdSense (<code className="font-mono text-[11px]">{ADSENSE_PUBLISHER_ID}</code>).
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
              {onOpenPrivacyPolicy && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenPrivacyPolicy();
                  }}
                  className="font-medium text-amber-700 dark:text-amber-400 hover:underline underline-offset-4 cursor-pointer"
                >
                  Read Full Privacy Policy
                </button>
              )}
              <a
                href={SUPPORT_ISSUES_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-zinc-100 hover:underline underline-offset-4"
              >
                <span>Open Support Tracker</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>

        {/* Pinned Footer with explicit Close / Back button */}
        <div className="px-4 sm:px-6 py-3 border-t border-zinc-200 dark:border-[#222936] bg-[#F4F3EF]/85 dark:bg-[#0E1218] flex items-center justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-zinc-900 dark:bg-[#1E2635] hover:bg-amber-500 hover:text-zinc-950 text-zinc-100 transition-colors cursor-pointer"
          >
            Back / Close
          </button>
        </div>
      </div>
    </div>
  );
};
