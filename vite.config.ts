import { defineConfig, type Plugin, type Connect } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import { portsHandler } from './server/ports.ts';
import { titleHandler } from './server/title.ts';

function isLocalhostUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  } catch {
    return false;
  }
}

const faviconProxyHandler: Connect.SimpleHandleFunction = async (req, res) => {
  const reqUrl = new URL(req.url ?? '', 'http://internal');
  const target = reqUrl.searchParams.get('url');

  if (!target || !isLocalhostUrl(target)) {
    res.statusCode = 400;
    res.end();
    return;
  }

  try {
    const pageRes = await fetch(target, { signal: AbortSignal.timeout(2000) });
    const html = await pageRes.text();
    const linkMatch = html.match(
      /<link[^>]+rel=["'](?:shortcut icon|icon|apple-touch-icon)["'][^>]*>/i
    );
    const hrefMatch = linkMatch?.[0].match(/href=(["'])(.*?)\1/i);
    const iconPath = hrefMatch?.[2] ?? '/favicon.ico';

    if (iconPath.startsWith('data:')) {
      const dataMatch = iconPath.match(/^data:([^;,]*)(;base64)?,(.*)$/s);
      if (!dataMatch) {
        res.statusCode = 404;
        res.end();
        return;
      }
      const [, mime, isBase64, data] = dataMatch;
      const body = isBase64
        ? Buffer.from(data, 'base64')
        : Buffer.from(decodeURIComponent(data), 'utf-8');
      res.statusCode = 200;
      res.setHeader('Content-Type', mime || 'image/svg+xml');
      res.end(body);
      return;
    }

    const resolved = new URL(iconPath, target).toString();
    const iconRes = await fetch(resolved, { signal: AbortSignal.timeout(2000) });
    if (!iconRes.ok || !iconRes.body) {
      res.statusCode = 404;
      res.end();
      return;
    }
    const buffer = Buffer.from(await iconRes.arrayBuffer());
    res.statusCode = 200;
    res.setHeader(
      'Content-Type',
      iconRes.headers.get('content-type') ?? 'image/x-icon'
    );
    res.end(buffer);
  } catch {
    res.statusCode = 404;
    res.end();
  }
};

function faviconProxyPlugin(): Plugin {
  return {
    name: 'favicon-proxy',
    configureServer(server) {
      server.middlewares.use('/__favicon', faviconProxyHandler);
      server.middlewares.use('/__ports', portsHandler);
      server.middlewares.use('/__title', titleHandler);
    },
    configurePreviewServer(server) {
      server.middlewares.use('/__favicon', faviconProxyHandler);
      server.middlewares.use('/__ports', portsHandler);
      server.middlewares.use('/__title', titleHandler);
    },
  };
}

export default defineConfig({
  plugins: [react(), faviconProxyPlugin()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
});
