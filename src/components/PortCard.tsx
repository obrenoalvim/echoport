import { useEffect, useState } from 'react';
import { ExternalLink, X, Loader2, Wifi, WifiOff } from 'lucide-react';
import type { PortStatus } from '@/hooks/usePortScanner';

interface Props {
  status: PortStatus;
  onRemove: (port: number) => void;
  dismissible?: boolean;
}

export default function PortCard({ status, onRemove, dismissible = false }: Props) {
  const { port, status: state, lastChecked } = status;
  const [glow, setGlow] = useState(false);
  const [faviconFailed, setFaviconFailed] = useState(false);
  const [title, setTitle] = useState<string | null>(null);

  useEffect(() => {
    if (state === 'online') {
      setGlow(true);
      const t = setTimeout(() => setGlow(false), 600);
      return () => clearTimeout(t);
    }
  }, [state, lastChecked]);

  useEffect(() => {
    if (state !== 'online') {
      setTitle(null);
      return;
    }
    const controller = new AbortController();
    fetch(`/__title?port=${port}`, { signal: controller.signal, cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setTitle(typeof data?.title === 'string' ? data.title : null))
      .catch(() => setTitle(null));
    return () => controller.abort();
  }, [port, state]);

  const url = `http://localhost:${port}`;

  const cardStyles: Record<string, string> = {
    scanning: 'border-white/10 bg-white/[0.03]',
    online: 'border-emerald-400/30 bg-emerald-500/[0.07]',
    offline: 'border-white/5 bg-white/[0.02]',
  };

  return (
    <div
      className={`
        group relative overflow-hidden rounded-2xl border p-5
        transition-all duration-500 ease-out
        ${cardStyles[state]}
        ${state === 'online' ? 'hover:border-emerald-400/50 hover:shadow-[0_0_30px_-5px_rgba(16,185,129,0.3)]' : ''}
        ${glow ? 'shadow-[0_0_40px_-5px_rgba(16,185,129,0.5)]' : ''}
      `}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.5) 1px, transparent 0)',
          backgroundSize: '12px 12px',
        }}
      />

      <div className="relative flex items-start justify-between">
        <div className="flex items-center gap-2.5">
          {state === 'online' && (
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
            </span>
          )}
          {state === 'scanning' && (
            <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
          )}
          {state === 'offline' && <WifiOff className="h-4 w-4 text-gray-500" />}
          {state === 'online' && !faviconFailed && (
            <img
              src={`/__favicon?url=${encodeURIComponent(url)}`}
              onError={() => setFaviconFailed(true)}
              alt=""
              className="h-4 w-4 rounded-sm"
            />
          )}
          {state === 'online' && faviconFailed && (
            <Wifi className="h-4 w-4 text-emerald-400" />
          )}
        </div>
        {dismissible && (
          <button
            onClick={() => onRemove(port)}
            className="rounded-lg p-1 text-gray-500 opacity-0 transition-all hover:bg-white/5 hover:text-gray-300 focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100"
            aria-label={`Remover porta ${port}`}
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="relative mt-4 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-gray-400">
            Porta
          </p>
          <p
            className={`
              mt-0.5 font-mono text-3xl font-bold tracking-tight
              ${state === 'online' ? 'text-white' : 'text-gray-400'}
            `}
          >
            {port}
          </p>
          {title && (
            <p className="mt-1 truncate text-xs text-gray-400" title={title}>
              {title}
            </p>
          )}
        </div>
        {state === 'online' && (
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 rounded-lg border border-emerald-400/20 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300 transition-all hover:bg-emerald-500/20 hover:text-emerald-200"
          >
            Abrir
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>
    </div>
  );
}
