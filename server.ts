import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const FAST_MODEL = 'gemini-3.5-flash-lite';
const SMART_MODEL = 'gemini-helium';

const MAX_MESSAGE_LEN = 2500;
const MAX_HISTORY_TURNS = 10;
const MAX_HISTORY_TEXT_LEN = 1200;
const MAX_CODE_CONTEXT_LEN = 4000;
const MAX_IMAGE_BASE64_LEN = 5_500_000; // ~4 MB binary image
const ALLOWED_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);

const CIRCUIT_TOOLS = [
  {
    type: 'function' as const,
    name: 'place_component',
    description:
      'Place an electronic component onto the Sukartronics circuit canvas. Use exact catalog component types such as breadboard-mini, breadboard-full, breadboard-tiny, led, resistor, power-rail-5v, arduino-uno, arduino-nano, esp32-devkit, stm32-bluepill, pushbutton, potentiometer, buzzer, dc-motor, servo, capacitor-ceramic, capacitor-electrolytic, ic-ne555, ic-74hc595, ic-74hc08, ic-lm358, ic-l293d, semi-irlb8721, mosfet-irfz44n, oled-ssd1306, lcd-16x2, tm1637-display, led-bar-graph.',
    parameters: {
      type: 'object',
      properties: {
        id: {
          type: 'string',
          description: 'Short alphanumeric identifier (letters, digits, underscore, hyphen), e.g., bb-1, led-1, r-1, uno-1.',
        },
        type: {
          type: 'string',
          description: 'Exact Sukartronics component type ID.',
        },
        x: {
          type: 'number',
          description: 'Horizontal canvas coordinate (roughly 60 to 640).',
        },
        y: {
          type: 'number',
          description: 'Vertical canvas coordinate (roughly 60 to 420).',
        },
        rotation: {
          type: 'number',
          description: 'Rotation angle in degrees (0, 90, 180, or 270).',
        },
        props: {
          type: 'object',
          description: 'Optional component properties such as color (hex), ohms (number), uf (number), customLabel (string), boardFinish (string), valueLabel (string).',
          properties: {
            color: { type: 'string' },
            ohms: { type: 'number' },
            uf: { type: 'number' },
            customLabel: { type: 'string' },
            boardFinish: { type: 'string' },
            valueLabel: { type: 'string' },
          },
        },
      },
      required: ['type'],
    },
  },
  {
    type: 'function' as const,
    name: 'connect_wire',
    description:
      'Connect a wire between two existing component pins on the Sukartronics circuit canvas. Only use pin IDs that exist on the target components.',
    parameters: {
      type: 'object',
      properties: {
        fromComponentId: { type: 'string', description: 'ID of the source component (e.g., psu-1, uno-1, r-1).' },
        fromPinId: { type: 'string', description: 'Exact pin ID on the source component (e.g., VCC, GND, 1, 2, A, C, 13, 5V, GND1).' },
        toComponentId: { type: 'string', description: 'ID of the target component.' },
        toPinId: { type: 'string', description: 'Exact pin ID on the target component.' },
        color: { type: 'string', description: 'Hex wire color (e.g., #EF4444 for 5V, #18181B for GND, #F59E0B for signal).' },
      },
      required: ['fromComponentId', 'fromPinId', 'toComponentId', 'toPinId'],
    },
  },
  {
    type: 'function' as const,
    name: 'remove_component',
    description: 'Remove an existing component and all wires attached to it from the canvas.',
    parameters: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Exact component ID to remove from circuitContext.components.' },
      },
      required: ['id'],
    },
  },
  {
    type: 'function' as const,
    name: 'update_component_props',
    description:
      'Update live properties (ohms, uf, color, customLabel, valueLabel) on an existing component already on the canvas.',
    parameters: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Exact ID of the existing component to modify.' },
        props: {
          type: 'object',
          description: 'Properties to merge onto the component.',
          properties: {
            ohms: { type: 'number' },
            uf: { type: 'number' },
            color: { type: 'string' },
            customLabel: { type: 'string' },
            valueLabel: { type: 'string' },
          },
        },
      },
      required: ['id', 'props'],
    },
  },
  {
    type: 'function' as const,
    name: 'set_arduino_code',
    description: 'Replace the Arduino C++ sketch inside the Sukartronics Code Workbench editor.',
    parameters: {
      type: 'object',
      properties: {
        code: {
          type: 'string',
          description: 'Complete valid Arduino C++ sketch including setup() and loop().',
        },
      },
      required: ['code'],
    },
  },
  {
    type: 'function' as const,
    name: 'load_starter_circuit',
    description:
      'Load one of Sukartronics pre-wired verified starter circuits onto the workbench.',
    parameters: {
      type: 'object',
      properties: {
        presetId: {
          type: 'string',
          enum: [
            'led-ohms-law',
            'ne555-astable-blinker',
            'uno-74hc595-chaser',
            'mosfet-low-side-switch',
            'arduino-blink',
            'ic-ne555-logic-lab',
            'button-buzzer-alarm',
            'potentiometer-servo',
            'esp32-bargraph',
            'breadboard-led-starter',
            'blank-arduino',
          ],
          description: 'Exact starter preset ID to load.',
        },
      },
      required: ['presetId'],
    },
  },
];

