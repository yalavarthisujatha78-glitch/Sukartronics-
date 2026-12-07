import { COMPONENT_MAP } from '../data/componentsCatalog';
import { PlacedComponent } from '../types/circuit';
import { formatOhms, getDisplayedComponentValue } from './componentValues';

export interface AvrMcuOption {
  id: string;
  label: string;
  avrdudePart: string;
  defaultProgrammerId: string;
  defaultFuses: string;
  fuseNote: string;
}

export interface AvrProgrammerOption {
  id: string;
  label: string;
  avrdudeFlag: string;
  baud?: number;
  needsPort: boolean;
  extraFlags?: string;
}

export interface BomRow {
  key: string;
  partName: string;
  partNumber: string;
  spec: string;
  quantity: number;
  refs: string[];
}

export const AVR_MCU_OPTIONS: AvrMcuOption[] = [
  {
    id: 'atmega328p',
    label: 'ATmega328P (Arduino Uno / Nano)',
    avrdudePart: 'm328p',
    defaultProgrammerId: 'arduino-optiboot',
    defaultFuses: 'lfuse:0xFF  hfuse:0xDE  efuse:0xFD',
    fuseNote:
      'Uno/Nano Optiboot expects an external 16 MHz crystal. Never program RSTDISBL (disables RESET) or clear SPIEN, and do not switch CKSEL to external crystal on a bare breadboard chip without a 16 MHz crystal + two 22 pF load caps.',
  },
  {
    id: 'atmega2560',
    label: 'ATmega2560 (Arduino Mega 2560)',
    avrdudePart: 'm2560',
    defaultProgrammerId: 'wiring',
    defaultFuses: 'lfuse:0xFF  hfuse:0xD8  efuse:0xFD',
    fuseNote:
      'Mega 2560 uses the STK500v2 (wiring) bootloader at 115200 baud. Avoid altering BOOTSZ/BOOTRST or clearing SPIEN unless using a dedicated ICSP programmer.',
  },
  {
    id: 'atmega32u4',
    label: 'ATmega32U4 (Leonardo / Pro Micro)',
    avrdudePart: 'm32u4',
    defaultProgrammerId: 'avr109',
    defaultFuses: 'lfuse:0xFF  hfuse:0xD8  efuse:0xCB',
    fuseNote:
      'ATmega32U4 uses native USB CDC bootloader (avr109). Double-tap RESET to open the bootloader COM port; never disable HWBE or SPIEN via ICSP.',
  },
  {
    id: 'attiny85',
    label: 'ATtiny85 (8-Pin AVR DIP)',
    avrdudePart: 't85',
    defaultProgrammerId: 'usbasp',
    defaultFuses: 'lfuse:0xE2  hfuse:0xDF  efuse:0xFF (8 MHz Internal)',
    fuseNote:
      'ATtiny85 has only 5 usable I/O pins—never set RSTDISBL on PB5 unless you own a 12V High-Voltage Serial Programmer (HVSP), or the chip cannot be reprogrammed over ISP.',
  },
];

export const AVR_PROGRAMMER_OPTIONS: AvrProgrammerOption[] = [
  {
    id: 'arduino-optiboot',
    label: 'Arduino Bootloader (Optiboot · 115200)',
    avrdudeFlag: 'arduino',
    baud: 115200,
    needsPort: true,
  },
  {
    id: 'arduino-old',
    label: 'Arduino Nano Old Bootloader (57600)',
    avrdudeFlag: 'arduino',
    baud: 57600,
    needsPort: true,
  },
  {
    id: 'wiring',
    label: 'Arduino Mega 2560 Bootloader (wiring · 115200)',
    avrdudeFlag: 'wiring',
    baud: 115200,
    needsPort: true,
    extraFlags: '-D',
  },
  {
    id: 'avr109',
    label: 'USB CDC Bootloader (avr109 · 57600)',
    avrdudeFlag: 'avr109',
    baud: 57600,
    needsPort: true,
  },
  {
    id: 'usbasp',
    label: 'USBasp ICSP Programmer (USB)',
    avrdudeFlag: 'usbasp',
    needsPort: false,
  },
  {
    id: 'arduino-isp',
    label: 'Arduino as ISP (stk500v1 · 19200)',
    avrdudeFlag: 'stk500v1',
    baud: 19200,
    needsPort: true,
  },
  {
    id: 'avrispmk2',
    label: 'AVRISP mkII (USB)',
    avrdudeFlag: 'avrispmkII',
    needsPort: false,
    extraFlags: '-P usb',
  },
];

