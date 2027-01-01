import { COMPONENT_MAP } from '../data/componentsCatalog';
import { CIRCUIT_PRESETS } from '../data/presets';
import { PlacedComponent, WireConnection } from '../types/circuit';

const SAFE_ID_PATTERN = /^[a-zA-Z0-9_-]{1,48}$/;
const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const MAX_COORD = 4000;
const MIN_COORD = -2000;
const MAX_STRING_PROP_LEN = 64;
const MAX_PROPS_COUNT = 24;
const MAX_CODE_LEN = 20000;

export interface PlaceComponentParams {
  id?: string;
  type: string;
  x?: number;
  y?: number;
  rotation?: number;
  props?: Record<string, string | number | boolean>;
}

export interface ConnectWireParams {
  id?: string;
  fromComponentId: string;
  fromPinId: string;
  toComponentId: string;
  toPinId: string;
  color?: string;
}

export interface RemoveComponentParams {
  id: string;
}

export interface UpdateComponentPropsParams {
  id: string;
  props: Record<string, string | number | boolean>;
}

export interface SetArduinoCodeParams {
  code: string;
}

export interface LoadStarterCircuitParams {
  presetId: string;
}

export interface PostMessageResult {
  ok: boolean;
  action: string;
  requestId?: string;
  data?: unknown;
  error?: string;
}

export interface PostMessageBridgeHandlers {
  placeComponent: (params: PlaceComponentParams) => { ok: boolean; component?: PlacedComponent; error?: string };
  connectWire: (params: ConnectWireParams) => { ok: boolean; wire?: WireConnection; error?: string };
  removeComponent?: (params: RemoveComponentParams) => { ok: boolean; removedId?: string; error?: string };
  updateComponentProps?: (params: UpdateComponentPropsParams) => { ok: boolean; component?: PlacedComponent; error?: string };
  setArduinoCode?: (params: SetArduinoCodeParams) => { ok: boolean; error?: string };
  loadStarterCircuit?: (params: LoadStarterCircuitParams) => { ok: boolean; presetName?: string; error?: string };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function clampCoord(value: unknown): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
  return Math.round(Math.max(MIN_COORD, Math.min(MAX_COORD, value)));
}

function normalizeRotation(value: unknown): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
  const snapped = Math.round(value / 90) * 90;
  return ((snapped % 360) + 360) % 360;
}

function sanitizeProps(raw: unknown): Record<string, string | number | boolean> | undefined {
  if (!isPlainObject(raw)) return undefined;
  const out: Record<string, string | number | boolean> = {};
  let count = 0;
  for (const [key, val] of Object.entries(raw)) {
    if (count >= MAX_PROPS_COUNT) break;
    if (FORBIDDEN_KEYS.has(key) || !SAFE_ID_PATTERN.test(key)) continue;
    if (typeof val === 'string') {
      out[key] = val.slice(0, MAX_STRING_PROP_LEN);
      count += 1;
    } else if (typeof val === 'number' && Number.isFinite(val)) {
      out[key] = val;
      count += 1;
    } else if (typeof val === 'boolean') {
      out[key] = val;
      count += 1;
    }
  }
  return count > 0 ? out : undefined;
}

function parsePlaceComponentParams(raw: unknown): { ok: true; value: PlaceComponentParams } | { ok: false; error: string } {
  if (!isPlainObject(raw)) {
    return { ok: false, error: 'Invalid params: expected an object for place_component.' };
  }
  const typeCandidate =
    typeof raw.type === 'string'
      ? raw.type
      : typeof raw.componentType === 'string'
        ? raw.componentType
        : '';
  const type = typeCandidate.trim();
  if (!type || !COMPONENT_MAP[type]) {
    return { ok: false, error: `Unknown component type: "${type.slice(0, 40)}".` };
  }

  let id: string | undefined;
  if (raw.id !== undefined) {
    if (typeof raw.id !== 'string' || !SAFE_ID_PATTERN.test(raw.id)) {
      return { ok: false, error: 'Invalid component id format.' };
    }
    id = raw.id;
  }

  return {
    ok: true,
    value: {
      id,
      type,
      x: clampCoord(raw.x),
      y: clampCoord(raw.y),
      rotation: normalizeRotation(raw.rotation),
      props: sanitizeProps(raw.props),
    },
  };
}

