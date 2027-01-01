import type { IncomingMessage, ServerResponse } from 'node:http';
import { isLoopback, parsePorts } from './ports.ts';

const MAX_TITLE_LENGTH = 80;
const MAX_BODY_BYTES = 256 * 1024;
const TIMEOUT_MS = 8000;
const NAMED_ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"' };

function decodeEntities(text: string): string {
  return text.replace(
    /&(?:(amp|lt|gt|quot)|#(\d+)|#x([0-9a-f]+));/gi,
    (match, name: string | undefined, dec: string | undefined, hex: string | undefined) => {
      if (name) return NAMED_ENTITIES[name.toLowerCase()];
      const code = dec !== undefined ? Number.parseInt(dec, 10) : Number.parseInt(hex!, 16);
      const isValid = code > 0 && code <= 0x10ffff && (code < 0xd800 || code > 0xdfff);
      return isValid ? String.fromCodePoint(code) : match;
    }
  );
}

export function extractTitle(html: string): string | null {
  const match = html.match(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i);
  if (!match) return null;
  const text = decodeEntities(match[1]).replace(/\s+/g, ' ').trim();
  const title = [...text].slice(0, MAX_TITLE_LENGTH).join('').trim();
  return title || null;
}

async function readHtml(port: number): Promise<string | null> {
  const res = await fetch(`http://localhost:${port}/`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.body) return null;
  if (!(res.headers.get('content-type') ?? '').toLowerCase().includes('text/html')) {
    await res.body.cancel();
    return null;
  }
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (total < MAX_BODY_BYTES) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    total += value.byteLength;
  }
  await reader.cancel();
  const bytes = Buffer.concat(chunks).subarray(0, MAX_BODY_BYTES);
  return new TextDecoder().decode(bytes);
}

export async function titleHandler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (!isLoopback(req)) {
    res.statusCode = 403;
    res.end();
    return;
  }

  const url = new URL(req.url ?? '', 'http://internal');
  const ports = parsePorts(url.searchParams.get('port'));
  if (!ports || ports.length !== 1) {
    res.statusCode = 400;
    res.end();
    return;
  }

  let title: string | null = null;
  try {
    const html = await readHtml(ports[0]);
    title = html === null ? null : extractTitle(html);
  } catch {
    title = null;
  }

  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify({ title }));
}