const SUPPORTED_ACTION_NAMES = new Set([
  'place_component',
  'connect_wire',
  'remove_component',
  'update_component_props',
  'set_arduino_code',
  'load_starter_circuit',
]);

function buildSystemInstruction(): string {
  return `You are the Sukartronics AI Hardware Copilot inside a browser-native circuit simulator and Arduino C++ workbench.
Help users build, wire, debug ERC issues, write/fix Arduino C++ code, analyze uploaded circuit/breadboard photos, and learn electronics formulas.
- Reply in clear, concise English.
- Keep replies concise, practical, and accurate (2–6 sentences unless writing code, debugging multiple ERC faults, or analyzing a photo).
- You receive the full live workbench state: components (with props), wires, active ERC issues, latest compile diagnostics, Serial Monitor logs, selected component, and the current Arduino C++ sketch.
- Use the provided tools directly whenever the user asks to place/add parts, wire pins, change values (ohms/uf/color/labels), remove parts, write/fix the Arduino sketch, or load a starter circuit.
  - For example, "place an LED and breadboard" -> call place_component twice:
    1. { id: "bb-1", type: "breadboard-mini", x: 160, y: 120 }
    2. { id: "led-1", type: "led", x: 269, y: 160, props: { color: "#EF4444" } }
  - When fixing ERC issues, prioritize adding 220 Ω series resistors for 5 V LEDs, 100 nF decoupling capacitors ("capacitor-ceramic" with valueLabel "104") across IC VCC/GND, and 10 kΩ pull-down resistors on MOSFET gates.
  - When asked to inspect an uploaded photo of a circuit, breadboard, or schematic, carefully describe visible parts, check polarity/resistor values/missing connections, flag safety risks, and offer to recreate it on the canvas if requested.
- After tool results are returned, confirm concisely every change applied.
- Common component types and exact pin IDs:
  - breadboard-mini (400-tie; pins a1..e15, f1..j15, TP1..TP12, TN1..TN12)
  - breadboard-full (830-tie), breadboard-tiny (170-tie)
  - led (pins: C = Cathode (-), A = Anode (+); props: color)
  - resistor (pins: 1, 2; props: ohms e.g. 220, 1000, 10000)
  - power-rail-5v (pins: VCC, GND)
  - arduino-uno (pins: 2..13, A0..A5, 5V, 3V3, GND1, GND2, GND3, VIN)
  - pushbutton (pins: 1A, 2A, 1B, 2B)
  - buzzer / dc-motor (pins: POS, NEG)
  - capacitor-ceramic (pins: 1, 2; props: valueLabel "104")
  - capacitor-electrolytic (pins: POS, NEG; props: uf 10)
  - ic-ne555 (pins: GND, TRIG, OUT, RST, CTRL, THR, DIS, VCC)
  - ic-74hc595 (pins: DS, STCP, SHCP, MR, OE, Q0..Q7, VCC, GND)
  - semi-irlb8721 / mosfet-irfz44n (pins: G, D, S)
- Never invent component type IDs outside the Sukartronics catalog.`;
}

