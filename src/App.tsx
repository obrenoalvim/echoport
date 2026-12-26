import { RefreshCw, Radio, Activity, Zap, Loader2 } from 'lucide-react';
import { usePortScanner, type ScanMode } from '@/hooks/usePortScanner';
import PortCard from '@/components/PortCard';
import AddPortForm from '@/components/AddPortForm';

const MODE_LABELS: Record<ScanMode, { label: string; desc: string }> = {
  default: { label: 'Padrão', desc: '8 portas essenciais' },
  common: { label: 'Comuns', desc: '~50 portas + variações' },
  all: { label: 'Todas', desc: '65.535 portas' },
};

const INTERVAL_OPTIONS: Record<ScanMode, [number, string][]> = {
  default: [
    [3000, '3s'],
    [5000, '5s'],
    [10000, '10s'],
  ],
  common: [
    [5000, '5s'],
    [10000, '10s'],
    [15000, '15s'],
  ],
  all: [
    [15000, '15s'],
    [30000, '30s'],
    [60000, '60s'],
  ],
};

export default function App() {
  const {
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
  } = usePortScanner();

  const changeMode = (mode: ScanMode) => {
    setScanMode(mode);
    const options = INTERVAL_OPTIONS[mode].map(([ms]) => ms);
    if (!options.includes(intervalMs)) setIntervalMs(options[0]);
  };

  const pct =
    progress.total > 0 ? Math.round((progress.scanned / progress.total) * 100) : 0;

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#0a0b0f] text-white">
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute -top-40 -left-40 h-[500px] w-[500px] rounded-full bg-sky-500/10 blur-[120px]" />
        <div className="absolute top-1/3 -right-40 h-[400px] w-[400px] rounded-full bg-emerald-500/8 blur-[120px]" />
        <div className="absolute -bottom-40 left-1/3 h-[450px] w-[450px] rounded-full bg-indigo-500/6 blur-[130px]" />
      </div>

      <div
        className="pointer-events-none fixed inset-0 opacity-[0.015]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.8) 1px, transparent 0)',
          backgroundSize: '24px 24px',
        }}
      />

      <div
        className="pointer-events-none fixed inset-0 opacity-[0.03] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />

      <main className="relative mx-auto max-w-6xl px-6 py-10 sm:px-8 sm:py-14">
        <header className="mb-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-gradient-to-br from-sky-500/20 to-emerald-500/10">
                  <Radio className="h-5 w-5 text-sky-400" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold tracking-tight">
                    EchoPort
                  </h1>
                  <p className="text-sm text-gray-400">
                    Descubra serviços rodando no localhost
                  </p>
                </div>
              </div>
            </div>

            <button
              onClick={runScan}
              disabled={scanning}
              className="flex items-center gap-2 self-start rounded-lg border border-white/10 bg-white/[0.03] px-4 py-2 text-sm font-medium text-gray-300 transition-all hover:bg-white/[0.06] hover:text-white disabled:opacity-40"
            >
              {scanning ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              {scanning ? 'Escaneando...' : 'Escanear agora'}
            </button>
          </div>

          <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="inline-flex rounded-xl border border-white/10 bg-white/[0.02] p-1">
              {(Object.keys(MODE_LABELS) as ScanMode[]).map((mode) => {
                const active = scanMode === mode;
                return (
                  <button
                    key={mode}
                    onClick={() => changeMode(mode)}
                    aria-pressed={active}
                    className={`
                      relative rounded-lg px-4 py-2 text-sm font-medium transition-all
                      ${active ? 'bg-sky-500/15 text-sky-300' : 'text-gray-400 hover:text-gray-300'}
                    `}
                  >
                    {MODE_LABELS[mode].label}
                    <span className="ml-2 text-xs opacity-80">
                      {MODE_LABELS[mode].desc}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <AddPortForm onAdd={addPort} />

              <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2">
                <label className="flex items-center gap-2 text-sm text-gray-400">
                  <input
                    type="checkbox"
                    checked={autoScan}
                    onChange={(e) => setAutoScan(e.target.checked)}
                    className="h-4 w-4 accent-sky-500"
                  />
                  Auto
                </label>
                {autoScan && (
                  <select
                    aria-label="Intervalo entre varreduras"
                    value={intervalMs}
                    onChange={(e) => setIntervalMs(Number(e.target.value))}
                    className="rounded bg-transparent text-sm text-gray-400 outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                  >
                    {INTERVAL_OPTIONS[scanMode].map(([ms, label]) => (
                      <option key={ms} value={ms} className="bg-[#0a0b0f]">
                        {label}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          </div>

          {scanning && (
            <div className="mt-6">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-medium text-sky-400">
                  Escaneando {progress.scanned.toLocaleString('pt-BR')} /{' '}
                  {progress.total.toLocaleString('pt-BR')} portas
                </span>
                <span className="text-gray-400">
                  {pct}% • {progress.found} encontradas
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/5">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-all duration-300 ease-out"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          )}

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatChip
              icon={<Activity className="h-4 w-4" />}
              label="Online"
              value={onlinePorts.length}
              color="emerald"
            />
            <StatChip
              icon={<Zap className="h-4 w-4" />}
              label="Monitoradas"
              value={onlinePorts.length + offlinePorts.length}
              color="sky"
            />
            <StatChip
              icon={<Radio className="h-4 w-4" />}
              label="Verificadas"
              value={progress.scanned.toLocaleString('pt-BR')}
              color="gray"
            />
            <StatChip
              icon={
                scanning ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )
              }
              label="Status"
              value={scanning ? 'Escaneando' : 'Pronto'}
              color={scanning ? 'amber' : 'gray'}
              isText
            />
          </div>
        </header>

        {onlinePorts.length > 0 && (
          <section className="mb-10">
            <div className="mb-4 flex items-center gap-3">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-emerald-400">
                Serviços Ativos
              </h2>
              <span className="text-xs text-gray-400">
                {onlinePorts.length} rodando
              </span>
              <div className="h-px flex-1 bg-gradient-to-r from-emerald-400/20 to-transparent" />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {onlinePorts.map((p) => (
                <PortCard
                  key={p}
                  status={statuses.get(p)!}
                  onRemove={removePort}
                />
              ))}
            </div>
          </section>
        )}

        {offlinePorts.length > 0 && (
          <section>
            <div className="mb-4 flex items-center gap-3">
              <span className="h-2 w-2 rounded-full bg-gray-700" />
              <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-400">
                Monitoradas, offline
              </h2>
              <span className="text-xs text-gray-400">
                {offlinePorts.length} offline
              </span>
              <div className="h-px flex-1 bg-gradient-to-r from-white/5 to-transparent" />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {offlinePorts.map((p) => (
                <PortCard
                  key={p}
                  status={statuses.get(p)!}
                  onRemove={removePort}
                  dismissible={addedPorts.includes(p)}
                />
              ))}
            </div>
          </section>
        )}

        {onlinePorts.length === 0 &&
          offlinePorts.length === 0 &&
          !scanning && (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <Radio className="mb-4 h-12 w-12 text-gray-700" />
              <p className="text-lg font-medium text-gray-400">
                Nenhum serviço encontrado
              </p>
              <p className="mt-1 text-sm text-gray-400">
                Nenhuma porta respondendo no localhost. Inicie um servidor e
                escaneie novamente.
              </p>
            </div>
          )}

        {scanning &&
          onlinePorts.length === 0 &&
          offlinePorts.length === 0 && (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <Loader2 className="mb-4 h-12 w-12 animate-spin text-sky-500/50" />
              <p className="text-lg font-medium text-gray-400">
                Escaneando portas...
              </p>
              <p className="mt-1 text-sm text-gray-400">
                Serviços encontrados aparecerão aqui em tempo real
              </p>
            </div>
          )}

        <footer className="mt-16 flex items-center justify-between border-t border-white/5 pt-6 text-xs text-gray-400">
          <span>EchoPort</span>
          <span>
            Modo: {MODE_LABELS[scanMode].label}
            {autoScan ? ` • Auto a cada ${intervalMs / 1000}s` : ' • Auto off'}
          </span>
        </footer>
      </main>
    </div>
  );
}

function StatChip({
  icon,
  label,
  value,
  color,
  isText,
}: {
  icon: React.ReactNode;
  label: string;
  value: number | string;
  color: 'emerald' | 'sky' | 'gray' | 'amber';
  isText?: boolean;
}) {
  const colors = {
    emerald: 'text-emerald-400 border-emerald-400/20 bg-emerald-500/[0.05]',
    sky: 'text-sky-400 border-sky-400/20 bg-sky-500/[0.05]',
    gray: 'text-gray-400 border-white/10 bg-white/[0.02]',
    amber: 'text-amber-400 border-amber-400/20 bg-amber-500/[0.05]',
  };
  return (
    <div
      className={`flex items-center gap-3 rounded-xl border px-4 py-3 ${colors[color]}`}
    >
      {icon}
      <div>
        <p className="text-xs font-medium uppercase tracking-wider opacity-90">
          {label}
        </p>
        <p className={`text-lg font-bold ${isText ? '' : 'font-mono'}`}>
          {value}
        </p>
      </div>
    </div>
  );
}