export function detectAvrMcuOptionId(targetChip?: string): string {
  const norm = (targetChip || '').toLowerCase();
  if (norm.includes('2560')) return 'atmega2560';
  if (norm.includes('32u4')) return 'atmega32u4';
  if (norm.includes('tiny85') || norm.includes('t85')) return 'attiny85';
  return 'atmega328p';
}

export function buildAvrdudeCommand(params: {
  mcuId: string;
  programmerId: string;
  port: string;
  hexFileName: string;
}): string {
  const mcu = AVR_MCU_OPTIONS.find((m) => m.id === params.mcuId) ?? AVR_MCU_OPTIONS[0];
  const prog =
    AVR_PROGRAMMER_OPTIONS.find((p) => p.id === params.programmerId) ?? AVR_PROGRAMMER_OPTIONS[0];
  const safeFile = params.hexFileName.trim() || 'sukartronics_firmware.hex';
  const safePort = params.port.trim() || '/dev/ttyACM0';

  const parts: string[] = ['avrdude', '-v', '-p', mcu.avrdudePart, '-c', prog.avrdudeFlag];
  if (prog.needsPort) {
    parts.push('-P', safePort);
  }
  if (prog.baud) {
    parts.push('-b', String(prog.baud));
  }
  if (prog.extraFlags) {
    parts.push(prog.extraFlags);
  }
  parts.push('-U', `flash:w:${safeFile}:i`);
  return parts.join(' ');
}

const LED_COLOR_NAMES: Record<string, string> = {
  '#EF4444': 'Red',
  '#F59E0B': 'Amber',
  '#22C55E': 'Green',
  '#14B8A6': 'Teal',
  '#3B82F6': 'Blue',
  '#F8FAFC': 'White',
};

function describeComponentSpec(comp: PlacedComponent): string {
  const def = COMPONENT_MAP[comp.type];
  if (!def) return '—';

  if (comp.type === 'resistor') {
    const ohms = Number(comp.props.ohms ?? def.defaultProps?.ohms ?? 220);
    const watts = Number(comp.props.wattage ?? def.defaultProps?.wattage ?? 0.25);
    return `${formatOhms(ohms)} · ${watts}W Axial`;
  }
  if (comp.type === 'capacitor-ceramic') {
    const cap = comp.props.capacitance ?? def.defaultProps?.capacitance ?? 100;
    const unit = comp.props.unit ?? def.defaultProps?.unit ?? 'nF';
    const volt = comp.props.voltageRating ?? 50;
    return `${cap}${unit} · ${volt}V Ceramic`;
  }
  if (comp.type === 'capacitor-electrolytic') {
    const cap = comp.props.capacitance ?? comp.props.uf ?? def.defaultProps?.capacitance ?? 100;
    const unit = comp.props.unit ?? def.defaultProps?.unit ?? 'µF';
    const volt = comp.props.voltageRating ?? 25;
    return `${cap}${unit} · ${volt}V Electrolytic`;
  }
  if (comp.type === 'led') {
    const colorHex = String(comp.props.color ?? def.defaultProps?.color ?? '#EF4444').toUpperCase();
    const colorName = LED_COLOR_NAMES[colorHex] ?? colorHex;
    const vf = comp.props.forwardV ?? (colorHex === '#3B82F6' || colorHex === '#F8FAFC' ? 3.2 : 2.0);
    return `${colorName} 5mm · Vf ${vf}V`;
  }
  if (comp.type === 'potentiometer') {
    const maxOhms = Number(comp.props.maxOhms ?? def.defaultProps?.maxOhms ?? 10000);
    return `${formatOhms(maxOhms)} Linear Rotary`;
  }
  if (def.isMicrocontroller && def.mcuSpec) {
    return `${def.mcuSpec.chip} · ${def.mcuSpec.clockMHz}MHz · ${def.mcuSpec.voltage}V`;
  }

  const displayed = getDisplayedComponentValue(def, comp.props);
  if (displayed) return displayed;
  if (def.packageCode) return def.packageCode;
  return `${def.pins.length}-pin`;
}