interface ChatHistoryItem {
  role: 'user' | 'assistant';
  text: string;
}

interface ActionPayload {
  action:
    | 'place_component'
    | 'connect_wire'
    | 'remove_component'
    | 'update_component_props'
    | 'set_arduino_code'
    | 'load_starter_circuit';
  params: Record<string, unknown>;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function sanitizeHistory(raw: unknown): ChatHistoryItem[] {
  if (!Array.isArray(raw)) return [];
  const items: ChatHistoryItem[] = [];
  for (const entry of raw.slice(-MAX_HISTORY_TURNS)) {
    if (!isPlainObject(entry)) continue;
    const role = entry.role === 'assistant' ? 'assistant' : entry.role === 'user' ? 'user' : null;
    const text = typeof entry.text === 'string' ? entry.text.trim().slice(0, MAX_HISTORY_TEXT_LEN) : '';
    if (role && text) {
      items.push({ role, text });
    }
  }
  return items;
}

function sanitizeImageAttachment(raw: unknown): { mime_type: string; data: string } | null {
  if (!isPlainObject(raw)) return null;
  const mimeType = typeof raw.mimeType === 'string' ? raw.mimeType.trim().toLowerCase() : '';
  const rawData = typeof raw.data === 'string' ? raw.data.trim() : '';
  if (!ALLOWED_IMAGE_MIMES.has(mimeType) || !rawData) return null;
  const cleanData = rawData.includes(',') ? rawData.slice(rawData.indexOf(',') + 1) : rawData;
  if (!cleanData || cleanData.length > MAX_IMAGE_BASE64_LEN) return null;
  if (!/^[A-Za-z0-9+/=]+$/.test(cleanData)) return null;
  return { mime_type: mimeType, data: cleanData };
}

function sanitizeCircuitContext(raw: unknown): string {
  if (!isPlainObject(raw)) return '';
  const projectName = typeof raw.projectName === 'string' ? raw.projectName.slice(0, 80) : '';
  const selectedComponentId =
    typeof raw.selectedComponentId === 'string' ? raw.selectedComponentId.slice(0, 48) : undefined;

  const components = Array.isArray(raw.components)
    ? raw.components
        .slice(0, 45)
        .map((c) => {
          if (!isPlainObject(c)) return null;
          return {
            id: typeof c.id === 'string' ? c.id.slice(0, 48) : '',
            type: typeof c.type === 'string' ? c.type.slice(0, 48) : '',
            x: typeof c.x === 'number' ? Math.round(c.x) : undefined,
            y: typeof c.y === 'number' ? Math.round(c.y) : undefined,
            props: isPlainObject(c.props) ? c.props : undefined,
            pins: Array.isArray(c.pins)
              ? c.pins.filter((p): p is string => typeof p === 'string').slice(0, 32)
              : undefined,
          };
        })
        .filter(Boolean)
    : [];

  const wires = Array.isArray(raw.wires)
    ? raw.wires
        .slice(0, 70)
        .map((w) => {
          if (!isPlainObject(w)) return null;
          return {
            from: `${String(w.fromComponentId ?? '').slice(0, 48)}.${String(w.fromPinId ?? '').slice(0, 24)}`,
            to: `${String(w.toComponentId ?? '').slice(0, 48)}.${String(w.toPinId ?? '').slice(0, 24)}`,
          };
        })
        .filter(Boolean)
    : [];

  const ercIssues = Array.isArray(raw.ercIssues)
    ? raw.ercIssues
        .slice(0, 15)
        .map((i) => {
          if (!isPlainObject(i)) return null;
          return {
            severity: typeof i.severity === 'string' ? i.severity.slice(0, 16) : '',
            ruleId: typeof i.ruleId === 'string' ? i.ruleId.slice(0, 40) : '',
            componentId: typeof i.componentId === 'string' ? i.componentId.slice(0, 48) : '',
            title: typeof i.title === 'string' ? i.title.slice(0, 120) : '',
            metric: typeof i.metric === 'string' ? i.metric.slice(0, 60) : undefined,
            explanation: typeof i.explanation === 'string' ? i.explanation.slice(0, 200) : '',
          };
        })
        .filter(Boolean)
    : [];

  const compileSummary = isPlainObject(raw.compileSummary)
    ? {
        success: Boolean(raw.compileSummary.success),
        targetChip: typeof raw.compileSummary.targetChip === 'string' ? raw.compileSummary.targetChip.slice(0, 40) : '',
        flashUsedBytes:
          typeof raw.compileSummary.flashUsedBytes === 'number'
            ? raw.compileSummary.flashUsedBytes
            : undefined,
        diagnostics: Array.isArray(raw.compileSummary.diagnostics)
          ? raw.compileSummary.diagnostics
              .slice(0, 12)
              .map((d) =>
                isPlainObject(d)
                  ? {
                      line: typeof d.line === 'number' ? d.line : 0,
                      severity: typeof d.severity === 'string' ? d.severity.slice(0, 16) : '',
                      message: typeof d.message === 'string' ? d.message.slice(0, 180) : '',
                    }
                  : null
              )
              .filter(Boolean)
          : [],
      }
    : undefined;

  const serialLogs = Array.isArray(raw.serialLogs)
    ? raw.serialLogs
        .slice(-12)
        .filter((s): s is string => typeof s === 'string')
        .map((s) => s.slice(0, 160))
    : undefined;

  const activeTab =
    typeof raw.activeTab === 'string' ? raw.activeTab.slice(0, 24) : undefined;

  const bomSummary = isPlainObject(raw.bomSummary) ? raw.bomSummary : undefined;

  const code =
    typeof raw.code === 'string' && raw.code.trim()
      ? raw.code.slice(0, MAX_CODE_CONTEXT_LEN)
      : undefined;

  return JSON.stringify({
    projectName,
    activeTab,
    selectedComponentId,
    bomSummary,
    components,
    wires,
    ercIssues,
    compileSummary,
    serialLogs,
    code,
  });
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
      timeout: 30000,
    },
  });
}