function parseConnectWireParams(raw: unknown): { ok: true; value: ConnectWireParams } | { ok: false; error: string } {
  if (!isPlainObject(raw)) {
    return { ok: false, error: 'Invalid params: expected an object for connect_wire.' };
  }

  const fromObj = isPlainObject(raw.from) ? raw.from : null;
  const toObj = isPlainObject(raw.to) ? raw.to : null;

  const fromComponentId =
    typeof raw.fromComponentId === 'string'
      ? raw.fromComponentId
      : typeof fromObj?.componentId === 'string'
        ? fromObj.componentId
        : '';
  const fromPinId =
    typeof raw.fromPinId === 'string'
      ? raw.fromPinId
      : typeof fromObj?.pinId === 'string'
        ? fromObj.pinId
        : '';
  const toComponentId =
    typeof raw.toComponentId === 'string'
      ? raw.toComponentId
      : typeof toObj?.componentId === 'string'
        ? toObj.componentId
        : '';
  const toPinId =
    typeof raw.toPinId === 'string'
      ? raw.toPinId
      : typeof toObj?.pinId === 'string'
        ? toObj.pinId
        : '';

  if (!fromComponentId || !fromPinId || !toComponentId || !toPinId) {
    return {
      ok: false,
      error: 'connect_wire requires fromComponentId, fromPinId, toComponentId, and toPinId.',
    };
  }
  if (
    !SAFE_ID_PATTERN.test(fromComponentId) ||
    !SAFE_ID_PATTERN.test(toComponentId) ||
    fromPinId.length > 32 ||
    toPinId.length > 32
  ) {
    return { ok: false, error: 'Invalid component or pin identifier.' };
  }

  let id: string | undefined;
  if (raw.id !== undefined) {
    if (typeof raw.id !== 'string' || !SAFE_ID_PATTERN.test(raw.id)) {
      return { ok: false, error: 'Invalid wire id format.' };
    }
    id = raw.id;
  }

  let color: string | undefined;
  if (typeof raw.color === 'string' && HEX_COLOR_PATTERN.test(raw.color)) {
    color = raw.color;
  }

  return {
    ok: true,
    value: {
      id,
      fromComponentId,
      fromPinId,
      toComponentId,
      toPinId,
      color,
    },
  };
}

function isTrustedMessageSource(event: MessageEvent): boolean {
  if (typeof window === 'undefined') return false;
  if (!event.source) return false;
  return (
    event.source === window ||
    event.source === window.parent ||
    event.source === window.opener
  );
}

function isSafeReplyOrigin(origin: string): boolean {
  return origin.startsWith('https://') || origin.startsWith('http://');
}

function sendReply(event: MessageEvent, payload: PostMessageResult): void {
  try {
    if (!event.source || typeof (event.source as Window).postMessage !== 'function') return;
    if (!isSafeReplyOrigin(event.origin)) return;
    (event.source as Window).postMessage(
      { source: 'sukartronics-workbench', ...payload },
      event.origin
    );
  } catch {
    // Ignore cross-origin posting failures in restricted frames
  }
}

