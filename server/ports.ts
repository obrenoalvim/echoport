import net from 'node:net';
import type { IncomingMessage, ServerResponse } from 'node:http';

const MAX_PORT = 65535;
const MAX_ITEMS = 200;
const TIMEOUT_MS = 1000;
const HOSTS = ['127.0.0.1', '::1'];
const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

export function parsePorts(raw: string | null): number[] | null {
  if (!raw) return null;
  const items = raw.split(',');
  if (items.length > MAX_ITEMS) return null;
  const ports = new Set<number>();
  for (const item of items) {
    if (!/^\d+$/.test(item)) return null;
    const port = Number(item);
    if (port < 1 || port > MAX_PORT) return null;
    ports.add(port);
  }
  return [...ports];
}

function tryConnect(port: number, host: string, onResult: (open: boolean) => void) {
  const socket = net.createConnection({ port, host });
  let settled = false;
  const finish = (open: boolean) => {
    if (settled) return;
    settled = true;
    socket.destroy();
    onResult(open);
  };
  socket.setTimeout(TIMEOUT_MS, () => finish(false));
  socket.once('connect', () => finish(true));
  socket.once('error', () => finish(false));
}

export function isPortOpen(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    let pending = HOSTS.length;
    for (const host of HOSTS) {
      tryConnect(port, host, (open) => {
        if (open) resolve(true);
        else if (--pending === 0) resolve(false);
      });
    }
  });
}

export function isLoopback(req: IncomingMessage): boolean {
  return LOOPBACK.has(req.socket.remoteAddress ?? '');
}

export async function portsHandler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (!isLoopback(req)) {
    res.statusCode = 403;
    res.end();
    return;
  }

  const url = new URL(req.url ?? '', 'http://internal');
  const ports = parsePorts(url.searchParams.get('list'));
  if (!ports) {
    res.statusCode = 400;
    res.end();
    return;
  }

  const flags = await Promise.all(ports.map(isPortOpen));
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify({ open: ports.filter((_, i) => flags[i]) }));
}
