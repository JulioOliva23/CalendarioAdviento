import { motion } from 'framer-motion';
import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import type { Leaderboard, LeaderboardEntry } from '../api/types';
import { Avatar } from '../components/Avatar';
import { Snowfall } from '../components/Snowfall';
import { Title } from '../components/Title';
import { formatDuration } from '../lib/format';

const MEDALS: Record<number, string> = { 1: '🥇', 2: '🥈', 3: '🥉' };
const PODIUM_BG: Record<number, string> = {
  1: 'bg-gradient-to-r from-[#fff3c4] to-[#f7e3a1] ring-2 ring-gold',
  2: 'bg-gradient-to-r from-[#f4f1f8] to-[#e4e0ea] ring-2 ring-[#c9c3d3]',
  3: 'bg-gradient-to-r from-[#fbe6d6] to-[#f3cfb3] ring-2 ring-[#d9965f]',
};

interface Props {
  participantId: string | null;
  onBack: () => void;
  backLabel: string;
}

/** Tabla de puntuaciones: racha ↓, retos completados ↓, días perdidos ↑. */
export function LeaderboardPage({ participantId, onBack, backLabel }: Props) {
  const [data, setData] = useState<Leaderboard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await api.leaderboard(participantId));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [participantId]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="snow-bg relative min-h-screen overflow-x-hidden px-4 pb-12 pt-6">
      <Snowfall count={20} />
      <div className="relative mx-auto max-w-3xl">
        <div className="flex items-center justify-between gap-2">
          <button
            onClick={onBack}
            className="rounded-full bg-white/85 px-3 py-1.5 text-sm font-extrabold text-plum-800 shadow hover:bg-white"
          >
            ← {backLabel}
          </button>
          <button
            onClick={() => void load()}
            disabled={loading}
            className="rounded-full bg-plum-800 px-3 py-1.5 text-sm font-extrabold text-white shadow hover:bg-plum-700 disabled:opacity-60"
          >
            {loading ? 'Actualizando…' : '↻ Actualizar'}
          </button>
        </div>

        <Title compact />
        <h2 className="mt-3 text-center font-display text-2xl text-plum-800 sm:text-3xl">🏆 Tabla de Puntuaciones</h2>
        <p className="mt-1 text-center text-xs font-bold text-plum-600">
          Orden: días de racha, retos cumplidos, menos días perdidos y, si empatan, menor ⏱ tiempo
          acumulado desde la apertura de cada reto (00:01).
        </p>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-5 rounded-3xl bg-white/90 p-3 shadow-xl shadow-plum-900/10 ring-1 ring-lilac-200 sm:p-5"
        >
          {error && (
            <div className="py-8 text-center">
              <p className="font-bold text-rose-700">{error}</p>
              <button onClick={() => void load()} className="mt-3 rounded-full bg-plum-800 px-4 py-1.5 text-sm font-bold text-white">
                Reintentar
              </button>
            </div>
          )}
          {!error && !data && <p className="py-10 text-center font-bold text-plum-700">Cargando la tabla…</p>}
          {!error && data && data.entries.length === 0 && (
            <p className="py-10 text-center font-bold text-plum-700">Todavía no hay participantes registrados.</p>
          )}
          {!error && data && data.entries.length > 0 && <Table entries={data.entries} />}
        </motion.div>
        {data && (
          <p className="mt-3 text-center text-xs font-semibold text-plum-600">
            {data.total} participante{data.total === 1 ? '' : 's'} · actualizado{' '}
            {new Date(data.generatedAt).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}
          </p>
        )}
      </div>
    </div>
  );
}

