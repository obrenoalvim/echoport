export type ScanMode = 'default' | 'common' | 'all';

export interface Prefs {
  scanMode: ScanMode;
  autoScan: boolean;
  intervalMs: number;
  addedPorts: number[];
}

const DEFAULT_PREFS: Prefs = {
  scanMode: 'default',
  autoScan: true,
  intervalMs: 5000,
  addedPorts: [],
};

const MIN_INTERVAL_MS = 3000;
const MAX_PORT = 65535;

function isScanMode(v: unknown): v is ScanMode {
  return v === 'default' || v === 'common' || v === 'all';
}

function isPort(v: unknown): v is number {
  return typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= MAX_PORT;
}

function parseObject(raw: string | null): Record<string, unknown> {
  if (!raw) return {};
  try {
    const data: unknown = JSON.parse(raw);
    return data && typeof data === 'object' && !Array.isArray(data)
      ? (data as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

export function parsePrefs(raw: string | null): Prefs {
  const { scanMode, autoScan, intervalMs, addedPorts } = parseObject(raw);
  return {
    scanMode: isScanMode(scanMode) ? scanMode : DEFAULT_PREFS.scanMode,
    autoScan: typeof autoScan === 'boolean' ? autoScan : DEFAULT_PREFS.autoScan,
    intervalMs:
      typeof intervalMs === 'number' && intervalMs >= MIN_INTERVAL_MS
        ? intervalMs
        : DEFAULT_PREFS.intervalMs,
    addedPorts:
      Array.isArray(addedPorts) && addedPorts.every(isPort)
        ? addedPorts
        : DEFAULT_PREFS.addedPorts,
  };
}

export function parseOpenPorts(data: unknown): number[] | null {
  if (typeof data !== 'object' || data === null || !('open' in data)) return null;
  const { open } = data;
  return Array.isArray(open) && open.every(isPort) ? open : null;
}

export function keepOnModeSwitch(
  status: { port: number; status: string },
  addedPorts: readonly number[]
): boolean {
  return addedPorts.includes(status.port) || status.status === 'online';
}

export function shouldAutoScan({
  hidden,
  scanning,
  now,
  lastScanAt,
  intervalMs,
}: {
  hidden: boolean;
  scanning: boolean;
  now: number;
  lastScanAt: number;
  intervalMs: number;
}): boolean {
  return !hidden && !scanning && now - lastScanAt >= intervalMs;
}