interface ModelInteractionRequest {
  model: string;
  input: unknown;
  system_instruction: string;
  tools: typeof CIRCUIT_TOOLS;
  store: false;
}

async function createInteractionWithRetry(
  ai: GoogleGenAI,
  params: ModelInteractionRequest
) {
  const payload = {
    model: params.model,
    input: params.input as never,
    system_instruction: params.system_instruction,
    tools: params.tools,
    store: params.store,
    stream: false as const,
  };
  try {
    return await ai.interactions.create(payload);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const transient = /\b503\b|UNAVAILABLE|high demand|fetch failed|ETIMEDOUT|ECONNRESET/i.test(msg);
    if (!transient) throw err;
    await new Promise((resolve) => setTimeout(resolve, 650));
    return await ai.interactions.create(payload);
  }
}

function formatGeminiError(err: unknown, modelName: string): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  if (/API_KEY_INVALID|PERMISSION_DENIED|\b403\b/i.test(rawMessage)) {
    return {
      status: 403,
      message: 'Please check or select a valid Gemini API key in Settings > Secrets.',
    };
  }
  if (/RESOURCE_EXHAUSTED|\b429\b/i.test(rawMessage)) {
    return {
      status: 429,
      message: 'Gemini API quota reached. Wait briefly or review your key in Settings > Secrets.',
    };
  }
  if (/\b503\b|UNAVAILABLE|high demand/i.test(rawMessage)) {
    return {
      status: 503,
      message: 'Gemini is temporarily busy due to high demand. Please try again in a moment.',
    };
  }
  if (/NOT_FOUND|\b404\b/i.test(rawMessage)) {
    return {
      status: 404,
      message: `Model "${modelName}" was not found by the API endpoint.`,
    };
  }
  return {
    status: 502,
    message: 'Could not reach the Gemini assistant right now. Please try again.',
  };
}