export function generateBomRows(components: PlacedComponent[]): BomRow[] {
  const grouped = new Map<string, BomRow>();

  for (const comp of components) {
    const def = COMPONENT_MAP[comp.type];
    if (!def) continue;
    const spec = describeComponentSpec(comp);
    const partNumber = def.partNumber || def.shortName;
    const key = `${comp.type}::${spec}`;
    const refLabel =
      typeof comp.props.customLabel === 'string' && comp.props.customLabel.trim()
        ? comp.props.customLabel.trim()
        : comp.id;

    const existing = grouped.get(key);
    if (existing) {
      existing.quantity += 1;
      existing.refs.push(refLabel);
    } else {
      grouped.set(key, {
        key,
        partName: def.name,
        partNumber,
        spec,
        quantity: 1,
        refs: [refLabel],
      });
    }
  }

  return Array.from(grouped.values()).sort((a, b) => a.partName.localeCompare(b.partName));
}

function escapeCsvCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function formatBomAsCsv(rows: BomRow[], projectName: string): string {
  const header = ['Qty', 'Part Name', 'Part Number', 'Value / Spec', 'References'];
  const lines = [
    `# Sukartronics Bill of Materials - ${projectName}`,
    header.join(','),
    ...rows.map((r) =>
      [
        String(r.quantity),
        escapeCsvCell(r.partName),
        escapeCsvCell(r.partNumber),
        escapeCsvCell(r.spec),
        escapeCsvCell(r.refs.join(' ')),
      ].join(',')
    ),
  ];
  return lines.join('\r\n') + '\r\n';
}

export function formatBomAsText(rows: BomRow[], projectName: string): string {
  if (rows.length === 0) {
    return `Sukartronics BOM — ${projectName}\n(No components placed on the canvas.)`;
  }
  const totalParts = rows.reduce((sum, r) => sum + r.quantity, 0);
  const lines = [
    `Sukartronics Bill of Materials — ${projectName}`,
    `Unique lines: ${rows.length} | Total parts: ${totalParts}`,
    '------------------------------------------------------------',
    ...rows.map(
      (r) =>
        `${String(r.quantity).padStart(2, ' ')}x  ${r.partName} [${r.partNumber}] — ${r.spec} (${r.refs.join(', ')})`
    ),
  ];
  return lines.join('\n');
}

// ============================================================================
// Progressive-Enhancement Web Serial STK500v1 / Optiboot Flasher
// ============================================================================

export interface ParsedHexPage {
  address: number;
  data: Uint8Array;
}

export function isWebSerialSupported(): boolean {
  return typeof navigator !== 'undefined' && 'serial' in navigator;
}

/**
 * Parses standard Intel HEX records into fixed-size flash pages (128 B for ATmega328P).
 */
