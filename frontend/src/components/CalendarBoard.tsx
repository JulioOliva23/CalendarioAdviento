import { motion } from 'framer-motion';
import type { CalendarState } from '../api/types';
import { DayImage } from './DayImage';
import { Mascot } from './Mascot';
import type { MascotContext, MascotState } from './mascot.config';
import { DayTile } from './DayTile';
import { Snowfall } from './Snowfall';
import { Title } from './Title';

interface Props {
  state: CalendarState;
  mascot: MascotState;
  mascotContext: MascotContext;
  onOpenDay: (day: number) => void;
  onClose: () => void;
}

/** Cuadrícula morada de 24 días (réplica de la referencia). */
export function CalendarBoard({ state, mascot, mascotContext, onOpenDay, onClose }: Props) {
  return (
    <motion.div
      className="snow-bg fixed inset-0 z-40 overflow-y-auto"
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.92 }}
      transition={{ type: 'spring', stiffness: 200, damping: 24 }}
      role="dialog"
      aria-modal="true"
      aria-label="Calendario de Adviento"
    >
      <Snowfall count={28} />
      <OutlineStar className="pointer-events-none absolute left-1 top-1/2 w-12 sm:left-6 sm:w-16" />
      <OutlineStar className="pointer-events-none absolute right-2 top-[38%] w-10 sm:right-10 sm:w-14" />
      <OutlineStar className="pointer-events-none absolute bottom-6 left-1/3 w-10" />

      <div className="relative mx-auto max-w-xl px-4 pb-10 pt-8">
        <button
          onClick={onClose}
          className="absolute left-4 top-4 z-10 rounded-full bg-white/80 px-3 py-1 text-sm font-extrabold text-plum-800 shadow hover:bg-white"
        >
          ← Volver al árbol
        </button>
        <div className="pt-6">
          <Title />
        </div>
        <Mascot
          state={mascot}
          context={mascotContext}
          bubble="right"
          sizeClass="h-16 w-16 sm:h-20 sm:w-20"
          className="mt-3"
          bubbleClassName="flex-1"
        />

        <div className="mt-3 bg-white/75 p-4 shadow-[0_6px_30px_rgba(91,42,134,0.12)] sm:p-6">
          <div className="grid grid-cols-5 gap-x-3 gap-y-6 pt-3 sm:gap-x-5 sm:gap-y-8">
            {state.days.map((d, i) => (
              <DayTile key={d.day} day={d} index={i} onOpen={onOpenDay} />
            ))}
            {/* Ventana final decorativa: se ilumina al completar los 24 retos */}
            <div
              className={`relative flex aspect-square items-center justify-center rounded-[3px] text-center text-[10px] font-extrabold leading-tight sm:text-xs ${state.starLit ? 'bg-gold text-plum-900 shadow-[0_0_24px_rgba(243,195,75,0.9)]' : 'bg-lilac-300 text-plum-800/70'}`}
              aria-label={state.starLit ? '¡Feliz Navidad!' : 'Completa los 24 retos'}
            >
              <DayImage
                icon="/days/25.png"
                day={25}
                fallback={state.starLit ? '🌟' : '☆'}
                className={`absolute inset-[8%] bottom-[24%] text-3xl transition duration-500 sm:text-4xl ${state.starLit ? 'drop-shadow-[0_2px_4px_rgba(91,42,134,0.45)]' : 'opacity-55 grayscale-[60%]'}`}
              />
              <span className="absolute inset-x-0 bottom-[5%]">¡Feliz Navidad!</span>
            </div>
          </div>
        </div>

        <ul className="mt-5 flex flex-wrap justify-center gap-2 text-xs font-bold text-plum-800">
          <Legend className="bg-lilac-200">🔒 Bloqueado</Legend>
          <Legend className="bg-lilac-300 ring-2 ring-gold">Disponible</Legend>
          <Legend className="bg-lilac-200 ring-2 ring-ember">! Sin resolver</Legend>
          <Legend className="bg-gradient-to-br from-[#f9a8e0] to-[#a21caf] shadow-[0_0_6px_#f472d0]">✅ A tiempo</Legend>
          <Legend className="bg-[#a9c2e8] ring-2 ring-[#8eaad3]">⏰ Atrasado</Legend>
          <Legend className="bg-[#2c7f43]">🍃 Perdido</Legend>
        </ul>
      </div>
    </motion.div>
  );
}

function Legend({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-1.5 rounded-full bg-white/80 px-2.5 py-1">
      <span className={`h-3 w-3 rounded-sm ${className}`} />
      {children}
    </li>
  );
}

function OutlineStar({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <path
        d="M50 6 L62 38 L96 38 L68 58 L79 92 L50 71 L21 92 L32 58 L4 38 L38 38 Z"
        fill="white"
        fillOpacity="0.55"
        stroke="#b9a0d4"
        strokeWidth="4"
        strokeLinejoin="round"
      />
    </svg>
  );
}
