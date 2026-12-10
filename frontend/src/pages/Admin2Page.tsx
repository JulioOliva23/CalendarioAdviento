import { motion } from 'framer-motion';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { adminApi } from '../api/client';
import type {
  AdminAuditLog,
  AdminEditableDay,
  AdminLivesUpdate,
  AdminOverview,
  AdminParticipantRow,
  EvidenceType,
} from '../api/types';
import { Avatar } from '../components/Avatar';
import { DayImage } from '../components/DayImage';
import { ADMIN_SYNC_STORAGE } from '../lib/adminSync';
import { EVIDENCE_LABEL } from '../lib/format';
import { KEY_STORAGE, KeyForm } from './AdminPage';


const TIME_ZONE = 'America/La_Paz';
const MAX_LIVES = 3;

const TIME_STATUS: Record<AdminEditableDay['timeStatus'], [string, string]> = {
  past: ['Pasado', 'bg-plum-900/70 text-white'],
  today: ['Hoy / Activo', 'bg-gold text-plum-900'],
  future: ['Futuro', 'bg-lilac-200 text-plum-800'],
};

const fmtLaPaz = (iso: string) =>
  new Date(iso).toLocaleString('es-BO', {
    timeZone: TIME_ZONE,
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

const livesLabel = (p: Pick<AdminParticipantRow, 'lives'>) =>
  p.lives === 0 ? `0 / ${MAX_LIVES} - Racha perdida` : `${p.lives} / ${MAX_LIVES}${p.lives > MAX_LIVES ? ' (con extra)' : ''}`;

/** Avisa a otras pestañas abiertas del calendario (evento `storage`). */
function notifyCalendarTabs() {
  try {
    localStorage.setItem(ADMIN_SYNC_STORAGE, String(Date.now()));
  } catch {
    /* almacenamiento no disponible: el refresco periódico lo cubre */
  }
}

/** /admin2 — Centro de Control Avanzado: vidas y emergencias, editor de retos y auditoría. */
export function Admin2Page() {
  const [key, setKey] = useState<string | null>(() => sessionStorage.getItem(KEY_STORAGE));
  const logout = useCallback(() => {
    sessionStorage.removeItem(KEY_STORAGE);
    setKey(null);
  }, []);

  return (
    <div className="snow-bg min-h-screen px-3 pb-12 pt-6 sm:px-6">
      {key ? (
        <ControlCenter adminKey={key} onLogout={logout} />
      ) : (
        <KeyForm
          title="Centro de Control Avanzado"
          onValid={(k) => {
            sessionStorage.setItem(KEY_STORAGE, k);
            setKey(k);
          }}
        />
      )}
    </div>
  );
}

function ControlCenter({ adminKey, onLogout }: { adminKey: string; onLogout: () => void }) {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [days, setDays] = useState<AdminEditableDay[] | null>(null);
  const [logs, setLogs] = useState<AdminAuditLog[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [o, d, l] = await Promise.all([
        adminApi.overview(adminKey),
        adminApi.days(adminKey),
        adminApi.auditLogs(adminKey),
      ]);
      setOverview(o);
      setDays(d);
      setLogs(l);
      setError(null);
    } catch (e) {
      const err = e as Error & { status?: number };
      if (err.status === 401) onLogout();
      else setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [adminKey, onLogout]);

  useEffect(() => {
    void load();
  }, [load]);

  /** Tras cada cambio: recargar todo y avisar a las pestañas del calendario. */
  const afterChange = useCallback(async () => {
    notifyCalendarTabs();
    await load();
  }, [load]);

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-center gap-2">
        <a
          href="/admin"
          className="rounded-full bg-white/80 px-3 py-1.5 text-xs font-extrabold text-plum-700 shadow-sm ring-1 ring-lilac-200 hover:bg-white"
        >
          ← Panel Principal (/admin)
        </a>
        <h1 className="flex-1 font-display text-2xl text-plum-800 sm:text-3xl">⚙️ Centro de Control Avanzado</h1>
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
      {overview && (
        <p className="mt-1 text-xs font-bold text-plum-600">
          Hoy: {overview.today} ({overview.timeZone}) · {overview.totals.participants} participantes
        </p>
      )}
      {error && <p className="mt-4 rounded-xl bg-rose-50 px-4 py-2 font-bold text-rose-700">{error}</p>}
      {!overview && !error && <p className="mt-10 text-center font-bold text-plum-700">Cargando…</p>}

      {overview && <LivesModule adminKey={adminKey} participants={overview.participants} onChanged={afterChange} />}
      {days && <DayEditorModule adminKey={adminKey} days={days} onChanged={afterChange} />}
      {overview && <AuditModule logs={logs} />}
    </div>
  );
}

// ---------------------------------------------------------------- Módulo 1: vidas y emergencias

function LivesModule({
  adminKey,
  participants,
  onChanged,
}: {
  adminKey: string;
  participants: AdminParticipantRow[];
  onChanged: () => Promise<void>;
}) {
  const sorted = useMemo(() => [...participants].sort((a, b) => a.name.localeCompare(b.name, 'es')), [participants]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [alsoRestore, setAlsoRestore] = useState(false);
  const [streakInput, setStreakInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const selected = sorted.find((p) => p.id === selectedId) ?? null;

  async function run(label: string, fn: () => Promise<unknown>) {
    setBusy(true);
    setMessage(null);
    try {
      await fn();
      setMessage({ ok: true, text: label });
      await onChanged();
    } catch (e) {
      setMessage({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  const update = (label: string, body: AdminLivesUpdate) =>
    selected &&
    run(label, () =>
      adminApi.updateLives(adminKey, selected.id, { ...body, ...(alsoRestore ? { restoreLostSpheres: true } : {}) }),
    );

  return (
    <Section icon="❤️" title="Gestión de Vidas, Racha y Emergencias">
      <label className="block">
        <span className="text-sm font-extrabold text-plum-800">Participante</span>
        <select
          value={selectedId}
          onChange={(e) => {
            setSelectedId(e.target.value);
            setStreakInput('');
            setMessage(null);
          }}
          className="mt-1 w-full rounded-xl border-2 border-lilac-300 bg-white px-3 py-2 font-semibold text-plum-900 outline-none focus:border-plum-600"
        >
          <option value="">— Elige un participante —</option>
          {sorted.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} · 🔥 {p.streak} · ❤️ {livesLabel(p)}
              {p.lostSpheres ? ` · ${p.lostSpheres} esfera(s) perdida(s)` : ''}
            </option>
          ))}
        </select>
      </label>

      {selected && (
        <div className="mt-4 rounded-2xl bg-lilac-100/70 p-4 ring-1 ring-lilac-200">
          <div className="flex flex-wrap items-center gap-3">
            <Avatar name={selected.name} color={selected.avatarColor} />
            <div className="flex-1">
              <p className="font-display text-lg text-plum-900">{selected.name}</p>
              <p className="text-sm font-bold text-plum-700">
                🔥 Racha {selected.streak} · ❤️ {livesLabel(selected)} · 🍃 {selected.lostSpheres} esfera(s) perdida(s)
              </p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <ActionButton disabled={busy} onClick={() => update(`+1 vida a ${selected.name}`, { delta: 1 })}>
              +1 Vida
            </ActionButton>
            <ActionButton disabled={busy || selected.lives === 0} onClick={() => update(`-1 vida a ${selected.name}`, { delta: -1 })} tone="rose">
              -1 Vida
            </ActionButton>
            <ActionButton disabled={busy} onClick={() => update(`${selected.name} quedó con 3 vidas`, { lives: MAX_LIVES })} tone="emerald">
              Restaurar a 3 Vidas
            </ActionButton>
            <ActionButton
              disabled={busy}
              onClick={() => update(`+1 vida extra a ${selected.name}`, { delta: 1, allowBonus: true })}
              tone="gold"
            >
              +1 Vida Extra (sin tope)
            </ActionButton>
            <ActionButton
              disabled={busy || selected.lostSpheres === 0}
              onClick={() =>
                run(`Esferas de ${selected.name} descamufladas`, () =>
                  adminApi.updateLives(adminKey, selected.id, { restoreLostSpheres: true }),
                )
              }
              tone="green"
            >
              🍃 Descamuflar esferas perdidas ({selected.lostSpheres})
            </ActionButton>
          </div>
          <label className="mt-3 flex items-center gap-2 text-sm font-bold text-plum-800">
            <input
              type="checkbox"
              checked={alsoRestore}
              onChange={(e) => setAlsoRestore(e.target.checked)}
              className="h-4 w-4 accent-plum-700"
            />
            Al ajustar vidas, descamuflar también sus esferas perdidas
          </label>

          <div className="mt-4 border-t border-lilac-200 pt-4">
            <p className="text-sm font-extrabold text-plum-800">🔥 Racha</p>
            <div className="mt-2 flex flex-wrap gap-2 text-sm font-bold text-plum-800">
              <span className="rounded-full bg-white px-3 py-1 shadow-sm">
                Racha actual: <b>{selected.streak} día{selected.streak === 1 ? '' : 's'}</b>
              </span>
              <span className="rounded-full bg-white px-3 py-1 shadow-sm">
                Retos completados: <b>{selected.completedDays}</b> ({selected.onTimeDays} a tiempo)
              </span>
              <span className="rounded-full bg-white px-3 py-1 shadow-sm">Mejor racha: {selected.bestStreak}</span>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <input
                type="number"
                min={0}
                max={24}
                step={1}
                inputMode="numeric"
                placeholder={String(selected.streak)}
                value={streakInput}
                onChange={(e) => setStreakInput(e.target.value)}
                aria-label="Nueva racha (0 a 24)"
                className="input-admin !w-24 text-center"
              />
              <ActionButton
                disabled={busy || !/^\d+$/.test(streakInput) || Number(streakInput) > 24}
                tone="plum"
                onClick={() =>
                  run(`Racha de ${selected.name} fijada en ${Number(streakInput)}`, async () => {
                    await adminApi.setStreak(adminKey, selected.id, { streak: Number(streakInput) });
                    setStreakInput('');
                  })
                }
              >
                Fijar racha
              </ActionButton>
              <ActionButton
                disabled={busy}
                tone="gold"
                onClick={() =>
                  run(`Racha de ${selected.name} restaurada a ${selected.onTimeDays}`, () =>
                    adminApi.setStreak(adminKey, selected.id, { restoreFromCompleted: true }),
                  )
                }
              >
                ♻️ Restaurar racha según días completados ({selected.onTimeDays})
              </ActionButton>
            </div>
            <p className="mt-2 text-xs font-semibold text-plum-600">
              Sólo los retos entregados a tiempo suman racha. Si no le quedan vidas, recibe 1 para que la racha no vuelva a
              0 al abrir la app.
            </p>
          </div>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-lilac-200 pt-4">
        <ActionButton
          disabled={busy}
          tone="plum"
          onClick={() => {
            if (!window.confirm('¿Sumar +1 vida a TODOS los participantes? (nadie pasa de 3 vidas)')) return;
            void run('Se sumó +1 vida a todos los participantes', () => adminApi.bulkAddLife(adminKey));
          }}
        >
          🚨 +1 Vida a todos los participantes
        </ActionButton>
        <span className="text-xs font-semibold text-plum-600">Para contingencias generales. Pide confirmación.</span>
      </div>

      {message && (
        <p className={`mt-3 rounded-xl px-3 py-2 text-sm font-bold ${message.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
          {message.ok ? '✅ ' : '⚠️ '}
          {message.text}
        </p>
      )}
    </Section>
  );
}

// ---------------------------------------------------------------- Módulo 2: editor de retos

function DayEditorModule({
  adminKey,
  days,
  onChanged,
}: {
  adminKey: string;
  days: AdminEditableDay[];
  onChanged: () => Promise<void>;
}) {
  const todayDay = days.find((d) => d.timeStatus === 'today')?.day ?? 1;
  const [dayNumber, setDayNumber] = useState(todayDay);
  const current = days.find((d) => d.day === dayNumber) ?? days[0];
  const [form, setForm] = useState({ challenge: '', reference: '', passage: '', evidenceType: 'TEXT' as EvidenceType });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  // Al cambiar de día (o recargar los datos) el formulario toma el contenido guardado.
  useEffect(() => {
    if (!current) return;
    setForm({
      challenge: current.challenge,
      reference: current.reference,
      passage: current.passage,
      evidenceType: current.evidenceType,
    });
  }, [current]);

  const dirty =
    current &&
    (form.challenge.trim() !== current.challenge ||
      form.reference.trim() !== current.reference ||
      form.passage.trim() !== current.passage ||
      form.evidenceType !== current.evidenceType);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!current || !dirty) return;
    setSaving(true);
    setMessage(null);
    try {
      await adminApi.updateDay(adminKey, current.day, {
        challenge: form.challenge,
        reference: form.reference,
        passage: form.passage,
        evidenceType: form.evidenceType,
      });
      setMessage({ ok: true, text: `Día ${current.day} guardado. Las evidencias ya enviadas se mantienen intactas.` });
      await onChanged();
    } catch (err) {
      setMessage({ ok: false, text: (err as Error).message });
    } finally {
      setSaving(false);
    }
  }

  if (!current) return null;
  const [statusLabel, statusClass] = TIME_STATUS[current.timeStatus];

  return (
    <Section icon="📝" title="Editor de Retos Diarios (Días 1 al 24)">
      <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-12">
        {days.map((d) => (
          <button
            key={d.day}
            onClick={() => {
              setDayNumber(d.day);
              setMessage(null);
            }}
            title={`Día ${d.day} · ${TIME_STATUS[d.timeStatus][0]}${d.customizedByAdmin ? ' · editado' : ''}`}
            className={[
              'relative rounded-lg py-1.5 text-sm font-extrabold shadow-sm transition',
              d.day === dayNumber ? 'ring-2 ring-plum-700 ring-offset-1' : '',
              TIME_STATUS[d.timeStatus][1],
            ].join(' ')}
          >
            {d.day}
            {d.customizedByAdmin && <span className="absolute -right-1 -top-1 text-[10px]">✏️</span>}
          </button>
        ))}
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-[200px_1fr]">
        <div className="rounded-2xl bg-lilac-100/70 p-3 ring-1 ring-lilac-200">
          <div className="relative mx-auto aspect-square w-28">
            <DayImage icon={current.icon} day={current.day} className="absolute inset-0 text-5xl" />
          </div>
          <p className="mt-2 text-center font-display text-xl text-plum-900">Día {current.day}</p>
          <div className="mt-1 flex flex-wrap justify-center gap-1">
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${statusClass}`}>{statusLabel}</span>
            {current.customizedByAdmin && (
              <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-extrabold text-plum-700">✏️ Editado</span>
            )}
          </div>
          <p className="mt-2 text-center text-sm font-bold text-plum-700">📥 {current.evidenceCount} evidencia(s) recibida(s)</p>
          <div className="mt-3 rounded-xl bg-white/80 p-2 text-xs text-plum-800">
            <p className="font-extrabold">Vista previa actual</p>
            <p className="mt-1 font-bold">{current.reference}</p>
            <p className="mt-0.5 line-clamp-3 italic">{current.passage}</p>
            <p className="mt-1 line-clamp-4">🎯 {current.challenge}</p>
            <p className="mt-1 font-bold">{EVIDENCE_LABEL[current.evidenceType]}</p>
          </div>
        </div>

        <form onSubmit={save} className="space-y-3">
          <Field label="Consigna / Título del reto">
            <textarea
              value={form.challenge}
              onChange={(e) => setForm({ ...form, challenge: e.target.value })}
              rows={4}
              maxLength={1500}
              className="input-admin"
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-[180px_1fr]">
            <Field label="Cita bíblica">
              <input
                value={form.reference}
                onChange={(e) => setForm({ ...form, reference: e.target.value })}
                maxLength={120}
                className="input-admin"
              />
            </Field>
            <Field label="Pasaje / versículo">
              <textarea
                value={form.passage}
                onChange={(e) => setForm({ ...form, passage: e.target.value })}
                rows={3}
                maxLength={2000}
                className="input-admin"
              />
            </Field>
          </div>
          <Field label="Tipo de evidencia requerida">
            <div className="flex flex-wrap gap-2">
              {(['TEXT', 'PHOTO', 'AUDIO'] as EvidenceType[]).map((t) => (
                <label
                  key={t}
                  className={`cursor-pointer rounded-full px-3 py-1.5 text-sm font-extrabold ring-2 ${form.evidenceType === t ? 'bg-plum-800 text-white ring-plum-800' : 'bg-white text-plum-800 ring-lilac-300'}`}
                >
                  <input
                    type="radio"
                    name="evidenceType"
                    value={t}
                    checked={form.evidenceType === t}
                    onChange={() => setForm({ ...form, evidenceType: t })}
                    className="sr-only"
                  />
                  {EVIDENCE_LABEL[t]}
                </label>
              ))}
            </div>
          </Field>
          <p className="rounded-xl bg-gold/25 px-3 py-2 text-xs font-bold text-plum-900">
            ℹ️ Las evidencias ya enviadas ({current.evidenceCount}) se mantienen intactas, aunque cambies el tipo. Este día
            quedará protegido: los próximos despliegues no lo sobrescribirán.
          </p>
          <div className="flex items-center gap-3">
            <button
              disabled={saving || !dirty}
              className="rounded-2xl bg-gradient-to-r from-plum-800 to-magenta px-5 py-2.5 font-display text-white shadow-lg hover:brightness-110 disabled:opacity-50"
            >
              {saving ? 'Guardando…' : 'Guardar Cambios del Día'}
            </button>
            {!dirty && <span className="text-xs font-bold text-plum-600">Sin cambios</span>}
          </div>
          {message && (
            <p className={`rounded-xl px-3 py-2 text-sm font-bold ${message.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
              {message.ok ? '✅ ' : '⚠️ '}
              {message.text}
            </p>
          )}
        </form>
      </div>
    </Section>
  );
}

// ---------------------------------------------------------------- Módulo 3: auditoría

function AuditModule({ logs }: { logs: AdminAuditLog[] }) {
  return (
    <Section icon="🧾" title="Registro de Auditoría (últimos 40 cambios)">
      {logs.length === 0 ? (
        <p className="text-sm font-bold text-plum-600">Todavía no hay cambios registrados.</p>
      ) : (
        <ul className="divide-y divide-lilac-200">
          {logs.map((l) => (
            <li key={l.id} className="flex flex-col gap-0.5 py-2 sm:flex-row sm:gap-4">
              <time className="shrink-0 text-xs font-extrabold tabular-nums text-plum-600 sm:w-40" dateTime={l.createdAt}>
                {fmtLaPaz(l.createdAt)}
              </time>
              <div>
                <p className="text-sm font-bold text-plum-900">{l.action}</p>
                {l.details && <p className="text-xs font-semibold text-plum-600">{l.details}</p>}
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-2 text-[11px] font-semibold text-plum-500">Horas en {TIME_ZONE}.</p>
    </Section>
  );
}

// ---------------------------------------------------------------- piezas

function Section({ icon, title, children }: { icon: string; title: string; children: React.ReactNode }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-5 rounded-3xl bg-white/85 p-4 shadow-[0_6px_30px_rgba(91,42,134,0.10)] ring-1 ring-lilac-200 sm:p-6"
    >
      <h2 className="mb-3 font-display text-xl text-plum-800">
        {icon} {title}
      </h2>
      {children}
    </motion.section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-extrabold text-plum-800">{label}</span>
      {children}
    </label>
  );
}

const TONES = {
  plum: 'bg-plum-800 text-white hover:bg-plum-700',
  rose: 'bg-rose-600 text-white hover:bg-rose-500',
  emerald: 'bg-emerald-600 text-white hover:bg-emerald-500',
  gold: 'bg-gold text-plum-900 hover:brightness-105',
  green: 'bg-[#2c7f43] text-white hover:brightness-110',
  default: 'bg-magenta text-white hover:brightness-110',
};

function ActionButton({
  children,
  onClick,
  disabled,
  tone = 'default',
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  tone?: keyof typeof TONES;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`rounded-full px-4 py-2 text-sm font-extrabold shadow transition disabled:cursor-not-allowed disabled:opacity-45 ${TONES[tone]}`}
    >
      {children}
    </button>
  );
}
