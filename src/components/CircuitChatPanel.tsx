import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  CheckSquare,
  Code2,
  Copy,
  ImagePlus,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { COMPONENT_MAP } from '../data/componentsCatalog';
import {
  CompileResult,
  ErcReport,
  PlacedComponent,
  SerialEntry,
  WireConnection,
} from '../types/circuit';

interface CircuitChatPanelProps {
  open: boolean;
  onClose: () => void;
  projectName: string;
  components: PlacedComponent[];
  wires: WireConnection[];
  code: string;
  ercReport: ErcReport;
  compileResult: CompileResult | null;
  serialLogs: SerialEntry[];
  selectedComponentId: string | null;
  activeCodeTab?: string;
  onApplyCode: (code: string) => void;
  onSendToTasks?: (title: string, notes: string) => void;
}

type SupportedActionName =
  | 'place_component'
  | 'connect_wire'
  | 'remove_component'
  | 'update_component_props'
  | 'set_arduino_code'
  | 'load_starter_circuit';

type ChatMode = 'fast' | 'smart';

interface ImageAttachment {
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp';
  data: string; // raw base64 without data: prefix
  previewUrl: string;
  name: string;
}

interface ActionStatusItem {
  requestId: string;
  action: SupportedActionName;
  label: string;
  status: 'pending' | 'ok' | 'error';
  detail?: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'error';
  text: string;
  imagePreview?: string;
  actions?: ActionStatusItem[];
  retryPrompt?: string;
}

interface ServerAction {
  action: SupportedActionName;
  params: Record<string, unknown>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

const ALLOWED_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_IMAGE_RAW_BYTES = 12 * 1024 * 1024;
const MAX_IMAGE_BASE64_CHARS = 3_800_000;

function summarizeAction(action: ServerAction): string {
  switch (action.action) {
    case 'place_component': {
      const type = String(action.params.type || 'component');
      const id = action.params.id ? ` (${String(action.params.id)})` : '';
      return `Place ${type}${id}`;
    }
    case 'connect_wire': {
      const from = `${String(action.params.fromComponentId || '?')}.${String(action.params.fromPinId || '?')}`;
      const to = `${String(action.params.toComponentId || '?')}.${String(action.params.toPinId || '?')}`;
      return `Wire ${from} → ${to}`;
    }
    case 'remove_component':
      return `Remove ${String(action.params.id || 'component')}`;
    case 'update_component_props': {
      const id = String(action.params.id || 'component');
      const keys =
        action.params.props && typeof action.params.props === 'object'
          ? Object.entries(action.params.props as Record<string, unknown>)
              .slice(0, 3)
              .map(([k, v]) => `${k}=${String(v)}`)
              .join(', ')
          : '';
      return keys ? `Update ${id} (${keys})` : `Update ${id}`;
    }
    case 'set_arduino_code':
      return 'Update Arduino C++ sketch';
    case 'load_starter_circuit':
      return `Load starter: ${String(action.params.presetId || '')}`;
    default:
      return String(action.action);
  }
}

async function prepareImageAttachment(file: File): Promise<ImageAttachment> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Please choose a PNG, JPEG, or WebP image.');
  }
  if (file.size > MAX_IMAGE_RAW_BYTES) {
    throw new Error('Image is too large (max 12 MB).');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Could not read image file.'));
    };
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.readAsDataURL(file);
  });

  const mimeType = file.type as ImageAttachment['mimeType'];
  const rawBase64 = dataUrl.includes(',') ? dataUrl.slice(dataUrl.indexOf(',') + 1) : dataUrl;

  if (rawBase64.length <= MAX_IMAGE_BASE64_CHARS && file.size <= 2_500_000) {
    return {
      mimeType,
      data: rawBase64,
      previewUrl: dataUrl,
      name: file.name || 'circuit-photo',
    };
  }

  // Downscale larger photos client-side to keep requests fast and reliable
  const resized = await new Promise<{ dataUrl: string; base64: string }>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1400;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Could not process image.'));
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const outUrl = canvas.toDataURL('image/jpeg', 0.82);
      const outB64 = outUrl.includes(',') ? outUrl.slice(outUrl.indexOf(',') + 1) : outUrl;
      resolve({ dataUrl: outUrl, base64: outB64 });
    };
    img.onerror = () => reject(new Error('Could not decode image.'));
    img.src = dataUrl;
  });

  if (resized.base64.length > 5_200_000) {
    throw new Error('Image is still too large after compression.');
  }

  return {
    mimeType: 'image/jpeg',
    data: resized.base64,
    previewUrl: resized.dataUrl,
    name: file.name || 'circuit-photo.jpg',
  };
}

