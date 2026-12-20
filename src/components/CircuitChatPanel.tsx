import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  MessageSquare,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { COMPONENT_MAP } from '../data/componentsCatalog';
import { PlacedComponent, WireConnection } from '../types/circuit';

interface CircuitChatPanelProps {
  projectName: string;
  components: PlacedComponent[];
  wires: WireConnection[];
}

interface ActionStatusItem {
  requestId: string;
  action: 'place_component' | 'connect_wire';
  label: string;
  status: 'pending' | 'ok' | 'error';
  detail?: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'error';
  text: string;
  actions?: ActionStatusItem[];
}

interface ServerAction {
  action: 'place_component' | 'connect_wire';
  params: Record<string, unknown>;
}

const QUICK_PROMPTS = [
  'Place an LED and breadboard',
  'LED మరియు బ్రెడ్‌బోర్డ్ పెట్టండి',
  'Add a 5V supply, 220Ω resistor, and red LED wired together',
];

function summarizeAction(action: ServerAction): string {
  if (action.action === 'place_component') {
    const type = String(action.params.type || 'component');
    const id = action.params.id ? ` (${String(action.params.id)})` : '';
    return `Place ${type}${id}`;
  }
  const from = `${String(action.params.fromComponentId || '?')}.${String(action.params.fromPinId || '?')}`;
  const to = `${String(action.params.toComponentId || '?')}.${String(action.params.toPinId || '?')}`;
  return `Wire ${from} → ${to}`;
}

export const CircuitChatPanel: React.FC<CircuitChatPanelProps> = ({
  projectName,
  components,
  wires,
}) => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      window.setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open, messages.length, loading]);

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

  const sendMessage = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text || loading) return;

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        text,
      };
      const history = messages
        .filter((m): m is ChatMessage & { role: 'user' | 'assistant' } => m.role !== 'error')
        .slice(-8)
        .map((m) => ({ role: m.role, text: m.text }));

      setMessages((prev) => [...prev, userMsg]);
      setInput('');
      setLoading(true);

      try {
        const circuitContext = {
          projectName,
          components: components.slice(0, 40).map((c) => ({
            id: c.id,
            type: c.type,
            x: Math.round(c.x),
            y: Math.round(c.y),
            pins: (COMPONENT_MAP[c.type]?.pins || []).slice(0, 28).map((p) => p.id),
          })),
          wires: wires.slice(0, 60).map((w) => ({
            fromComponentId: w.fromComponentId,
            fromPinId: w.fromPinId,
            toComponentId: w.toComponentId,
            toPinId: w.toPinId,
          })),
        };

        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: text, history, circuitContext }),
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
          requestId: `chat-${Date.now()}-${idx}`,
          action: act.action,
          label: summarizeAction(act),
          status: 'pending',
        }));

        const assistantMsg: ChatMessage = {
          id: `a-${Date.now()}`,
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
            id: `e-${Date.now()}`,
            role: 'error',
            text: err instanceof Error ? err.message : 'Unable to send message.',
          },
        ]);
      } finally {
        setLoading(false);
      }
    },
    [loading, messages, projectName, components, wires]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open circuit chat assistant"
        className="fixed bottom-4 left-4 z-40 inline-flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-zinc-900 dark:bg-amber-500 text-zinc-50 dark:text-zinc-950 text-xs font-semibold shadow-lg border border-zinc-700/60 dark:border-amber-400/50 hover:opacity-95 transition-opacity cursor-pointer"
      >
        <MessageSquare className="w-4 h-4 shrink-0" />
        <span className="whitespace-nowrap">Circuit Chat</span>
      </button>
    );
  }

  return (
    <div
      id="chat-container"
      className="fixed bottom-4 left-4 z-40 w-[min(360px,calc(100vw-2rem))] max-h-[min(480px,calc(100dvh-5rem))] flex flex-col rounded-xl border border-zinc-300 dark:border-[#2A3344] bg-[#FAF9F6] dark:bg-[#0F131A] shadow-2xl overflow-hidden"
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
              సర్క్యూట్ సహాయకుడు · Telugu &amp; English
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
            onClick={() => setOpen(false)}
            title="Close chat"
            aria-label="Close chat"
            className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-200/60 dark:hover:bg-[#1F2736] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div
        id="chat-messages"
        className="flex-1 min-h-[180px] overflow-y-auto p-3 space-y-2.5 text-xs"
      >
        {messages.length === 0 ? (
          <div className="space-y-2.5 py-2">
            <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Ask about resistors, pinouts, or ask me to place and wire components right onto your canvas.
            </p>
            <div className="flex flex-col gap-1.5">
              {QUICK_PROMPTS.map((prompt) => (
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
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[90%] rounded-lg px-3 py-2 leading-relaxed whitespace-pre-wrap break-words ${
                  msg.role === 'user'
                    ? 'bg-amber-500 text-zinc-950 font-medium'
                    : msg.role === 'error'
                      ? 'bg-red-500/10 border border-red-500/40 text-red-700 dark:text-red-300'
                      : 'bg-white dark:bg-[#171E2A] border border-zinc-200 dark:border-[#263042] text-zinc-800 dark:text-zinc-100'
                }`}
              >
                {msg.text}
              </div>

              {msg.actions && msg.actions.length > 0 && (
                <div className="mt-1.5 max-w-[92%] space-y-1">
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
            </div>
          ))
        )}

        {loading && (
          <div className="flex items-center gap-2 text-zinc-500 dark:text-zinc-400 py-1">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-500" />
            <span>Thinking...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input row */}
      <form
        onSubmit={handleSubmit}
        className="p-2.5 border-t border-zinc-200 dark:border-[#222936] bg-white dark:bg-[#131822] flex items-center gap-2 shrink-0"
      >
        <input
          ref={inputRef}
          id="user-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="సర్క్యూట్‌ గురించి అడగండి..."
          disabled={loading}
          maxLength={2000}
          className="flex-1 min-w-0 px-3 py-2 rounded-lg text-xs border border-zinc-300 dark:border-[#2A3344] bg-[#FAF9F6] dark:bg-[#0B0E13] text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 dark:placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-amber-500/50"
        />
        <button
          id="send-btn"
          type="submit"
          disabled={loading || !input.trim()}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed text-zinc-950 transition-colors cursor-pointer shrink-0"
        >
          <Send className="w-3.5 h-3.5 shrink-0" />
          <span>Send</span>
        </button>
      </form>
    </div>
  );
};
