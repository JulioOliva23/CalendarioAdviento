import { useState } from 'react';
import { toLocalInput } from '../lib/format';

interface Props {
  year: number;
  simulated: string | null;
  serverNow: string | null;
  enabled: boolean;
  onChange: (iso: string | null) => void;
  onNewStreak: () => void;
  onShootingStar: () => void;
  onReset: () => void;
}

/** Desplegable discreto para probar bloqueos, evidencias y consumo de vidas. */
export function DateSimulator({ year, simulated, serverNow, enabled, onChange, onNewStreak, onShootingStar, onReset }: Props) {
  const current = simulated ? new Date(simulated) : new Date();
  const [custom, setCustom] = useState(toLocalInput(current));

  const setLocal = (month: number, day: number, h: number, m: number) => onChange(new Date(year, month, day, h, m).toISOString());

  return (
    <details className="group mx-auto mt-6 max-w-3xl rounded-2xl bg-white/70 px-4 py-2 text-sm text-plum-800 ring-1 ring-lilac-200">
      <summary className="cursor-pointer select-none py-1 text-xs font-extrabold uppercase tracking-wider text-plum-600">
        🕒 Simulador de fecha y hora {simulated ? '· activo' : ''}
      </summary>
      <div className="space-y-3 pb-3 pt-2">
        {!enabled && (
          <p className="rounded-lg bg-amber-50 px-3 py-2 font-bold text-amber-800">
            La API tiene la simulación desactivada (ALLOW_TIME_SIMULATION=false); se usará la fecha real.
          </p>
        )}
        <p className="font-semibold">
          Fecha usada: <b>{new Date(serverNow ?? current).toLocaleString('es', { dateStyle: 'full', timeStyle: 'short' })}</b>
          {simulated ? ' (simulada)' : ' (real)'}
        </p>
        <div className="flex flex-wrap gap-2">
          <Chip onClick={() => setLocal(10, 30, 23, 59)}>30 nov 23:59</Chip>
          <Chip onClick={() => setLocal(11, 1, 0, 1)}>1 dic 00:01</Chip>
          <Chip onClick={() => onChange(new Date(current.getTime() + 86_400_000).toISOString())}>+1 día</Chip>
          <Chip onClick={() => onChange(null)}>Fecha real</Chip>
        </div>
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const d = new Date(custom);
            if (!Number.isNaN(d.getTime())) onChange(d.toISOString());
          }}
        >
          <input
            type="datetime-local"
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            className="rounded-lg border-2 border-lilac-300 bg-white px-2 py-1 font-semibold"
          />
          <Chip type="submit">Aplicar</Chip>
        </form>
        <div className="flex flex-wrap gap-2 border-t border-lilac-200 pt-3">
          <Chip onClick={onNewStreak}>❤️ Nueva racha</Chip>
          <Chip onClick={onShootingStar}>🌠 Estrella fugaz</Chip>
          <Chip
            danger
            onClick={() => {
              if (confirm('¿Reiniciar todo tu progreso? Se borrarán tus evidencias.')) onReset();
            }}
          >
            🗑️ Reiniciar mi progreso
          </Chip>
        </div>
      </div>
    </details>
  );
}

function Chip({ children, onClick, type = 'button', danger }: { children: React.ReactNode; onClick?: () => void; type?: 'button' | 'submit'; danger?: boolean }) {
  return (
    <button
      type={type}
      onClick={onClick}
      className={`rounded-full px-3 py-1 text-xs font-extrabold shadow-sm ${danger ? 'bg-rose-100 text-rose-700 hover:bg-rose-200' : 'bg-lilac-200 text-plum-800 hover:bg-lilac-300'}`}
    >
      {children}
    </button>
  );
}
