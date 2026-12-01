import { motion } from 'framer-motion';
import type { DaySummary } from '../api/types';
import { DayImage } from './DayImage';

const STATUS_LABEL: Record<DaySummary['status'], string> = {
  LOCKED: 'bloqueado',
  AVAILABLE: 'disponible',
  MISSED: 'perdido',
  COMPLETED: 'completado',
};

export function DayTile({ day, onOpen, index }: { day: DaySummary; onOpen: (d: number) => void; index: number }) {
  const locked = day.status === 'LOCKED';
  const missed = day.status === 'MISSED';
  const done = day.status === 'COMPLETED';
  const available = day.status === 'AVAILABLE';

  return (
    <motion.button
      initial={{ opacity: 0, scale: 0.85, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ delay: index * 0.025, type: 'spring', stiffness: 260, damping: 20 }}
      whileHover={{ y: -3, scale: 1.03 }}
      whileTap={{ scale: 0.96 }}
      onClick={() => onOpen(day.day)}
      aria-label={`Día ${day.day}, ${STATUS_LABEL[day.status]}`}
      className={[
        'group relative aspect-square w-full rounded-[3px] shadow-[0_2px_0_rgba(91,42,134,0.15)] outline-none transition-colors focus-visible:ring-4 focus-visible:ring-plum-600',
        done ? 'bg-gradient-to-br from-[#f7e3a1] to-lilac-400 ring-[3px] ring-gold' : '',
        available ? 'bg-lilac-400 animate-pulse-glow ring-2 ring-gold' : '',
        missed ? 'bg-gradient-to-br from-[#f7b98a] to-lilac-400 ring-[3px] ring-ember' : '',
        locked ? 'bg-lilac-400' : '',
      ].join(' ')}
    >
      <span className="tile-number absolute z-10 -left-1.5 -top-3 text-3xl leading-none sm:-top-4 sm:text-4xl">{day.day}</span>
      <DayImage
        icon={day.icon}
        day={day.day}
        className={`absolute inset-[9%] text-4xl transition duration-300 sm:text-5xl ${locked ? 'opacity-55 grayscale-[75%]' : 'drop-shadow-[0_2px_2px_rgba(61,26,92,0.35)] group-hover:scale-105'}`}
      />
      {locked && <Badge className="bg-plum-900/80">🔒</Badge>}
      {done && <Badge className="bg-white">✅</Badge>}
      {missed && <Badge className="bg-ember text-white">!</Badge>}
    </motion.button>
  );
}

function Badge({ children, className }: { children: React.ReactNode; className: string }) {
  return (
    <span className={`absolute -bottom-1.5 -right-1.5 flex h-6 w-6 items-center justify-center rounded-full text-xs font-black shadow ring-2 ring-white ${className}`}>
      {children}
    </span>
  );
}
