import { COMPONENT_MAP } from '../data/componentsCatalog';
import { NewProjectBaseId, PlacedComponent, SavedProject, WorkspaceConfig } from '../types/circuit';

const PROJECTS_STORAGE_KEY = 'sukartronics_projects_v1';
const ACTIVE_PROJECT_KEY = 'sukartronics_active_project_v1';
const AUTOSAVE_WORKSPACE_KEY = 'sukartronics_autosave_v1';

export interface ProjectStarterBase {
  id: NewProjectBaseId;
  name: string;
  boardLabel: string;
  summary: string;
  createConfig: (projectName: string) => WorkspaceConfig;
}

export function detectTargetBoardName(components: PlacedComponent[]): string {
  const mcu = components.find((c) => COMPONENT_MAP[c.type]?.isMicrocontroller);
  if (mcu) {
    return COMPONENT_MAP[mcu.type]?.name || 'Microcontroller';
  }
  const ic = components.find((c) => COMPONENT_MAP[c.type]?.category === 'ics');
  if (ic) {
    return COMPONENT_MAP[ic.type]?.shortName
      ? `${COMPONENT_MAP[ic.type].shortName} IC Circuit`
      : 'IC Lab Circuit';
  }
  if (components.length === 0) return 'Blank Canvas';
  return 'Discrete Circuit';
}

export const NEW_PROJECT_BASES: ProjectStarterBase[] = [
  {
    id: 'arduino-uno',
    name: 'Arduino Uno Starter',
    boardLabel: 'ATmega328P · 5V',
    summary: 'Pre-placed Arduino Uno R3 with a wired LED and 220Ω resistor ready for C++ coding.',
    createConfig: (projectName) => ({
      schemaVersion: '1.0.0',
      projectName,
      savedAt: new Date().toISOString(),
      components: [
        { id: 'uno-1', type: 'arduino-uno', x: 70, y: 120, rotation: 0, props: {} as Record<string, string | number | boolean> },
        { id: 'res-1', type: 'resistor', x: 350, y: 140, rotation: 0, props: { ohms: 220 } as Record<string, string | number | boolean> },
        { id: 'led-1', type: 'led', x: 460, y: 120, rotation: 0, props: { color: '#EF4444' } as Record<string, string | number | boolean> },
      ],
      wires: [
        {
          id: 'w-init-1',
          fromComponentId: 'uno-1',
          fromPinId: '13',
          toComponentId: 'res-1',
          toPinId: '1',
          color: '#F59E0B',
        },
        {
          id: 'w-init-2',
          fromComponentId: 'res-1',
          fromPinId: '2',
          toComponentId: 'led-1',
          toPinId: 'A',
          color: '#EF4444',
        },
        {
          id: 'w-init-3',
          fromComponentId: 'led-1',
          fromPinId: 'C',
          toComponentId: 'uno-1',
          toPinId: 'GND1',
          color: '#3F3F46',
        },
      ],
      code: `// ${projectName} — Arduino Uno (ATmega328P)
const int LED_PIN = 13;

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);
  Serial.println("Sukartronics Arduino Uno Ready");
}

void loop() {
  digitalWrite(LED_PIN, HIGH);
  delay(500);
  digitalWrite(LED_PIN, LOW);
  delay(500);
}
`,
    }),
  },
  {
    id: 'esp32',
    name: 'ESP32 DevKit Starter',
    boardLabel: 'Xtensa LX6 · 3.3V',
    summary: 'Dual-core ESP32 DevKit v1 with a current-limited status LED and UART telemetry setup.',
    createConfig: (projectName) => ({
      schemaVersion: '1.0.0',
      projectName,
      savedAt: new Date().toISOString(),
      components: [
        { id: 'esp-1', type: 'esp32-devkit', x: 90, y: 100, rotation: 0, props: {} as Record<string, string | number | boolean> },
        { id: 'res-1', type: 'resistor', x: 300, y: 150, rotation: 0, props: { ohms: 220 } as Record<string, string | number | boolean> },
        { id: 'led-1', type: 'led', x: 420, y: 130, rotation: 0, props: { color: '#14B8A6' } as Record<string, string | number | boolean> },
      ],
      wires: [
        {
          id: 'w-esp-1',
          fromComponentId: 'esp-1',
          fromPinId: '2',
          toComponentId: 'res-1',
          toPinId: '1',
          color: '#14B8A6',
        },
        {
          id: 'w-esp-2',
          fromComponentId: 'res-1',
          fromPinId: '2',
          toComponentId: 'led-1',
          toPinId: 'A',
          color: '#14B8A6',
        },
        {
          id: 'w-esp-3',
          fromComponentId: 'led-1',
          fromPinId: 'C',
          toComponentId: 'esp-1',
          toPinId: 'GND1',
          color: '#3F3F46',
        },
      ],
      code: `// ${projectName} — ESP32 DevKit v1
const int STATUS_LED = 2;

void setup() {
  Serial.begin(115200);
  pinMode(STATUS_LED, OUTPUT);
  Serial.println("Sukartronics ESP32 Booted");
}

void loop() {
  digitalWrite(STATUS_LED, HIGH);
  Serial.println("Pulse HIGH");
  delay(600);
  digitalWrite(STATUS_LED, LOW);
  delay(600);
}
`,
    }),
  },
  {
    id: 'ne555',
    name: 'NE555 Timer IC Lab',
    boardLabel: 'DIP-8 Analog · 5V',
    summary: 'Standalone +5V bench supply driving a classic NE555 astable oscillator and current-limited LED output.',
    createConfig: (projectName) => ({
      schemaVersion: '1.0.0',
      projectName,
      savedAt: new Date().toISOString(),
      components: [
        { id: 'psu-1', type: 'power-rail-5v', x: 60, y: 130, rotation: 0, props: {} as Record<string, string | number | boolean> },
        { id: 'ic-555', type: 'ic-ne555', x: 240, y: 120, rotation: 0, props: {} as Record<string, string | number | boolean> },
        { id: 'res-1', type: 'resistor', x: 350, y: 145, rotation: 0, props: { ohms: 220 } as Record<string, string | number | boolean> },
        { id: 'led-1', type: 'led', x: 460, y: 125, rotation: 0, props: { color: '#F59E0B' } as Record<string, string | number | boolean> },
      ],
      wires: [
        {
          id: 'w-555-1',
          fromComponentId: 'psu-1',
          fromPinId: 'VCC',
          toComponentId: 'ic-555',
          toPinId: 'VCC',
          color: '#EF4444',
        },
        {
          id: 'w-555-2',
          fromComponentId: 'psu-1',
          fromPinId: 'GND',
          toComponentId: 'ic-555',
          toPinId: 'GND',
          color: '#3F3F46',
        },
        {
          id: 'w-555-3',
          fromComponentId: 'ic-555',
          fromPinId: 'OUT',
          toComponentId: 'res-1',
          toPinId: '1',
          color: '#F59E0B',
        },
        {
          id: 'w-555-3b',
          fromComponentId: 'res-1',
          fromPinId: '2',
          toComponentId: 'led-1',
          toPinId: 'A',
          color: '#F59E0B',
        },
        {
          id: 'w-555-4',
          fromComponentId: 'led-1',
          fromPinId: 'C',
          toComponentId: 'psu-1',
          toPinId: 'GND',
          color: '#3F3F46',
        },
      ],
      code: `// ${projectName} — Discrete NE555 Timer IC Lab
// No microcontroller firmware required: press Run Simulation to observe live NE555 oscillation.

void setup() {
  Serial.begin(115200);
  Serial.println("NE555 Astable Oscillator Active");
}

void loop() {
  delay(1000);
}
`,
    }),
  },
  {
    id: 'blank',
    name: 'Blank Workbench',
    boardLabel: 'Empty Canvas',
    summary: 'Start from a completely clean PCB canvas and drag in any microcontrollers, ICs, or sensors.',
    createConfig: (projectName) => ({
      schemaVersion: '1.0.0',
      projectName,
      savedAt: new Date().toISOString(),
      components: [],
      wires: [],
      code: `// ${projectName} — Sukartronics Workbench
void setup() {
  Serial.begin(115200);
}

void loop() {
  delay(100);
}
`,
    }),
  },
];

