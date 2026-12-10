import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { adminApi, ApiError } from '../api/client';
import type { AdminDay, AdminOverview, AdminParticipantDetail, AdminParticipantRow } from '../api/types';
import { Avatar } from '../components/Avatar';
import { DayImage } from '../components/DayImage';
import { LinkifiedText } from '../components/LinkifiedText';
import { EVIDENCE_LABEL } from '../lib/format';

/** Compartida con /admin2 (misma pestaña): no se pide la clave dos veces. */
export const KEY_STORAGE = 'adviento.adminKey';

const STATUS: Record<AdminDay['status'], [string, string]> = {
  LOCKED: ['Bloqueado', 'bg-plum-900/80 text-white'],
  AVAILABLE: ['Disponible', 'bg-gold text-plum-900'],
  MISSED: ['Perdido', 'bg-ember text-white'],
  COMPLETED: ['Completado', 'bg-emerald-600 text-white'],
};

const fmt = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
    : '—';

/** Panel de administración en /admin: clave en sessionStorage, métricas, tabla y evidencias. */
export function AdminPage() {
  const [key, setKey] = useState<string | null>(() => sessionStorage.getItem(KEY_STORAGE));

  const logout = useCallback(() => {
    sessionStorage.removeItem(KEY_STORAGE);
    setKey(null);
  }, []);

  return (
    <div className="snow-bg min-h-screen px-3 pb-12 pt-6 sm:px-6">
      {key ? (
        <Dashboard adminKey={key} onLogout={logout} />
      ) : (
        <KeyForm
          onValid={(k) => {
            sessionStorage.setItem(KEY_STORAGE, k);
            setKey(k);
          }}
        />
      )}
    </div>
  );
}

