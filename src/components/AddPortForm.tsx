import { useState } from 'react';
import { Plus } from 'lucide-react';

interface Props {
  onAdd: (port: number) => void;
}

export default function AddPortForm({ onAdd }: Props) {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(value.trim());
    if (!Number.isInteger(num) || num < 1 || num > 65535) {
      setError('Digite uma porta de 1 a 65535');
      return;
    }
    onAdd(num);
    setValue('');
    setError('');
  };

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-2">
      <div className="relative">
        <input
          type="text"
          inputMode="numeric"
          aria-label="Porta para monitorar"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setError('');
          }}
          placeholder="Porta"
          className="w-28 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-white placeholder-gray-400 outline-none transition-colors focus:border-sky-400/40 focus:bg-white/[0.05]"
        />
      </div>
      <button
        type="submit"
        className="flex items-center gap-1.5 rounded-lg border border-sky-400/20 bg-sky-500/10 px-3 py-2 text-sm font-medium text-sky-300 transition-colors hover:bg-sky-500/20 hover:text-sky-200"
      >
        <Plus className="h-4 w-4" />
        Adicionar
      </button>
      {error && (
        <span role="alert" className="text-xs text-rose-400">{error}</span>
      )}
    </form>
  );
}
