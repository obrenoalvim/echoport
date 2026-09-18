import { useCallback, useEffect, useRef, useState } from 'react';

export interface PortStatus {
  port: number;
  status: 'scanning' | 'online' | 'offline';
  lastChecked: number | null;
}

export interface ScanProgress {
  scanned: number;
  total: number;
  found: number;
}

export type ScanMode = 'default' | 'common' | 'all';

const DEFAULT_PORTS = [
  3000, 4200, 4321, 5173, 8000, 8080, 8888, 9000,
];

const COMMON_PORTS = [
  3000, 3001, 3002, 3003, 3004, 3005,
  3002, 4321, 4322,
  4200, 4201, 4202,
  6006, 6007,
  5173, 5174, 5175,
  5000, 5001, 5002,
  1234, 1235,
  4567,
  7000, 7001,
  7860, 7861,
  8000, 8001, 8008, 8080, 8081, 8082,
  8888, 8889,
  9000, 9001,
  1313, 2000, 2333, 4000, 4001, 5555, 6666, 7777, 8765, 9999,
].filter((v, i, a) => a.indexOf(v) === i)
  .sort((a, b) => a - b);

const MAX_PORT = 65535;
const CONCURRENCY = 400;
const TIMEOUT_MS = 2000;

const SYSTEM_PORT_BLOCKLIST = new Set([
  2869,
  5357,
  5985,
  5986,
  7680,
  10243,
]);

const STORAGE_KEY = 'echoport:prefs';

interface StoredPrefs {
  scanMode: ScanMode;
  autoScan: boolean;
  intervalMs: number;
  addedPorts: number[];
}

function loadPrefs(): Partial<StoredPrefs> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function getPortsForMode(mode: ScanMode): number[] {
  switch (mode) {
    case 'default':
      return DEFAULT_PORTS;
    case 'common':
      return COMMON_PORTS;
    case 'all':
      return [];
  }
}

async function checkPort(
  port: number,
  signal: AbortSignal
): Promise<boolean> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const onOuterAbort = () => controller.abort();
  signal.addEventListener('abort', onOuterAbort, { once: true });

  try {
    await fetch(`http://localhost:${port}`, {
      mode: 'no-cors',
      signal: controller.signal,
      cache: 'no-store',
    });
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
    signal.removeEventListener('abort', onOuterAbort);
  }
}

