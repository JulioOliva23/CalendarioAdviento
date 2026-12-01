import { motion } from 'framer-motion';
import type { CalendarState } from '../api/types';
import { Avatar } from './Avatar';
import { Mascot } from './Mascot';
import type { MascotState } from './mascot.config';

interface Props {
  state: CalendarState;
  mascot: MascotState;
  onSwitchUser: () => void;
  onOpenCalendar: () => void;
  onOpenRanking: () => void;
  onNewStreak: () => void;
}

const MARKERS = [
  { label: 'Semana 1', at: 7 },
  { label: 'Semana 2', at: 14 },
  { label: 'Semana 3', at: 21 },
  { label: 'Final', at: 24 },
];

export function Header({ state, mascot, onSwitchUser, onOpenCalendar, onOpenRanking, onNewStreak }: Props) {
  const { participant, lights } = state;
  const pct = (lights.on / lights.total) * 100;

  return (
    <header className="relative z-20 mx-auto w-full max-w-5xl px-4 pt-4">
      <div className="rounded-3xl bg-white/85 p-4 shadow-lg shadow-plum-900/10 ring-1 ring-lilac-200 backdrop-blur">
        <div className="flex flex-wrap items-center gap-3">
          <Avatar name={participant.name} color={participant.avatarColor} size={46} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-xl text-plum-800 sm:text-2xl">Hola, {participant.name}</p>
            <button onClick={onSwitchUser} className="text-xs font-bold text-plum-600 underline-offset-2 hover:underline">
              Cerrar sesión / cambiar de usuario
            </button>
            {participant.email && <p className="truncate text-[11px] font-semibold text-plum-500">{participant.email}</p>}
          </div>

          <div className="flex items-center gap-2 text-sm font-extrabold sm:gap-3">
            <Stat title="Racha">
              <span aria-hidden>🔥</span>
              <motion.span key={participant.streak} initial={{ scale: 1.8, color: '#ea580c' }} animate={{ scale: 1, color: '#3d1a5c' }}>
                {participant.streak}
              </motion.span>
            </Stat>
            <Stat title={`Vidas ${participant.lives}/${participant.maxLives}`}>
              <span className="tracking-tighter" aria-hidden>
                {Array.from({ length: participant.maxLives }, (_, i) => (
                  <motion.span
                    key={i}
                    animate={{ opacity: i < participant.lives ? 1 : 0.3, scale: i < participant.lives ? 1 : 0.8 }}
                    className={`inline-block ${i < participant.lives ? '' : 'grayscale'}`}
                  >
                    ❤️
                  </motion.span>
                ))}
              </span>
              <span>
                {participant.lives}/{participant.maxLives}
              </span>
            </Stat>
            <Stat title="Luces encendidas">
              <span aria-hidden>💡</span>
              {lights.on}/{lights.total}
            </Stat>
          </div>
          <Mascot state={mascot} size={52} />
        </div>

        <div className="mt-4">
          <div className="relative h-3 rounded-full bg-lilac-100 ring-1 ring-lilac-200">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-plum-700 via-magenta to-gold"
              initial={false}
              animate={{ width: `${pct}%` }}
              transition={{ type: 'spring', stiffness: 80, damping: 18 }}
            />
            {MARKERS.map((m) => (
              <span
                key={m.at}
                className={`absolute top-1/2 h-4 w-1 -translate-y-1/2 rounded ${lights.on >= m.at ? 'bg-gold-dark' : 'bg-lilac-400'}`}
                style={{ left: `calc(${(m.at / lights.total) * 100}% - 2px)` }}
              />
            ))}
          </div>
          <div className="relative mt-1 h-4 text-[11px] font-bold text-plum-700">
            {MARKERS.map((m) => (
              <span
                key={m.at}
                className="absolute -translate-x-full whitespace-nowrap"
                style={{ left: `${(m.at / lights.total) * 100}%` }}
              >
                {lights.on >= m.at ? '✨ ' : ''}
                {m.label}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-end gap-2">
          {participant.lives === 0 && (
            <button
              onClick={onNewStreak}
              className="rounded-full bg-rose-500 px-4 py-1.5 text-sm font-extrabold text-white shadow hover:bg-rose-600"
            >
              ❤️ Nueva racha
            </button>
          )}
          <button
            onClick={onOpenRanking}
            className="rounded-full bg-gold px-4 py-1.5 text-sm font-extrabold text-plum-900 shadow hover:brightness-105"
          >
            🏆 Tabla de Puntuaciones
          </button>
          <button
            onClick={onOpenCalendar}
            className="rounded-full bg-plum-800 px-4 py-1.5 text-sm font-extrabold text-white shadow hover:bg-plum-700"
          >
            📅 Abrir calendario
          </button>
        </div>
      </div>
    </header>
  );
}

function Stat({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <span title={title} aria-label={title} className="inline-flex items-center gap-1 rounded-full bg-lilac-100 px-2.5 py-1 text-plum-900 ring-1 ring-lilac-200">
      {children}
    </span>
  );
}
