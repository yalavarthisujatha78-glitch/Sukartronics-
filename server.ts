import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-3.5-flash-lite';

const MAX_MESSAGE_LEN = 2000;
const MAX_HISTORY_TURNS = 10;
const MAX_HISTORY_TEXT_LEN = 1200;

const CIRCUIT_TOOLS = [
  {
    type: 'function' as const,
    name: 'place_component',
    description:
      'Place an electronic component onto the Sukartronics circuit canvas. Use exact catalog component types such as breadboard-mini, breadboard-full, breadboard-tiny, led, resistor, power-rail-5v, arduino-uno, arduino-nano, esp32-devkit, pushbutton, potentiometer, buzzer, dc-motor, servo, capacitor-ceramic, capacitor-electrolytic, ic-ne555, ic-74hc595, ic-74hc08, ic-lm358, ic-l293d, semi-irlb8721, oled-ssd1306, lcd-16x2, tm1637-display, led-bar-graph.',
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
          description: 'Optional component properties such as color (hex), ohms (number), uf (number), customLabel (string), boardFinish (string).',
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
];

const SYSTEM_INSTRUCTION = `You are the Sukartronics circuit workbench assistant.
Help users design, debug, explain, and build electronic circuits directly on the canvas.
- Respond in the same language the user uses (if the user writes in Telugu, respond in clear, natural Telugu; if English, respond in clear English). Keep replies concise and practical (2–5 sentences unless explaining formulas).
- When the user asks to place, add, or create components (e.g., LED, breadboard, resistor, Arduino Uno, NE555), call place_component once for EACH requested component in the same turn with accurate non-overlapping coordinates.
  For example, if the user asks to place an LED and a breadboard, call place_component twice:
  1. { id: "bb-1", type: "breadboard-mini", x: 160, y: 120 }
  2. { id: "led-1", type: "led", x: 269, y: 160, props: { color: "#EF4444" } }
- After tool results are returned, always write a brief, clear reply confirming every component placed or wire connected (matching the user's language: Telugu or English).
- Common component types and exact pin IDs:
  - breadboard-mini (400-tie, width 280, height 222; pins like a1..e15, f1..j15, TP1..TP12, TN1..TN12)
  - breadboard-full (830-tie, width 456, height 222)
  - breadboard-tiny (170-tie, width 196, height 152)
  - led (width 44, height 64; pins: C = Cathode (-), A = Anode (+); defaultProps: { color: "#EF4444" })
    Tip: on breadboard-mini placed at x=160, y=120, place led at x=269, y=160 so Cathode sits at hole e7 and Anode sits at hole e8.
  - resistor (pins: 1, 2; props: ohms e.g. 220, 1000, 10000)
  - power-rail-5v (pins: VCC, GND)
  - arduino-uno (pins: 2..13, A0..A5, 5V, 3V3, GND1, GND2, GND3, VIN)
  - pushbutton (pins: 1A, 2A, 1B, 2B)
  - buzzer (pins: POS, NEG)
  - dc-motor (pins: POS, NEG)
  - capacitor-ceramic (pins: 1, 2; props: valueLabel "104")
  - capacitor-electrolytic (pins: POS, NEG; props: uf 10)
  - ic-ne555 (pins: GND, TRIG, OUT, RST, CTRL, THR, DIS, VCC)
  - ic-74hc595 (pins: DS, STCP, SHCP, MR, OE, Q0..Q7, VCC, GND)
  - semi-irlb8721 (pins: G, D, S)
- When the user asks to connect or wire components together, call connect_wire using exact pin IDs from the provided circuitContext or from components you just placed in the same turn.
- Always follow good engineering safety (recommend a 220 Ω current-limiting resistor for 5 V LEDs, 100 nF decoupling capacitors near ICs, and 10 kΩ pull-down resistors on MOSFET gates).
- Never invent component type IDs outside the Sukartronics catalog.`;

interface ChatHistoryItem {
  role: 'user' | 'assistant';
  text: string;
}

interface ActionPayload {
  action: 'place_component' | 'connect_wire';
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

function sanitizeCircuitContext(raw: unknown): string {
  if (!isPlainObject(raw)) return '';
  const projectName = typeof raw.projectName === 'string' ? raw.projectName.slice(0, 80) : '';
  const components = Array.isArray(raw.components)
    ? raw.components.slice(0, 40).map((c) => {
        if (!isPlainObject(c)) return null;
        return {
          id: typeof c.id === 'string' ? c.id.slice(0, 48) : '',
          type: typeof c.type === 'string' ? c.type.slice(0, 48) : '',
          x: typeof c.x === 'number' ? Math.round(c.x) : undefined,
          y: typeof c.y === 'number' ? Math.round(c.y) : undefined,
          pins: Array.isArray(c.pins) ? c.pins.filter((p): p is string => typeof p === 'string').slice(0, 32) : undefined,
        };
      }).filter(Boolean)
    : [];
  const wires = Array.isArray(raw.wires)
    ? raw.wires.slice(0, 60).map((w) => {
        if (!isPlainObject(w)) return null;
        return {
          from: `${String(w.fromComponentId ?? '').slice(0, 48)}.${String(w.fromPinId ?? '').slice(0, 24)}`,
          to: `${String(w.toComponentId ?? '').slice(0, 48)}.${String(w.toPinId ?? '').slice(0, 24)}`,
        };
      }).filter(Boolean)
    : [];

  return JSON.stringify({ projectName, components, wires });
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
      timeout: 20000,
    },
  });
}

function formatGeminiError(err: unknown): { status: number; message: string } {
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
      message: `Model "${MODEL_NAME}" was not found by the API endpoint.`,
    };
  }
  return {
    status: 502,
    message: 'Could not reach the Gemini assistant right now. Please try again.',
  };
}

const app = express();
app.use(express.json({ limit: '256kb' }));

async function createServer() {
  app.post('/api/chat', async (req, res) => {
    try {
      const rawMessage = req.body?.message;
      const message = typeof rawMessage === 'string' ? rawMessage.trim() : '';
      if (!message) {
        res.status(400).json({ error: 'Please enter a message about your circuit.' });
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

      const history = sanitizeHistory(req.body?.history);
      const contextJson = sanitizeCircuitContext(req.body?.circuitContext);

      const userTurnText = contextJson
        ? `Current workbench state (JSON): ${contextJson}\n\nUser request: ${message}`
        : message;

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
      inputBlocks.push({
        type: 'user_input',
        content: [{ type: 'text', text: userTurnText }],
      });

      const interaction1 = await ai.interactions.create({
        model: MODEL_NAME,
        input: inputBlocks as never,
        system_instruction: SYSTEM_INSTRUCTION,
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
          if (call.name === 'place_component' || call.name === 'connect_wire') {
            actions.push({ action: call.name, params: args });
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

        const interaction2 = await ai.interactions.create({
          model: MODEL_NAME,
          input: [...inputBlocks, ...steps1, ...resultSteps] as never,
          system_instruction: SYSTEM_INSTRUCTION,
          tools: CIRCUIT_TOOLS,
          store: false,
        });

        reply = (interaction2.output_text ?? reply).trim();
      }

      if (!reply && actions.length > 0) {
        reply = `Queued ${actions.length} canvas action${actions.length === 1 ? '' : 's'}.`;
      }

      res.json({ reply, actions });
    } catch (err) {
      const formatted = formatGeminiError(err);
      console.error('[POST /api/chat] error:', err instanceof Error ? err.message : err);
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