function Table({ entries }: { entries: LeaderboardEntry[] }) {
  return (
    <div>
      {/* Encabezado (pantallas medianas en adelante) */}
      <div className="hidden grid-cols-[3.5rem_1fr_4.5rem_4.5rem_5.5rem_6rem_5.5rem] items-center gap-2 px-3 pb-2 text-xs font-black uppercase tracking-wide text-plum-600 sm:grid">
        <span>#</span>
        <span>Participante</span>
        <span className="text-center">🔥 Racha</span>
        <span className="text-center">✅ Retos</span>
        <span className="text-center">⚠️ Perdidos</span>
        <span className="text-center">❤️ Vidas</span>
        <span className="text-center" title="Tiempo acumulado desde la apertura (00:01) de cada reto hasta enviar su evidencia">
          ⏱ Tiempo
        </span>
      </div>
      <ol className="space-y-2">
        {entries.map((e, i) => (
          <motion.li
            key={`${e.position}-${e.name}-${i}`}
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: Math.min(i, 20) * 0.03 }}
            className={[
              'grid grid-cols-[3rem_1fr] items-center gap-x-2 gap-y-1 rounded-2xl px-3 py-2.5 sm:grid-cols-[3.5rem_1fr_4.5rem_4.5rem_5.5rem_6rem_5.5rem]',
              PODIUM_BG[e.position] ?? 'bg-lilac-100/70',
              e.isMe ? 'outline outline-2 outline-offset-2 outline-magenta' : '',
            ].join(' ')}
          >
            <span className="row-span-2 text-center font-display text-xl text-plum-800 sm:row-span-1 sm:text-2xl">
              {MEDALS[e.position] ?? `#${e.position}`}
            </span>
            <span className="flex min-w-0 items-center gap-2">
              <Avatar name={e.name} color={e.avatarColor} size={34} />
              <span className="truncate font-extrabold text-plum-900">
                {e.name}
                {e.isMe && <span className="ml-1.5 rounded-full bg-magenta px-1.5 py-0.5 text-[10px] text-white">Tú</span>}
              </span>
            </span>
            {/* Móvil: métricas en una fila compacta */}
            <span className="col-start-2 flex flex-wrap gap-1.5 text-xs font-extrabold text-plum-900 sm:hidden">
              <Chip>🔥 {e.streak}</Chip>
              <Chip>✅ {e.completedDays}</Chip>
              <Chip>⚠️ {e.missedDays}</Chip>
              <Chip>
                ❤️ {e.lives}/{e.maxLives}
              </Chip>
              {e.completedDays > 0 && <Chip title={timeTitle(e)}>⏱ {formatDuration(e.totalCompletionSeconds)}</Chip>}
            </span>
            <Cell strong>{e.streak}</Cell>
            <Cell>{e.completedDays}</Cell>
            <Cell>{e.missedDays}</Cell>
            <span className="hidden text-center sm:block" aria-label={`${e.lives} de ${e.maxLives} vidas`}>
              {Array.from({ length: e.maxLives }, (_, k) => (
                <span key={k} className={k < e.lives ? '' : 'opacity-30 grayscale'}>
                  ❤️
                </span>
              ))}
            </span>
            <span className="hidden text-center sm:block" title={timeTitle(e)}>
              {e.completedDays > 0 ? (
                <>
                  <span className="block font-extrabold text-plum-900">{formatDuration(e.totalCompletionSeconds)}</span>
                  <span className="block text-[10px] font-bold text-plum-600">
                    ~{formatDuration(e.avgCompletionSeconds)} / reto
                  </span>
                </>
              ) : (
                <span className="font-bold text-plum-400">—</span>
              )}
            </span>
          </motion.li>
        ))}
      </ol>
    </div>
  );
}

function Cell({ children, strong }: { children: React.ReactNode; strong?: boolean }) {
  return (
    <span className={`hidden text-center sm:block ${strong ? 'font-display text-xl text-plum-800' : 'font-extrabold text-plum-900'}`}>
      {children}
    </span>
  );
}

function Chip({ children, title }: { children: React.ReactNode; title?: string }) {
  return (
    <span title={title} className="rounded-full bg-white/80 px-2 py-0.5">
      {children}
    </span>
  );
}

function timeTitle(e: LeaderboardEntry): string {
  if (!e.completedDays) return 'Aún no completó retos';
  const last = e.lastCompletedAt
    ? new Date(e.lastCompletedAt).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
    : '—';
  return `Tiempo acumulado desde la apertura (00:01) de cada reto: ${formatDuration(e.totalCompletionSeconds)} · promedio ${formatDuration(e.avgCompletionSeconds)} por reto · último reto: ${last}`;
}