export function parseIntelHexToPages(hexContent: string, pageSize = 128): ParsedHexPage[] {
  const mem = new Map<number, number>();
  let upperAddress = 0;
  let maxAddr = 0;

  const lines = hexContent.split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line.startsWith(':') || line.length < 11) continue;
    const count = parseInt(line.slice(1, 3), 16);
    const addr = parseInt(line.slice(3, 7), 16);
    const recType = parseInt(line.slice(7, 9), 16);
    if (Number.isNaN(count) || Number.isNaN(addr) || Number.isNaN(recType)) continue;

    if (recType === 0x00) {
      for (let i = 0; i < count; i++) {
        const b = parseInt(line.slice(9 + i * 2, 11 + i * 2), 16);
        const abs = upperAddress + addr + i;
        mem.set(abs, b & 0xff);
        if (abs + 1 > maxAddr) maxAddr = abs + 1;
      }
    } else if (recType === 0x04 && count === 2) {
      const hi = parseInt(line.slice(9, 13), 16);
      upperAddress = hi << 16;
    } else if (recType === 0x01) {
      break;
    }
  }

  const pages: ParsedHexPage[] = [];
  for (let pageAddr = 0; pageAddr < maxAddr; pageAddr += pageSize) {
    const pageData = new Uint8Array(pageSize);
    pageData.fill(0xff);
    let hasData = false;
    for (let offset = 0; offset < pageSize; offset++) {
      const val = mem.get(pageAddr + offset);
      if (val !== undefined) {
        pageData[offset] = val;
        hasData = true;
      }
    }
    if (hasData) {
      pages.push({ address: pageAddr, data: pageData });
    }
  }
  return pages;
}

const STK_OK = 0x10;
const STK_INSYNC = 0x14;
const CRC_EOP = 0x20;
const STK_GET_SYNC = 0x30;
const STK_ENTER_PROGMODE = 0x50;
const STK_LEAVE_PROGMODE = 0x51;
const STK_LOAD_ADDRESS = 0x55;
const STK_PROG_PAGE = 0x64;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

async function readExpectedBytes(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  expectedLen: number,
  timeoutMs: number
): Promise<Uint8Array> {
  const out: number[] = [];
  const deadline = Date.now() + timeoutMs;

  while (out.length < expectedLen) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) {
      throw new Error('Bootloader timed out waiting for STK500 response.');
    }
    const readPromise = reader.read();
    const timeoutPromise = new Promise<{ done: true; value: undefined }>((resolve) =>
      window.setTimeout(() => resolve({ done: true, value: undefined }), remaining)
    );
    const res = await Promise.race([readPromise, timeoutPromise]);
    if (!res.value) {
      if (Date.now() >= deadline) {
        throw new Error('Bootloader timed out waiting for STK500 response.');
      }
      break;
    }
    for (const byte of res.value) {
      out.push(byte);
    }
  }

  return new Uint8Array(out);
}

interface WebSerialPortLike {
  open: (options: { baudRate: number }) => Promise<void>;
  close: () => Promise<void>;
  setSignals?: (signals: { dataTerminalReady?: boolean; requestToSend?: boolean }) => Promise<void>;
  readable: ReadableStream<Uint8Array> | null;
  writable: WritableStream<Uint8Array> | null;
}