export function usePortScanner() {
  const [scanMode, setScanMode] = useState<ScanMode>(
    () => loadPrefs().scanMode ?? 'default'
  );
  const [statuses, setStatuses] = useState<Map<number, PortStatus>>(new Map());
  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState<ScanProgress>({
    scanned: 0,
    total: 0,
    found: 0,
  });
  const [autoScan, setAutoScan] = useState(() => loadPrefs().autoScan ?? true);
  const [intervalMs, setIntervalMs] = useState(() => loadPrefs().intervalMs ?? 5000);
  const [addedPorts, setAddedPorts] = useState<number[]>(
    () => loadPrefs().addedPorts ?? []
  );
  const abortRef = useRef<AbortController | null>(null);
  const autoScanRef = useRef(autoScan);
  const intervalRef = useRef(intervalMs);
  const scanningRef = useRef(scanning);
  autoScanRef.current = autoScan;
  intervalRef.current = intervalMs;
  scanningRef.current = scanning;

  useEffect(() => {
    try {
      const prefs: StoredPrefs = { scanMode, autoScan, intervalMs, addedPorts };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      return;
    }
  }, [scanMode, autoScan, intervalMs, addedPorts]);

  const runScan = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setScanning(true);

    if (scanMode === 'all') {
      setProgress({ scanned: 0, total: MAX_PORT, found: 0 });
      const foundMap = new Map<number, PortStatus>();
      let scanned = 0;
      let port = 1;

      const nextBatch = (): number[] => {
        const batch: number[] = [];
        while (port <= MAX_PORT && batch.length < CONCURRENCY) {
          batch.push(port);
          port++;
        }
        return batch;
      };

      while (port <= MAX_PORT || scanned < MAX_PORT) {
        if (controller.signal.aborted) return;
        const batch = nextBatch();
        if (batch.length === 0) break;

        const results = await Promise.all(
          batch.map(async (p) => {
            const online = await checkPort(p, controller.signal);
            return { port: p, online };
          })
        );

        if (controller.signal.aborted) return;
        scanned += batch.length;
        const foundThisBatch: number[] = [];

        for (const r of results) {
          if (r.online) {
            foundMap.set(r.port, {
              port: r.port,
              status: 'online',
              lastChecked: Date.now(),
            });
            foundThisBatch.push(r.port);
          }
        }

        if (foundThisBatch.length > 0) {
          setStatuses((prev) => {
            const next = new Map(prev);
            for (const fp of foundThisBatch) {
              next.set(fp, foundMap.get(fp)!);
            }
            return next;
          });
        }

        setProgress({ scanned, total: MAX_PORT, found: foundMap.size });
      }

      if (controller.signal.aborted) return;

      setStatuses(() => {
        const final = new Map<number, PortStatus>();
        for (const [p, s] of foundMap) final.set(p, s);
        for (const ap of addedPorts) {
          if (!final.has(ap)) {
            final.set(ap, {
              port: ap,
              status: 'offline',
              lastChecked: Date.now(),
            });
          }
        }
        return final;
      });
    } else {
      const targetPorts = getPortsForMode(scanMode);
      const allTargets = [...new Set([...targetPorts, ...addedPorts])].sort(
        (a, b) => a - b
      );
      setProgress({ scanned: 0, total: allTargets.length, found: 0 });

      setStatuses((prev) => {
        const next = new Map(prev);
        for (const p of allTargets) {
          next.set(p, {
            port: p,
            status: 'scanning',
            lastChecked: prev.get(p)?.lastChecked ?? null,
          });
        }
        return next;
      });

      let scanned = 0;
      let found = 0;
      const foundThisScan = new Set<number>();

      const BATCH = 50;
      for (let i = 0; i < allTargets.length; i += BATCH) {
        if (controller.signal.aborted) return;
        const batch = allTargets.slice(i, i + BATCH);
        const results = await Promise.all(
          batch.map(async (p) => {
            const online = await checkPort(p, controller.signal);
            return { port: p, online };
          })
        );

        if (controller.signal.aborted) return;

        scanned += batch.length;
        setStatuses((prev) => {
          const next = new Map(prev);
          for (const r of results) {
            if (r.online) {
              foundThisScan.add(r.port);
              found++;
              next.set(r.port, {
                port: r.port,
                status: 'online',
                lastChecked: Date.now(),
              });
            } else {
              next.set(r.port, {
                port: r.port,
                status: 'offline',
                lastChecked: Date.now(),
              });
            }
          }
          return next;
        });

        setProgress({ scanned, total: allTargets.length, found });
      }
    }

    setScanning(false);
  }, [scanMode, addedPorts]);

  useEffect(() => {
    runScan();
    return () => {
      abortRef.current?.abort();
    };
  }, [runScan]);

  useEffect(() => {
    if (!autoScan) return;
    const timer = setInterval(() => {
      if (scanningRef.current) return;
      runScan();
    }, intervalMs);
    return () => clearInterval(timer);
  }, [autoScan, intervalMs, runScan]);

  const addPort = useCallback((p: number) => {
    setAddedPorts((prev) => {
      if (prev.includes(p)) return prev;
      return [...prev, p].sort((a, b) => a - b);
    });
    setStatuses((prev) => {
      if (prev.has(p) && prev.get(p)?.status === 'online') return prev;
      const next = new Map(prev);
      next.set(p, { port: p, status: 'offline', lastChecked: null });
      return next;
    });
  }, []);

  const removePort = useCallback((p: number) => {
    setAddedPorts((prev) => prev.filter((x) => x !== p));
    setStatuses((prev) => {
      const next = new Map(prev);
      next.delete(p);
      return next;
    });
  }, []);

  const ownPort = Number(window.location.port) || (window.location.protocol === 'https:' ? 443 : 80);
  const allEntries = Array.from(statuses.values()).filter(
    (s) => s.port !== ownPort && (!SYSTEM_PORT_BLOCKLIST.has(s.port) || addedPorts.includes(s.port))
  );
  const onlinePorts = allEntries
    .filter((s) => s.status === 'online')
    .map((s) => s.port)
    .sort((a, b) => a - b);
  const offlinePorts = allEntries
    .filter((s) => s.status === 'offline')
    .map((s) => s.port)
    .sort((a, b) => a - b);

  return {
    scanMode,
    setScanMode,
    onlinePorts,
    offlinePorts,
    statuses,
    scanning,
    progress,
    autoScan,
    intervalMs,
    setAutoScan,
    setIntervalMs,
    runScan,
    addPort,
    removePort,
  };
}