export function KeyForm({ onValid, title = 'Panel de administración' }: { onValid: (key: string) => void; title?: string }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const k = value.trim();
    if (!k) return;
    setLoading(true);
    setError(null);
    try {
      await adminApi.check(k);
      onValid(k);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <motion.form
      onSubmit={submit}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto mt-16 max-w-sm rounded-3xl bg-white/90 p-6 shadow-xl shadow-plum-900/10 ring-1 ring-lilac-200"
    >
      <p className="text-center text-4xl">🔐</p>
      <h1 className="mt-2 text-center font-display text-2xl text-plum-800">{title}</h1>
      <p className="mt-1 text-center text-sm font-semibold text-plum-600">Calendario de Adviento Exodista</p>
      <label className="mt-5 block">
        <span className="text-sm font-extrabold text-plum-800">Clave de administrador</span>
        <input
          type="password"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          autoFocus
          autoComplete="current-password"
          className="mt-1 w-full rounded-xl border-2 border-lilac-300 bg-lilac-100/50 px-3 py-2 font-semibold outline-none focus:border-plum-600"
        />
      </label>
      {error && <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm font-bold text-rose-700">{error}</p>}
      <button
        disabled={loading || !value.trim()}
        className="mt-4 w-full rounded-2xl bg-gradient-to-r from-plum-800 to-magenta py-3 font-display text-lg text-white shadow-lg hover:brightness-110 disabled:opacity-60"
      >
        {loading ? 'Comprobando…' : 'Entrar'}
      </button>
      <a href="/" className="mt-3 block text-center text-sm font-bold text-plum-600 hover:underline">
        ← Volver al calendario
      </a>
    </motion.form>
  );
}

function Dashboard({ adminKey, onLogout }: { adminKey: string; onLogout: () => void }) {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<AdminParticipantRow | null>(null);
  const [toggling, setToggling] = useState<string | null>(null);
  const [livesBusy, setLivesBusy] = useState<string | null>(null);
  const [livesFlash, setLivesFlash] = useState<{ id: string; dir: 1 | -1; n: number } | null>(null);

  async function changeLives(p: AdminParticipantRow, delta: 1 | -1) {
    setLivesBusy(p.id);
    setError(null);
    try {
      const updated = await adminApi.changeLives(adminKey, p.id, delta);
      setData(
        (d) =>
          d && {
            ...d,
            participants: d.participants.map((x) => (x.id === p.id ? { ...x, lives: updated.lives } : x)),
          },
      );
      setLivesFlash((f) => ({ id: p.id, dir: delta, n: (f?.n ?? 0) + 1 }));
    } catch (e) {
      setError(`No se pudieron cambiar las vidas de ${p.name}: ${(e as Error).message}`);
    } finally {
      setLivesBusy(null);
    }
  }

  async function toggleSimulation(p: AdminParticipantRow) {
    setToggling(p.id);
    setError(null);
    try {
      const updated = await adminApi.setSimulation(adminKey, p.id, !p.canSimulate);
      setData((d) =>
        d && {
          ...d,
          participants: d.participants.map((x) => (x.id === p.id ? { ...x, canSimulate: updated.canSimulate } : x)),
        },
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setToggling(null);
    }
  }

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await adminApi.overview(adminKey));
    } catch (e) {
      if (e instanceof ApiError && (e.status === 401 || e.status === 503)) return onLogout();
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [adminKey, onLogout]);

  useEffect(() => {
    void load();
  }, [load]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!data) return [];
    return q
      ? data.participants.filter((p) => p.name.toLowerCase().includes(q) || p.email?.toLowerCase().includes(q))
      : data.participants;
  }, [data, query]);

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="flex-1 font-display text-2xl text-plum-800 sm:text-3xl">🎄 Panel de administración</h1>
        <a
          href="/admin2"
          className="rounded-full bg-white/70 px-3 py-1.5 text-xs font-extrabold text-plum-700 shadow-sm ring-1 ring-lilac-200 hover:bg-white"
        >
          ⚙️ Control Avanzado (/admin2)
        </a>
        <button
          onClick={() => void load()}
          disabled={loading}
          className="rounded-full bg-plum-800 px-3 py-1.5 text-sm font-extrabold text-white shadow hover:bg-plum-700 disabled:opacity-60"
        >
          {loading ? 'Actualizando…' : '↻ Actualizar'}
        </button>
        <button onClick={onLogout} className="rounded-full bg-white px-3 py-1.5 text-sm font-extrabold text-plum-800 shadow hover:bg-lilac-100">
          Salir
        </button>
      </div>
      {data && (
        <p className="mt-1 text-xs font-bold text-plum-600">
          Hoy: {data.today} ({data.timeZone}) · actualizado {fmt(data.generatedAt)}
        </p>
      )}

      {error && <p className="mt-4 rounded-xl bg-rose-50 px-4 py-2 font-bold text-rose-700">{error}</p>}
      {!data && !error && <p className="mt-10 text-center font-bold text-plum-700">Cargando…</p>}

      {data && (
        <>
          <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Card icon="👥" label="Total registrados" value={data.totals.participants} />
            <Card
              icon="✅"
              label="Retos completados hoy"
              value={data.totals.evidenceToday}
              hint={`${data.totals.activeToday} participante${data.totals.activeToday === 1 ? '' : 's'} activos hoy`}
            />
            <Card
              icon="🔥"
              label="Racha máxima"
              value={data.totals.maxStreak}
              hint={data.totals.maxStreakName ?? 'Aún sin rachas'}
            />
            <Card
              icon="📊"
              label="Racha promedio"
              value={data.totals.averageStreak}
              hint={`${data.totals.totalEvidence} evidencias en total`}
            />
          </div>

          <div className="mt-5 rounded-3xl bg-white/90 p-3 shadow-xl shadow-plum-900/10 ring-1 ring-lilac-200 sm:p-4">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por nombre o correo…"
              className="mb-3 w-full rounded-xl border-2 border-lilac-200 bg-lilac-100/40 px-3 py-2 text-sm font-semibold outline-none focus:border-plum-600"
            />
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-left text-sm">
                <thead>
                  <tr className="text-xs font-black uppercase tracking-wide text-plum-600">
                    <th className="px-2 py-2">#</th>
                    <th className="px-2 py-2">Nombre</th>
                    <th className="px-2 py-2">Correo</th>
                    <th className="px-2 py-2 text-center">🔥 Racha</th>
                    <th className="px-2 py-2 text-center">✅ Retos</th>
                    <th className="px-2 py-2 text-center">⚠️ Perdidos</th>
                    <th className="px-2 py-2 text-center">❤️ Vidas</th>
                    <th className="px-2 py-2">Último reto</th>
                    <th className="px-2 py-2 text-center">🕒 Simulación</th>
                    <th className="px-2 py-2" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((p) => (
                    <tr key={p.id} className="border-t border-lilac-100 font-semibold text-plum-900 hover:bg-lilac-100/50">
                      <td className="px-2 py-2 font-display text-plum-800">{p.position}</td>
                      <td className="px-2 py-2">
                        <span className="flex items-center gap-2">
                          <Avatar name={p.name} color={p.avatarColor} size={28} />
                          <span className="font-extrabold">{p.name}</span>
                        </span>
                      </td>
                      <td className="px-2 py-2">
                        {p.email ? (
                          <a href={`mailto:${p.email}`} className="text-plum-700 hover:underline">
                            {p.email}
                          </a>
                        ) : (
                          <span className="rounded-full bg-ember/20 px-2 py-0.5 text-xs font-bold text-[#9a4a12]">sin correo</span>
                        )}
                      </td>
                      <td className="px-2 py-2 text-center font-display text-lg text-plum-800">{p.streak}</td>
                      <td className="px-2 py-2 text-center">{p.completedDays}</td>
                      <td className="px-2 py-2 text-center">{p.missedDays}</td>
                      <td className="px-2 py-2 text-center">
                        <span className="inline-flex items-center gap-1">
                          <LivesButton
                            label={`Quitar una vida a ${p.name}`}
                            disabled={livesBusy === p.id || p.lives <= 0}
                            onClick={() => void changeLives(p, -1)}
                          >
                            −
                          </LivesButton>
                          <motion.span
                            key={livesFlash?.id === p.id ? livesFlash.n : 0}
                            initial={
                              livesFlash?.id === p.id
                                ? { scale: 1.5, color: livesFlash.dir > 0 ? '#16a34a' : '#e11d48' }
                                : false
                            }
                            animate={{ scale: 1, color: '#3d1a5c' }}
                            transition={{ duration: 0.6 }}
                            className="inline-block min-w-[2.6rem] font-extrabold tabular-nums"
                            aria-live="polite"
                          >
                            ❤️ {p.lives}/{p.maxLives}
                          </motion.span>
                          <LivesButton
                            label={`Dar una vida a ${p.name}`}
                            disabled={livesBusy === p.id || p.lives >= p.maxLives}
                            onClick={() => void changeLives(p, 1)}
                          >
                            +
                          </LivesButton>
                        </span>
                      </td>
                      <td className="px-2 py-2 text-xs">{fmt(p.lastCompletedAt)}</td>
                      <td className="px-2 py-2 text-center">
                        <button
                          role="switch"
                          aria-checked={p.canSimulate}
                          aria-label={`Simulación de fecha para ${p.name}`}
                          disabled={toggling === p.id}
                          onClick={() => void toggleSimulation(p)}
                          title={p.canSimulate ? 'Quitar simulación' : 'Activar simulación'}
                          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-1 py-0.5 text-xs font-extrabold disabled:opacity-50"
                        >
                          <span
                            className={`relative h-5 w-9 rounded-full transition-colors ${p.canSimulate ? 'bg-emerald-500' : 'bg-lilac-300'}`}
                          >
                            <span
                              className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${p.canSimulate ? 'left-[18px]' : 'left-0.5'}`}
                            />
                          </span>
                          <span className={p.canSimulate ? 'text-emerald-700' : 'text-plum-500'}>
                            {p.canSimulate ? 'Activada' : 'Desactivada'}
                          </span>
                        </button>
                      </td>
                      <td className="px-2 py-2 text-right">
                        <button
                          onClick={() => setSelected(p)}
                          className="whitespace-nowrap rounded-full bg-plum-800 px-3 py-1 text-xs font-extrabold text-white hover:bg-plum-700"
                        >
                          Ver evidencias
                        </button>
                      </td>
                    </tr>
                  ))}
                  {rows.length === 0 && (
                    <tr>
                      <td colSpan={10} className="px-2 py-8 text-center font-bold text-plum-600">
                        {data.participants.length ? 'Ningún participante coincide con la búsqueda.' : 'Aún no hay participantes.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <AnimatePresence>
        {selected && (
          <ParticipantModal
            key={selected.id}
            adminKey={adminKey}
            row={selected}
            onClose={() => setSelected(null)}
            onDeleted={() => {
              setSelected(null);
              void load();
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function LivesButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="flex h-6 w-6 items-center justify-center rounded-full bg-lilac-200 text-sm font-black leading-none text-plum-800 transition hover:bg-plum-800 hover:text-white active:scale-90 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-lilac-200 disabled:hover:text-plum-800"
    >
      {children}
    </button>
  );
}

function Card({ icon, label, value, hint }: { icon: string; label: string; value: number; hint?: string }) {
  return (
    <div className="rounded-2xl bg-white/90 p-4 shadow-lg shadow-plum-900/10 ring-1 ring-lilac-200">
      <p className="text-xs font-black uppercase tracking-wide text-plum-600">
        {icon} {label}
      </p>
      <p className="mt-1 font-display text-3xl text-plum-800">{value}</p>
      {hint && <p className="truncate text-xs font-bold text-plum-600">{hint}</p>}
    </div>
  );
}

function ParticipantModal({
  adminKey,
  row,
  onClose,
  onDeleted,
}: {
  adminKey: string;
  row: AdminParticipantRow;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const [detail, setDetail] = useState<AdminParticipantDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [onlyWithEvidence, setOnlyWithEvidence] = useState(true);

  useEffect(() => {
    adminApi.participant(adminKey, row.id).then(setDetail, (e: Error) => setError(e.message));
  }, [adminKey, row.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  async function remove() {
    if (!window.confirm(`¿Eliminar a ${row.name} y todo su avance? Esta acción no se puede deshacer.`)) return;
    try {
      await adminApi.remove(adminKey, row.id);
      onDeleted();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const days = detail?.days.filter((d) => !onlyWithEvidence || d.evidence || d.lifeLostAt || d.status === 'MISSED') ?? [];

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-plum-950/60 p-3 backdrop-blur-sm sm:items-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={`Evidencias de ${row.name}`}
        onClick={(e) => e.stopPropagation()}
        initial={{ y: 30, scale: 0.96 }}
        animate={{ y: 0, scale: 1 }}
        exit={{ y: 30, scale: 0.96 }}
        className="relative my-4 max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-[28px] bg-gradient-to-b from-lilac-200 to-lilac-100 p-4 shadow-2xl sm:p-6"
      >
        <button
          onClick={onClose}
          aria-label="Cerrar"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 font-black text-plum-800 shadow hover:bg-white"
        >
          ✕
        </button>
        <div className="flex items-center gap-3 pr-10">
          <Avatar name={row.name} color={row.avatarColor} size={48} />
          <div className="min-w-0">
            <p className="truncate font-display text-2xl text-plum-800">{row.name}</p>
            <p className="truncate text-sm font-bold text-plum-600">{row.email ?? 'sin correo registrado'}</p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2 text-xs font-extrabold text-plum-900">
          <Pill>🔥 Racha {row.streak}</Pill>
          <Pill>🏅 Mejor racha {row.bestStreak}</Pill>
          <Pill>✅ {row.completedDays} retos</Pill>
          <Pill>⚠️ {row.missedDays} perdidos</Pill>
          <Pill>
            ❤️ {row.lives}/{row.maxLives}
          </Pill>
          <Pill>📅 Registro {fmt(row.createdAt)}</Pill>
        </div>

        <label className="mt-4 flex items-center gap-2 text-sm font-bold text-plum-800">
          <input type="checkbox" checked={onlyWithEvidence} onChange={(e) => setOnlyWithEvidence(e.target.checked)} />
          Mostrar sólo días con evidencia o perdidos
        </label>

        {error && <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm font-bold text-rose-700">{error}</p>}
        {!detail && !error && <p className="py-10 text-center font-bold text-plum-700">Cargando evidencias…</p>}
        {detail && days.length === 0 && (
          <p className="py-8 text-center font-bold text-plum-600">Todavía no hay evidencias ni días perdidos.</p>
        )}

        <ul className="mt-3 space-y-3">
          {days.map((d) => (
            <li key={d.day} className="rounded-2xl bg-white/85 p-3 shadow-sm">
              <div className="flex items-start gap-3">
                <span className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-md bg-lilac-400">
                  <DayImage icon={d.icon} day={d.day} className="absolute inset-1 text-2xl" />
                  <span className="tile-number absolute -left-1 -top-2 z-10 text-xl">{d.day}</span>
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-plum-800">Día {d.day}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${STATUS[d.status][1]}`}>
                      {STATUS[d.status][0]}
                    </span>
                    {d.expectedEvidence && (
                      <span className="rounded-full bg-lilac-200 px-2 py-0.5 text-[11px] font-extrabold text-plum-800">
                        {EVIDENCE_LABEL[d.expectedEvidence]}
                      </span>
                    )}
                    {d.lifeLostAt && (
                      <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-extrabold text-rose-700">
                        💔 vida perdida {fmt(d.lifeLostAt)}
                      </span>
                    )}
                  </div>
                  {d.challenge && (
                    <p className="mt-1 text-xs font-semibold text-plum-700">
                      <LinkifiedText text={d.challenge} />
                    </p>
                  )}
                  <p className="mt-0.5 text-[11px] font-bold text-plum-500">
                    Leído: {fmt(d.verseReadAt)} · Enviado: {fmt(d.completedAt)}
                  </p>
                </div>
              </div>
              {d.evidence && (
                <div className="mt-2 rounded-xl bg-lilac-100/70 p-2">
                  {d.evidence.type === 'TEXT' && (
                    <p className="whitespace-pre-wrap text-sm font-semibold text-plum-900">{d.evidence.text}</p>
                  )}
                  {d.evidence.type === 'PHOTO' && d.evidence.dataUrl && (
                    <img
                      src={d.evidence.dataUrl}
                      alt={`Foto del día ${d.day}`}
                      loading="lazy"
                      className="max-h-96 w-full rounded-lg object-contain"
                    />
                  )}
                  {d.evidence.type === 'AUDIO' && d.evidence.dataUrl && (
                    <audio src={d.evidence.dataUrl} controls preload="none" className="w-full" />
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>

        <div className="mt-5 flex justify-end border-t border-lilac-300 pt-4">
          <button onClick={remove} className="rounded-full px-3 py-1.5 text-xs font-extrabold text-rose-700 hover:bg-rose-50">
            🗑 Eliminar participante
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

function Pill({ children }: { children: React.ReactNode }) {
  return <span className="rounded-full bg-white/80 px-2.5 py-1">{children}</span>;
}