export function loadSavedProjects(): SavedProject[] {
  try {
    const raw = window.localStorage.getItem(PROJECTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (p): p is SavedProject =>
          Boolean(p && typeof p.id === 'string' && typeof p.name === 'string' && p.config)
      )
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  } catch {
    return [];
  }
}

export function persistSavedProjects(projects: SavedProject[]): boolean {
  try {
    window.localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(projects));
    return true;
  } catch {
    return false;
  }
}

export function loadAutoSavedWorkspace(): WorkspaceConfig | null {
  try {
    const raw = window.localStorage.getItem(AUTOSAVE_WORKSPACE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<WorkspaceConfig>;
    if (
      !parsed ||
      !Array.isArray(parsed.components) ||
      !Array.isArray(parsed.wires) ||
      typeof parsed.code !== 'string'
    ) {
      return null;
    }
    const validComponents = parsed.components.filter(
      (c) => c && typeof c.type === 'string' && Boolean(COMPONENT_MAP[c.type])
    );
    return {
      schemaVersion: parsed.schemaVersion || '1.0.0',
      projectName: parsed.projectName || 'Sukartronics Workspace',
      savedAt: parsed.savedAt || new Date().toISOString(),
      components: validComponents,
      wires: parsed.wires,
      code: parsed.code,
    };
  } catch {
    return null;
  }
}

export function persistAutoSavedWorkspace(config: WorkspaceConfig): boolean {
  try {
    window.localStorage.setItem(AUTOSAVE_WORKSPACE_KEY, JSON.stringify(config));
    return true;
  } catch {
    return false;
  }
}

export function getStoredActiveProjectId(): string | null {
  try {
    return window.localStorage.getItem(ACTIVE_PROJECT_KEY);
  } catch {
    return null;
  }
}

export function setStoredActiveProjectId(id: string | null): void {
  try {
    if (id) {
      window.localStorage.setItem(ACTIVE_PROJECT_KEY, id);
    } else {
      window.localStorage.removeItem(ACTIVE_PROJECT_KEY);
    }
  } catch {
    // Ignore storage restriction
  }
}

export function createSavedProjectRecord(
  name: string,
  config: WorkspaceConfig,
  existingId?: string,
  existingCreatedAt?: string
): SavedProject {
  const now = new Date().toISOString();
  const trimmed = name.trim() || 'Untitled Project';
  const normalizedConfig: WorkspaceConfig = {
    ...config,
    projectName: trimmed,
    savedAt: now,
  };

  return {
    id: existingId || `proj-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: trimmed,
    targetBoard: detectTargetBoardName(normalizedConfig.components),
    createdAt: existingCreatedAt || now,
    updatedAt: now,
    config: normalizedConfig,
  };
}