export function attachPostMessageBridge(handlers: PostMessageBridgeHandlers): () => void {
  const onMessage = (event: MessageEvent) => {
    if (!isTrustedMessageSource(event)) return;
    const data = event.data;
    if (!isPlainObject(data)) return;
    if (data.source === 'sukartronics-workbench') return;
    if (typeof data.action !== 'string') return;

    const action = data.action;
    const requestId =
      typeof data.requestId === 'string' && data.requestId.length <= 64
        ? data.requestId
        : undefined;

    switch (action) {
      case 'place_component': {
        const parsed = parsePlaceComponentParams(data.params);
        if (!parsed.ok) {
          sendReply(event, { ok: false, action, requestId, error: parsed.error });
          return;
        }
        const res = handlers.placeComponent(parsed.value);
        sendReply(
          event,
          res.ok
            ? { ok: true, action, requestId, data: res.component }
            : { ok: false, action, requestId, error: res.error }
        );
        break;
      }
      case 'connect_wire': {
        const parsed = parseConnectWireParams(data.params);
        if (!parsed.ok) {
          sendReply(event, { ok: false, action, requestId, error: parsed.error });
          return;
        }
        const res = handlers.connectWire(parsed.value);
        sendReply(
          event,
          res.ok
            ? { ok: true, action, requestId, data: res.wire }
            : { ok: false, action, requestId, error: res.error }
        );
        break;
      }
      case 'remove_component': {
        if (!handlers.removeComponent) {
          sendReply(event, { ok: false, action, requestId, error: 'remove_component is not enabled.' });
          return;
        }
        const id = isPlainObject(data.params) && typeof data.params.id === 'string' ? data.params.id.trim() : '';
        if (!id || !SAFE_ID_PATTERN.test(id)) {
          sendReply(event, { ok: false, action, requestId, error: 'Valid component id is required.' });
          return;
        }
        const res = handlers.removeComponent({ id });
        sendReply(
          event,
          res.ok
            ? { ok: true, action, requestId, data: { removedId: res.removedId } }
            : { ok: false, action, requestId, error: res.error }
        );
        break;
      }
      case 'update_component_props': {
        if (!handlers.updateComponentProps) {
          sendReply(event, { ok: false, action, requestId, error: 'update_component_props is not enabled.' });
          return;
        }
        if (!isPlainObject(data.params)) {
          sendReply(event, { ok: false, action, requestId, error: 'Invalid params object.' });
          return;
        }
        const id = typeof data.params.id === 'string' ? data.params.id.trim() : '';
        const props = sanitizeProps(data.params.props);
        if (!id || !SAFE_ID_PATTERN.test(id) || !props) {
          sendReply(event, { ok: false, action, requestId, error: 'Valid component id and props are required.' });
          return;
        }
        const res = handlers.updateComponentProps({ id, props });
        sendReply(
          event,
          res.ok
            ? { ok: true, action, requestId, data: res.component }
            : { ok: false, action, requestId, error: res.error }
        );
        break;
      }
      case 'set_arduino_code': {
        if (!handlers.setArduinoCode) {
          sendReply(event, { ok: false, action, requestId, error: 'set_arduino_code is not enabled.' });
          return;
        }
        const code = isPlainObject(data.params) && typeof data.params.code === 'string' ? data.params.code : '';
        if (!code.trim() || code.length > MAX_CODE_LEN) {
          sendReply(event, { ok: false, action, requestId, error: 'Valid Arduino C++ code is required.' });
          return;
        }
        const res = handlers.setArduinoCode({ code });
        sendReply(
          event,
          res.ok
            ? { ok: true, action, requestId, data: { updated: true } }
            : { ok: false, action, requestId, error: res.error }
        );
        break;
      }
      case 'load_starter_circuit': {
        if (!handlers.loadStarterCircuit) {
          sendReply(event, { ok: false, action, requestId, error: 'load_starter_circuit is not enabled.' });
          return;
        }
        const presetId = isPlainObject(data.params) && typeof data.params.presetId === 'string' ? data.params.presetId.trim() : '';
        if (!presetId || !CIRCUIT_PRESETS.some((p) => p.id === presetId)) {
          sendReply(event, { ok: false, action, requestId, error: `Unknown presetId: "${presetId.slice(0, 40)}".` });
          return;
        }
        const res = handlers.loadStarterCircuit({ presetId });
        sendReply(
          event,
          res.ok
            ? { ok: true, action, requestId, data: { presetName: res.presetName } }
            : { ok: false, action, requestId, error: res.error }
        );
        break;
      }
      default: {
        if ('params' in data) {
          sendReply(event, {
            ok: false,
            action,
            requestId,
            error: `Unknown action: "${action.slice(0, 40)}".`,
          });
        }
        break;
      }
    }
  };

  window.addEventListener('message', onMessage);
  return () => window.removeEventListener('message', onMessage);
}