function looksLikeArduinoSketch(lang: string, codeText: string): boolean {
  const norm = lang.trim().toLowerCase();
  if (norm === 'cpp' || norm === 'c++' || norm === 'ino' || norm === 'arduino' || norm === 'c') {
    return /void\s+(setup|loop)\s*\(|pinMode\s*\(|digitalWrite\s*\(|analogRead\s*\(|Serial\.begin/.test(
      codeText
    );
  }
  return /void\s+setup\s*\([\s\S]*void\s+loop\s*\(/.test(codeText);
}

type MessageSegment =
  | { kind: 'text'; content: string }
  | { kind: 'code'; lang: string; content: string };

function parseMessageSegments(text: string): MessageSegment[] {
  const segments: MessageSegment[] = [];
  const regex = /```([a-zA-Z0-9_+-]*)\n?([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ kind: 'text', content: text.slice(lastIndex, match.index) });
    }
    segments.push({
      kind: 'code',
      lang: match[1] || '',
      content: match[2].replace(/\n$/, ''),
    });
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    segments.push({ kind: 'text', content: text.slice(lastIndex) });
  }
  return segments;
}

function renderInlineFormatted(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const pattern = /(`[^`\n]+`|\*\*[^*\n]+\*\*)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) {
      nodes.push(text.slice(last, match.index));
    }
    const token = match[0];
    if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={`${keyPrefix}-c-${idx++}`}
          className="px-1 py-0.5 rounded bg-zinc-200/80 dark:bg-[#0D1219] text-zinc-900 dark:text-amber-200 font-mono text-[11px]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={`${keyPrefix}-b-${idx++}`} className="font-semibold text-zinc-950 dark:text-white">
          {token.slice(2, -2)}
        </strong>
      );
    }
    last = pattern.lastIndex;
  }

  if (last < text.length) {
    nodes.push(text.slice(last));
  }
  return nodes;
}

const CodeBlockCard: React.FC<{
  lang: string;
  content: string;
  onApplyCode: (code: string) => void;
}> = ({ lang, content, onApplyCode }) => {
  const [copied, setCopied] = useState(false);
  const canApply = looksLikeArduinoSketch(lang, content);

  const handleCopy = () => {
    void navigator.clipboard?.writeText(content).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    });
  };

  return (
    <div className="my-1.5 rounded-lg border border-zinc-300 dark:border-[#2A3344] bg-zinc-950 text-zinc-100 overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-2.5 py-1 border-b border-zinc-800 bg-zinc-900/90">
        <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
          {lang || 'code'}
        </span>
        <div className="flex items-center gap-1.5">
          {canApply && (
            <button
              type="button"
              onClick={() => onApplyCode(content)}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500 hover:bg-amber-400 text-zinc-950 text-[10px] font-semibold transition-colors cursor-pointer"
            >
              <Code2 className="w-3 h-3" />
              Apply to Sketch
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[10px] font-medium transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-3 h-3 text-teal-400" /> : <Copy className="w-3 h-3" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>
      <pre className="p-2.5 text-[11px] leading-relaxed font-mono overflow-x-auto max-h-56">
        <code>{content}</code>
      </pre>
    </div>
  );
};

export const CircuitChatPanel: React.FC<CircuitChatPanelProps> = ({
  open,
  onClose,
  projectName,
  components,
  wires,
  code,
  ercReport,
  compileResult,
  serialLogs,
  selectedComponentId,
  activeCodeTab,
  onApplyCode,
  onSendToTasks,
}) => {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<ChatMode>('fast');
  const [attachment, setAttachment] = useState<ImageAttachment | null>(null);
  const [listening, setListening] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const msgSeqRef = useRef(1);
  const speechSupported = useMemo(() => Boolean(getSpeechRecognitionCtor()), []);

  const nextId = useCallback((prefix: string) => {
    const seq = msgSeqRef.current++;
    return `${prefix}-${Date.now()}-${seq}`;
  }, []);

  useEffect(() => {
    if (!open) return;
    window.setTimeout(() => inputRef.current?.focus(), 60);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [open, messages.length, loading]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore stop errors on unmount
      }
    };
  }, []);

  // Listen for acknowledgements from our window.postMessage circuit bridge
  useEffect(() => {
    const onAck = (event: MessageEvent) => {
      if (event.source !== window || event.origin !== window.location.origin) return;
      const data = event.data;
      if (
        !data ||
        typeof data !== 'object' ||
        data.source !== 'sukartronics-workbench' ||
        typeof data.requestId !== 'string'
      ) {
        return;
      }

      setMessages((prev) =>
        prev.map((msg) => {
          if (!msg.actions?.some((a) => a.requestId === data.requestId)) return msg;
          return {
            ...msg,
            actions: msg.actions.map((a) =>
              a.requestId === data.requestId
                ? {
                    ...a,
                    status: data.ok ? 'ok' : 'error',
                    detail: data.ok
                      ? undefined
                      : typeof data.error === 'string'
                        ? data.error
                        : 'Action failed',
                  }
                : a
            ),
          };
        })
      );
    };

    window.addEventListener('message', onAck);
    return () => window.removeEventListener('message', onAck);
  }, []);

  const quickPrompts = useMemo(() => {
    const prompts: string[] = [];
    if (ercReport.issues.length > 0) {
      prompts.push(
        `Fix the ${ercReport.issues.length} ERC issue${ercReport.issues.length === 1 ? '' : 's'} in my circuit`
      );
    }
    if (compileResult && !compileResult.success) {
      prompts.push('Debug my Arduino C++ compile errors');
    }
    prompts.push('Place an LED and breadboard');
    prompts.push('Explain my current circuit');
    if (prompts.length < 4) {
      prompts.push('Write an Arduino blink sketch for pin 13');
    }
    return prompts.slice(0, 4);
  }, [ercReport.issues.length, compileResult]);

  const handleAttachFile = useCallback(async (file: File | undefined) => {
    if (!file) return;
    try {
      const prepared = await prepareImageAttachment(file);
      setAttachment(prepared);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'error',
          text: err instanceof Error ? err.message : 'Unable to attach image.',
        },
      ]);
    }
  }, []);

  const handlePaste = useCallback(
    (e: React.ClipboardEvent<HTMLInputElement>) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            void handleAttachFile(file);
            return;
          }
        }
      }
    },
    [handleAttachFile]
  );

  const toggleVoice = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return;

    if (listening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore
      }
      setListening(false);
      return;
    }

    try {
      const recognition = new Ctor();
      recognition.lang = 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      recognition.onerror = () => setListening(false);
      recognition.onend = () => setListening(false);
      recognitionRef.current = recognition;
      setListening(true);
      recognition.start();
    } catch {
      setListening(false);
    }
  }, [listening]);

  const sendMessage = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      const activeAttachment = attachment;
      if ((!text && !activeAttachment) || loading) return;

      const userMsg: ChatMessage = {
        id: nextId('u'),
        role: 'user',
        text: text || 'Inspect this circuit image.',
        imagePreview: activeAttachment?.previewUrl,
      };
      const history = messages
        .filter((m): m is ChatMessage & { role: 'user' | 'assistant' } => m.role !== 'error')
        .slice(-10)
        .map((m) => ({ role: m.role, text: m.text }));

      setMessages((prev) => [...prev, userMsg]);
      setInput('');
      setAttachment(null);
      setLoading(true);

      try {
        const bomCounts: Record<string, number> = {};
        for (const comp of components) {
          bomCounts[comp.type] = (bomCounts[comp.type] || 0) + 1;
        }
        const circuitContext = {
          projectName,
          activeTab: activeCodeTab,
          selectedComponentId: selectedComponentId || undefined,
          bomSummary: {
            totalParts: components.length,
            totalWires: wires.length,
            countsByType: bomCounts,
          },
          components: components.slice(0, 45).map((c) => ({
            id: c.id,
            type: c.type,
            x: Math.round(c.x),
            y: Math.round(c.y),
            props: c.props,
            pins: (COMPONENT_MAP[c.type]?.pins || []).slice(0, 32).map((p) => p.id),
          })),
          wires: wires.slice(0, 70).map((w) => ({
            fromComponentId: w.fromComponentId,
            fromPinId: w.fromPinId,
            toComponentId: w.toComponentId,
            toPinId: w.toPinId,
          })),
          ercIssues: ercReport.issues.slice(0, 15).map((i) => ({
            severity: i.severity,
            ruleId: i.ruleId,
            componentId: i.componentId,
            title: i.title,
            metric: i.metric,
            explanation: i.explanation,
          })),
          compileSummary: compileResult
            ? {
                success: compileResult.success,
                targetChip: compileResult.targetChip,
                flashUsedBytes: compileResult.flashUsedBytes,
                diagnostics: compileResult.diagnostics.slice(0, 12).map((d) => ({
                  line: d.line,
                  severity: d.severity,
                  message: d.message,
                })),
              }
            : undefined,
          serialLogs: serialLogs.slice(-12).map((s) => s.text),
          code: code.slice(0, 4000),
        };

        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: text,
            history,
            circuitContext,
            mode,
            image: activeAttachment
              ? { mimeType: activeAttachment.mimeType, data: activeAttachment.data }
              : undefined,
          }),
        });

        const payload = (await response.json().catch(() => ({}))) as {
          reply?: string;
          actions?: ServerAction[];
          error?: string;
        };

        if (!response.ok) {
          throw new Error(payload.error || `Request failed (${response.status})`);
        }

        const serverActions = Array.isArray(payload.actions) ? payload.actions : [];
        const trackedActions: ActionStatusItem[] = serverActions.map((act, idx) => ({
          requestId: `${nextId('chat')}-${idx}`,
          action: act.action,
          label: summarizeAction(act),
          status: 'pending',
        }));

        const assistantMsg: ChatMessage = {
          id: nextId('a'),
          role: 'assistant',
          text: payload.reply || 'Done.',
          actions: trackedActions.length > 0 ? trackedActions : undefined,
        };

        setMessages((prev) => [...prev, assistantMsg]);

        // Dispatch sequentially via the app's validated postMessage bridge
        serverActions.forEach((act, idx) => {
          const reqId = trackedActions[idx].requestId;
          window.postMessage(
            {
              action: act.action,
              params: act.params,
              requestId: reqId,
            },
            window.location.origin
          );
        });
      } catch (err) {
        setMessages((prev) => [
          ...prev,
          {
            id: nextId('e'),
            role: 'error',
            text: err instanceof Error ? err.message : 'Unable to send message.',
            retryPrompt: text || undefined,
          },
        ]);
      } finally {
        setLoading(false);
      }
    },
    [
      attachment,
      loading,
      messages,
      projectName,
      activeCodeTab,
      selectedComponentId,
      components,
      wires,
      ercReport.issues,
      compileResult,
      serialLogs,
      code,
      mode,
      nextId,
    ]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="circuit-chat-drawer"
          id="chat-container"
          role="dialog"
          aria-label="Circuit Chat Assistant"
          initial={{ opacity: 0, y: -12, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.97 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="fixed top-[102px] lg:top-[62px] right-2.5 sm:right-4 z-40 w-[min(392px,calc(100vw-1.25rem))] max-h-[calc(100dvh-7.25rem)] lg:max-h-[min(580px,calc(100dvh-4.75rem))] flex flex-col rounded-xl border border-zinc-300 dark:border-[#2A3344] bg-[#FAF9F6] dark:bg-[#0F131A] shadow-2xl overflow-hidden origin-top-right"
        >
      {/* Header */}
      <div className="px-3.5 py-2.5 border-b border-zinc-200 dark:border-[#222936] bg-white dark:bg-[#131822] flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0 flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-amber-500 shrink-0" />
          <div className="min-w-0">
            <p className="text-xs font-bold text-zinc-950 dark:text-zinc-50 truncate">
              Circuit Assistant
            </p>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
              Wiring, ERC &amp; Arduino C++
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => setMessages([])}
              title="Clear chat"
              aria-label="Clear chat"
              className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-200/60 dark:hover:bg-[#1F2736] transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            title="Close chat"
            aria-label="Close chat"
            className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-200/60 dark:hover:bg-[#1F2736] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Mode Controls */}
      <div className="px-3 py-1.5 border-b border-zinc-200/80 dark:border-[#1E2532] bg-zinc-50/90 dark:bg-[#10151E] flex items-center justify-between gap-2 shrink-0">
        <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
          Response mode
        </span>

        <div className="inline-flex rounded-md border border-zinc-200 dark:border-[#263042] overflow-hidden text-[11px] p-0.5 gap-0.5 bg-zinc-200/50 dark:bg-[#0C1017]">
          <button
            type="button"
            onClick={() => setMode('fast')}
            title="Quick answers and circuit placement"
            className={`relative inline-flex items-center gap-1 px-2 py-0.5 rounded font-medium transition-colors cursor-pointer ${
              mode === 'fast'
                ? 'text-white dark:text-zinc-950'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
            }`}
          >
            {mode === 'fast' && (
              <motion.span
                layoutId="chat-mode-pill"
                transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                className="absolute inset-0 rounded bg-zinc-900 dark:bg-zinc-100"
              />
            )}
            <Zap className="relative z-10 w-3 h-3" />
            <span className="relative z-10">Fast</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('smart')}
            title="Deeper debugging for ERC and Arduino C++"
            className={`relative inline-flex items-center gap-1 px-2 py-0.5 rounded font-medium transition-colors cursor-pointer ${
              mode === 'smart'
                ? 'text-white dark:text-zinc-950'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
            }`}
          >
            {mode === 'smart' && (
              <motion.span
                layoutId="chat-mode-pill"
                transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                className="absolute inset-0 rounded bg-zinc-900 dark:bg-zinc-100"
              />
            )}
            <Sparkles className="relative z-10 w-3 h-3" />
            <span className="relative z-10">Smart</span>
          </button>
        </div>
      </div>

      {/* Messages */}
      <div
        id="chat-messages"
        className="flex-1 min-h-[180px] overflow-y-auto p-3 space-y-2.5 text-xs"
      >
        {messages.length === 0 ? (
          <div className="space-y-2.5 py-1">
            <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Ask about formulas, ERC warnings, Arduino C++, or upload a breadboard photo. I can place, rewire, edit values, and update your sketch directly.
            </p>
            <div className="flex flex-col gap-1.5">
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void sendMessage(prompt)}
                  className="text-left px-2.5 py-2 rounded-lg border border-zinc-200 dark:border-[#242C3B] bg-white dark:bg-[#141A24] text-zinc-800 dark:text-zinc-200 hover:border-amber-500/60 transition-colors cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const segments =
              msg.role === 'assistant' ? parseMessageSegments(msg.text) : null;

            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[92%] rounded-lg px-3 py-2 leading-relaxed break-words ${
                    msg.role === 'user'
                      ? 'bg-amber-500 text-zinc-950 font-medium whitespace-pre-wrap'
                      : msg.role === 'error'
                        ? 'bg-red-500/10 border border-red-500/40 text-red-700 dark:text-red-300 whitespace-pre-wrap'
                        : 'bg-white dark:bg-[#171E2A] border border-zinc-200 dark:border-[#263042] text-zinc-800 dark:text-zinc-100'
                  }`}
                >
                  {msg.imagePreview && (
                    <img
                      src={msg.imagePreview}
                      alt="Uploaded circuit"
                      className="mb-1.5 max-h-36 w-auto rounded-md border border-black/10 object-contain bg-black/5"
                    />
                  )}
                  {segments ? (
                    segments.map((seg, idx) =>
                      seg.kind === 'code' ? (
                        <CodeBlockCard
                          key={`${msg.id}-seg-${idx}`}
                          lang={seg.lang}
                          content={seg.content}
                          onApplyCode={onApplyCode}
                        />
                      ) : (
                        <span
                          key={`${msg.id}-seg-${idx}`}
                          className="whitespace-pre-wrap"
                        >
                          {renderInlineFormatted(seg.content, `${msg.id}-${idx}`)}
                        </span>
                      )
                    )
                  ) : (
                    msg.text
                  )}
                </div>

                {msg.role === 'error' && msg.retryPrompt && (
                  <button
                    type="button"
                    onClick={() => void sendMessage(msg.retryPrompt!)}
                    disabled={loading}
                    className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium text-red-600 dark:text-red-300 hover:bg-red-500/10 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Retry</span>
                  </button>
                )}

                {msg.role === 'assistant' && onSendToTasks && (
                  <button
                    type="button"
                    onClick={() => {
                      const plain = msg.text
                        .replace(/```[\s\S]*?```/g, '')
                        .replace(/[*`#]/g, '')
                        .replace(/\s+/g, ' ')
                        .trim();
                      const firstSentence =
                        plain.split(/(?<=[.!?])\s+/)[0] || `Review note: ${projectName}`;
                      const title =
                        firstSentence.length > 90
                          ? `${firstSentence.slice(0, 87).trim()}…`
                          : firstSentence;
                      onSendToTasks(title, plain.slice(0, 500));
                    }}
                    className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium text-zinc-500 hover:text-teal-600 dark:text-zinc-400 dark:hover:text-teal-400 hover:bg-teal-500/10 transition-colors cursor-pointer"
                  >
                    <CheckSquare className="w-3 h-3" />
                    <span>Save to Tasks</span>
                  </button>
                )}

                {msg.actions && msg.actions.length > 0 && (
                  <div className="mt-1.5 max-w-[94%] space-y-1">
                    {msg.actions.map((act) => (
                      <div
                        key={act.requestId}
                        className={`flex items-center gap-1.5 text-[11px] font-mono px-2 py-1 rounded border ${
                          act.status === 'ok'
                            ? 'border-teal-500/40 bg-teal-500/10 text-teal-700 dark:text-teal-300'
                            : act.status === 'error'
                              ? 'border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300'
                              : 'border-zinc-300 dark:border-[#2A3344] text-zinc-500 dark:text-zinc-400'
                        }`}
                      >
                        {act.status === 'ok' ? (
                          <CheckCircle2 className="w-3 h-3 shrink-0" />
                        ) : act.status === 'error' ? (
                          <AlertCircle className="w-3 h-3 shrink-0" />
                        ) : (
                          <Loader2 className="w-3 h-3 shrink-0 animate-spin" />
                        )}
                        <span className="truncate">
                          {act.label}
                          {act.detail ? ` — ${act.detail}` : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            );
          })
        )}

        {loading && (
          <div className="flex items-center gap-2 text-zinc-500 dark:text-zinc-400 py-1">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-500" />
            <span>Thinking...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Attachment Preview */}
      {attachment && (
        <div className="px-3 py-1.5 border-t border-zinc-200 dark:border-[#222936] bg-zinc-100/80 dark:bg-[#141A24] flex items-center gap-2 shrink-0">
          <img
            src={attachment.previewUrl}
            alt="Preview"
            className="w-9 h-9 rounded object-cover border border-zinc-300 dark:border-[#2A3344]"
          />
          <span className="flex-1 min-w-0 text-[11px] text-zinc-700 dark:text-zinc-300 truncate">
            {attachment.name}
          </span>
          <button
            type="button"
            onClick={() => setAttachment(null)}
            aria-label="Remove attached image"
            className="p-1 rounded text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Input row */}
      <form
        onSubmit={handleSubmit}
        className="p-2 border-t border-zinc-200 dark:border-[#222936] bg-white dark:bg-[#131822] flex items-center gap-1.5 shrink-0"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(e) => {
            void handleAttachFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={loading}
          title="Attach circuit or breadboard photo"
          aria-label="Attach photo"
          className="p-2 rounded-lg text-zinc-600 dark:text-zinc-400 hover:text-amber-500 hover:bg-zinc-100 dark:hover:bg-[#1B2230] disabled:opacity-50 transition-colors cursor-pointer shrink-0"
        >
          <ImagePlus className="w-4 h-4" />
        </button>

        {speechSupported && (
          <button
            type="button"
            onClick={toggleVoice}
            disabled={loading}
            title={listening ? 'Stop voice input' : 'Speak prompt'}
            aria-label={listening ? 'Stop voice input' : 'Voice input'}
            className={`p-2 rounded-lg transition-colors cursor-pointer shrink-0 disabled:opacity-50 ${
              listening
                ? 'bg-red-500/15 text-red-500 animate-pulse'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-amber-500 hover:bg-zinc-100 dark:hover:bg-[#1B2230]'
            }`}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
        )}

        <input
          ref={inputRef}
          id="user-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onPaste={handlePaste}
          placeholder="Ask about your circuit..."
          disabled={loading}
          maxLength={2500}
          className="flex-1 min-w-0 px-2.5 py-2 rounded-lg text-xs border border-zinc-300 dark:border-[#2A3344] bg-[#FAF9F6] dark:bg-[#0B0E13] text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 dark:placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-amber-500/50"
        />
        <button
          id="send-btn"
          type="submit"
          disabled={loading || (!input.trim() && !attachment)}
          className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed text-zinc-950 transition-colors cursor-pointer shrink-0"
        >
          <Send className="w-3.5 h-3.5 shrink-0" />
          <span>Send</span>
        </button>
      </form>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
