import { useCallback, useEffect, useRef, useState } from 'react';
import { keepOnModeSwitch, parseOpenPorts, parsePrefs, shouldAutoScan, type ScanMode } from '../lib/scan';

export type { ScanMode };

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

function loadPrefs() {
  try {
    return parsePrefs(localStorage.getItem(STORAGE_KEY));
  } catch {
    return parsePrefs(null);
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

async function checkPorts(
  ports: number[],
  signal: AbortSignal
): Promise<Set<number>> {
  try {
    const res = await fetch(`/__ports?list=${ports.join(',')}`, {
      signal,
      cache: 'no-store',
    });
    if (res.ok) {
      const open = parseOpenPorts(await res.json());
      if (open) return new Set(open);
    }
  } catch {
    if (signal.aborted) return new Set();
  }
  const flags = await Promise.all(ports.map((p) => checkPort(p, signal)));
  return new Set(ports.filter((_, i) => flags[i]));
}

export function usePortScanner() {
  const [scanMode, setScanMode] = useState<ScanMode>(
    () => loadPrefs().scanMode
  );
  const [statuses, setStatuses] = useState<Map<number, PortStatus>>(new Map());
  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState<ScanProgress>({
    scanned: 0,
    total: 0,
    found: 0,
  });
  const [autoScan, setAutoScan] = useState(() => loadPrefs().autoScan);
  const [intervalMs, setIntervalMs] = useState(() => loadPrefs().intervalMs);
  const [addedPorts, setAddedPorts] = useState<number[]>(
    () => loadPrefs().addedPorts
  );
  const abortRef = useRef<AbortController | null>(null);
  const autoScanRef = useRef(autoScan);
  const intervalRef = useRef(intervalMs);
  const scanningRef = useRef(scanning);
  const addedRef = useRef(addedPorts);
  const lastScanRef = useRef(0);
  autoScanRef.current = autoScan;
  intervalRef.current = intervalMs;
  scanningRef.current = scanning;
  addedRef.current = addedPorts;

  useEffect(() => {
    try {
      const prefs = { scanMode, autoScan, intervalMs, addedPorts };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      return;
    }
  }, [scanMode, autoScan, intervalMs, addedPorts]);

  const runScan = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const startedAt = Date.now();
    lastScanRef.current = startedAt;
    setScanning(true);

    if (scanMode === 'all') {
      setProgress({ scanned: 0, total: MAX_PORT, found: 0 });
      setStatuses((prev) => new Map([...prev].filter(([, s]) => keepOnModeSwitch(s, addedRef.current))));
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

      setStatuses((prev) => {
        const final = new Map<number, PortStatus>();
        for (const [p, s] of foundMap) final.set(p, s);
        for (const ap of addedRef.current) {
          if (final.has(ap)) continue;
          const known = prev.get(ap);
          final.set(
            ap,
            known?.lastChecked && known.lastChecked >= startedAt
              ? known
              : { port: ap, status: 'offline', lastChecked: Date.now() }
          );
        }
        return final;
      });
    } else {
      const targetPorts = getPortsForMode(scanMode);
      const allTargets = [...new Set([...targetPorts, ...addedRef.current])].sort(
        (a, b) => a - b
      );
      setProgress({ scanned: 0, total: allTargets.length, found: 0 });

      setStatuses((prev) => {
        const next = new Map<number, PortStatus>();
        for (const p of allTargets) {
          next.set(p, prev.get(p) ?? { port: p, status: 'scanning', lastChecked: null });
        }
        return next;
      });

      let scanned = 0;
      let found = 0;

      const BATCH = 50;
      for (let i = 0; i < allTargets.length; i += BATCH) {
        if (controller.signal.aborted) return;
        const batch = allTargets.slice(i, i + BATCH);
        const openPorts = await checkPorts(batch, controller.signal);
        const results = batch.map((p) => ({ port: p, online: openPorts.has(p) }));

        if (controller.signal.aborted) return;

        scanned += batch.length;
        found += results.filter((r) => r.online).length;
        setStatuses((prev) => {
          const next = new Map(prev);
          for (const r of results) {
            if (!targetPorts.includes(r.port) && !addedRef.current.includes(r.port)) continue;
            next.set(r.port, {
              port: r.port,
              status: r.online ? 'online' : 'offline',
              lastChecked: Date.now(),
            });
          }
          return next;
        });

        setProgress({ scanned, total: allTargets.length, found });
      }
    }

    setScanning(false);
  }, [scanMode]);

  useEffect(() => {
    runScan();
    return () => {
      abortRef.current?.abort();
    };
  }, [runScan]);

  useEffect(() => {
    if (!autoScan) return;
    const timer = setInterval(() => {
      if (scanningRef.current || document.hidden) return;
      runScan();
    }, intervalMs);
    return () => clearInterval(timer);
  }, [autoScan, intervalMs, runScan]);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (
        autoScanRef.current &&
        shouldAutoScan({
          hidden: document.hidden,
          scanning: scanningRef.current,
          now: Date.now(),
          lastScanAt: lastScanRef.current,
          intervalMs: intervalRef.current,
        })
      ) {
        runScan();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [runScan]);

  const addPort = useCallback((p: number) => {
    setAddedPorts((prev) => {
      if (prev.includes(p)) return prev;
      return [...prev, p].sort((a, b) => a - b);
    });
    setStatuses((prev) => new Map(prev).set(p, { port: p, status: 'scanning', lastChecked: null }));
    checkPorts([p], new AbortController().signal).then((openPorts) => {
      if (!addedRef.current.includes(p)) return;
      setStatuses((prev) =>
        new Map(prev).set(p, {
          port: p,
          status: openPorts.has(p) ? 'online' : 'offline',
          lastChecked: Date.now(),
        })
      );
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
    .filter((s) => s.status === 'offline' || (s.status === 'scanning' && addedPorts.includes(s.port)))
    .map((s) => s.port)
    .sort((a, b) => a - b);

  return {
    scanMode,
    setScanMode,
    onlinePorts,
    offlinePorts,
    addedPorts,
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