export async function flashHexViaWebSerial(params: {
  hexContent: string;
  baudRate: number;
  onLog: (line: string) => void;
  onProgress: (percent: number) => void;
}): Promise<{ ok: boolean; message: string }> {
  const { hexContent, baudRate, onLog, onProgress } = params;

  if (!isWebSerialSupported()) {
    return {
      ok: false,
      message: 'Web Serial is unavailable in this browser. Use Chromium desktop or copy the avrdude command.',
    };
  }

  const pages = parseIntelHexToPages(hexContent, 128);
  if (pages.length === 0) {
    return { ok: false, message: 'No flashable Intel HEX data records found.' };
  }

  let port: WebSerialPortLike | null = null;
  let reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  let writer: WritableStreamDefaultWriter<Uint8Array> | null = null;

  try {
    onLog('Opening browser USB serial port picker...');
    const serialApi = (navigator as unknown as { serial: { requestPort: () => Promise<WebSerialPortLike> } }).serial;
    port = await serialApi.requestPort();

    onLog(`Opening serial port at ${baudRate} baud...`);
    await port.open({ baudRate });
    onProgress(10);

    // Toggle DTR/RTS to pulse Arduino auto-reset into Optiboot bootloader
    if (typeof port.setSignals === 'function') {
      onLog('Pulsing DTR/RTS to reset board into Optiboot bootloader...');
      await port.setSignals({ dataTerminalReady: false, requestToSend: false });
      await sleep(120);
      await port.setSignals({ dataTerminalReady: true, requestToSend: true });
      await sleep(250);
    }

    if (!port.readable || !port.writable) {
      throw new Error('Serial port streams could not be opened.');
    }

    writer = port.writable.getWriter();
    reader = port.readable.getReader();

    // Sync with STK500v1 Optiboot
    let synced = false;
    for (let attempt = 1; attempt <= 6; attempt++) {
      onLog(`STK500 sync attempt ${attempt}/6...`);
      await writer.write(new Uint8Array([STK_GET_SYNC, CRC_EOP]));
      try {
        const resp = await readExpectedBytes(reader, 2, 420);
        if (resp.length >= 2 && resp[0] === STK_INSYNC && resp[1] === STK_OK) {
          synced = true;
          break;
        }
      } catch {
        // Retry sync
      }
      await sleep(140);
    }

    if (!synced) {
      throw new Error(
        'Could not sync with Arduino Optiboot bootloader. Check USB cable, press RESET right before clicking Flash, or use the avrdude CLI command.'
      );
    }

    onLog('Bootloader synced (STK500v1 OK). Entering programming mode...');
    onProgress(22);

    await writer.write(new Uint8Array([STK_ENTER_PROGMODE, CRC_EOP]));
    const enterResp = await readExpectedBytes(reader, 2, 1000);
    if (enterResp[0] !== STK_INSYNC || enterResp[1] !== STK_OK) {
      throw new Error('Target refused STK_ENTER_PROGMODE.');
    }

    // Program each 128-byte flash page
    for (let i = 0; i < pages.length; i++) {
      const page = pages[i];
      const wordAddr = page.address >> 1;
      await writer.write(
        new Uint8Array([STK_LOAD_ADDRESS, wordAddr & 0xff, (wordAddr >> 8) & 0xff, CRC_EOP])
      );
      const addrResp = await readExpectedBytes(reader, 2, 1000);
      if (addrResp[0] !== STK_INSYNC || addrResp[1] !== STK_OK) {
        throw new Error(`Address load failed at 0x${page.address.toString(16)}.`);
      }

      const cmd = new Uint8Array(page.data.length + 5);
      cmd[0] = STK_PROG_PAGE;
      cmd[1] = (page.data.length >> 8) & 0xff;
      cmd[2] = page.data.length & 0xff;
      cmd[3] = 0x46; // 'F' = Flash memory
      cmd.set(page.data, 4);
      cmd[cmd.length - 1] = CRC_EOP;

      await writer.write(cmd);
      const progResp = await readExpectedBytes(reader, 2, 2000);
      if (progResp[0] !== STK_INSYNC || progResp[1] !== STK_OK) {
        throw new Error(`Flash page write failed at 0x${page.address.toString(16)}.`);
      }

      const pct = Math.round(25 + ((i + 1) / pages.length) * 70);
      onProgress(pct);
      onLog(`Flashed page ${i + 1}/${pages.length} (0x${page.address.toString(16).padStart(4, '0')})`);
    }

    await writer.write(new Uint8Array([STK_LEAVE_PROGMODE, CRC_EOP]));
    await readExpectedBytes(reader, 2, 1000).catch(() => undefined);

    onProgress(100);
    onLog('Programming complete! Microcontroller is resetting into new firmware.');
    return { ok: true, message: `Flashed ${pages.length} flash pages via Web Serial.` };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const friendly =
      msg.includes('No port selected') || msg.includes('NotFoundError')
        ? 'Serial port selection was canceled.'
        : msg.includes('Permissions policy') || msg.includes('disallowed')
        ? 'Embedded preview blocked Web Serial permissions. Open the app in its own Chromium tab or use the avrdude CLI command.'
        : msg;
    onLog(`Error: ${friendly}`);
    return { ok: false, message: friendly };
  } finally {
    try {
      reader?.releaseLock();
    } catch {
      // ignore
    }
    try {
      writer?.releaseLock();
    } catch {
      // ignore
    }
    try {
      await port?.close();
    } catch {
      // ignore
    }
  }
}