const app = express();
app.use(express.json({ limit: '6mb' }));

async function createServer() {
  app.post('/api/chat', async (req, res) => {
    const mode = req.body?.mode === 'smart' ? 'smart' : 'fast';
    const modelName = mode === 'smart' ? SMART_MODEL : FAST_MODEL;

    try {
      const rawMessage = req.body?.message;
      const imageAttachment = sanitizeImageAttachment(req.body?.image);
      const message = typeof rawMessage === 'string' ? rawMessage.trim() : '';

      if (!message && !imageAttachment) {
        res.status(400).json({ error: 'Please enter a message or attach a circuit photo.' });
        return;
      }
      if (message.length > MAX_MESSAGE_LEN) {
        res.status(400).json({ error: `Message is too long (max ${MAX_MESSAGE_LEN} characters).` });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'Gemini API key is not configured yet. Add GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const systemInstruction = buildSystemInstruction();
      const history = sanitizeHistory(req.body?.history);
      const contextJson = sanitizeCircuitContext(req.body?.circuitContext);

      const promptText =
        message ||
        'Identify the components and wiring shown in this image, flag any safety or ERC issues, and explain how to build it on Sukartronics.';

      const userTurnText = contextJson
        ? `Current workbench state (JSON): ${contextJson}\n\nUser request: ${promptText}`
        : promptText;

      const inputBlocks: Array<Record<string, unknown>> = [];
      for (const item of history) {
        if (item.role === 'user') {
          inputBlocks.push({
            type: 'user_input',
            content: [{ type: 'text', text: item.text }],
          });
        } else {
          inputBlocks.push({
            type: 'model_output',
            content: [{ type: 'text', text: item.text }],
          });
        }
      }

      const currentUserContent: Array<Record<string, unknown>> = [];
      if (imageAttachment) {
        currentUserContent.push({
          type: 'image',
          mime_type: imageAttachment.mime_type,
          data: imageAttachment.data,
        });
      }
      currentUserContent.push({ type: 'text', text: userTurnText });

      inputBlocks.push({
        type: 'user_input',
        content: currentUserContent,
      });

      const interaction1 = await createInteractionWithRetry(ai, {
        model: modelName,
        input: inputBlocks as never,
        system_instruction: systemInstruction,
        tools: CIRCUIT_TOOLS,
        store: false,
      });

      const steps1 = interaction1.steps ?? [];
      const functionCalls = steps1.filter(
        (step): step is Extract<typeof step, { type: 'function_call' }> =>
          step.type === 'function_call'
      );

      const actions: ActionPayload[] = [];
      let reply = (interaction1.output_text ?? '').trim();

      if (functionCalls.length > 0) {
        const resultSteps = functionCalls.map((call) => {
          const args = isPlainObject(call.arguments) ? call.arguments : {};
          if (SUPPORTED_ACTION_NAMES.has(call.name)) {
            actions.push({ action: call.name as ActionPayload['action'], params: args });
            return {
              type: 'function_result' as const,
              call_id: call.id,
              name: call.name,
              result: JSON.stringify({ status: 'queued_for_canvas', action: call.name, params: args }),
            };
          }
          return {
            type: 'function_result' as const,
            call_id: call.id,
            name: call.name,
            result: JSON.stringify({ status: 'ignored', error: `Unsupported tool: ${call.name}` }),
          };
        });

        const interaction2 = await createInteractionWithRetry(ai, {
          model: modelName,
          input: [...inputBlocks, ...steps1, ...resultSteps] as never,
          system_instruction: systemInstruction,
          tools: CIRCUIT_TOOLS,
          store: false,
        });

        reply = (interaction2.output_text ?? reply).trim();
      }

      if (!reply && actions.length > 0) {
        reply = `Queued ${actions.length} workbench action${actions.length === 1 ? '' : 's'}.`;
      }

      res.json({ reply, actions, model: modelName });
    } catch (err) {
      const formatted = formatGeminiError(err, modelName);
      console.error('[POST /api/chat] error:', err instanceof Error ? err.message : err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/ai/suggest-tasks', async (req, res) => {
    const modelName = FAST_MODEL;
    try {
      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'Gemini API key is not configured yet. Add GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const contextJson = sanitizeCircuitContext(req.body?.circuitContext);
      const taskSchema = {
        type: 'object',
        properties: {
          tasks: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                notes: { type: 'string' },
                priority: { type: 'string', enum: ['high', 'medium', 'low'] },
              },
              required: ['title', 'notes', 'priority'],
            },
          },
        },
        required: ['tasks'],
      };

      const systemInstruction =
        'You are an electronics bench engineering assistant inside Sukartronics. Given the user circuit JSON (components, wires, ERC issues, compile diagnostics, and Arduino C++ code), produce 3 to 6 concrete, ordered, actionable tasks the user can save to Google Tasks. Keep titles short (max 80 chars, imperative English verb) and notes concise with exact component IDs, pin names, or resistor values. Prioritize electrical safety/ERC fixes and compile errors as high priority.';

      const userPrompt = contextJson
        ? `Generate a practical bench build & debug checklist for this circuit:\n${contextJson}`
        : 'Generate a concise general Arduino bench bring-up checklist (power check, polarity, compile, upload, serial verification).';

      const payload = {
        model: modelName,
        input: userPrompt,
        system_instruction: systemInstruction,
        response_format: {
          type: 'text' as const,
          mime_type: 'application/json',
          schema: taskSchema,
        },
        store: false as const,
        stream: false as const,
      };

      let interaction;
      try {
        interaction = await ai.interactions.create(payload as never);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        const transient = /\b503\b|UNAVAILABLE|high demand|fetch failed|ETIMEDOUT|ECONNRESET/i.test(msg);
        if (!transient) throw err;
        await new Promise((resolve) => setTimeout(resolve, 650));
        interaction = await ai.interactions.create(payload as never);
      }

      const rawText = (interaction.output_text ?? '').trim();
      let parsedTasks: Array<{ title: string; notes: string; priority: 'high' | 'medium' | 'low' }> = [];

      if (rawText) {
        const cleaned = rawText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
        const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
        const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : cleaned) as {
          tasks?: unknown[];
        };
        if (Array.isArray(parsed.tasks)) {
          parsedTasks = parsed.tasks
            .map((entry) => {
              if (!isPlainObject(entry)) return null;
              const title = typeof entry.title === 'string' ? entry.title.trim().slice(0, 120) : '';
              const notes = typeof entry.notes === 'string' ? entry.notes.trim().slice(0, 360) : '';
              const priority: 'high' | 'medium' | 'low' =
                entry.priority === 'high' || entry.priority === 'low' ? entry.priority : 'medium';
              return title ? { title, notes, priority } : null;
            })
            .filter(
              (item): item is { title: string; notes: string; priority: 'high' | 'medium' | 'low' } =>
                item !== null
            )
            .slice(0, 6);
        }
      }

      res.json({ tasks: parsedTasks, model: modelName });
    } catch (err) {
      const formatted = formatGeminiError(err, modelName);
      console.error('[POST /api/ai/suggest-tasks] error:', err instanceof Error ? err.message : err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { extensions: ['html'] }));
    app.get('*', (req, res) => {
      const safeRel = path.normalize(req.path).replace(/^(\.\.(\/|\\|$))+/, '');
      const candidate = path.resolve(distDir, `.${safeRel}`, 'index.html');
      if (candidate.startsWith(distDir + path.sep) && fs.existsSync(candidate)) {
        res.sendFile(candidate);
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sukartronics server running on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start Sukartronics server:', err);
  process.exit(1);
});

export default app;
