import { motion } from 'framer-motion';
import type { DaySummary } from '../api/types';
import { DayImage } from './DayImage';

const STATUS_LABEL: Record<DaySummary['status'], string> = {
  LOCKED: 'bloqueado',
  AVAILABLE: 'disponible',
  MISSED: 'sin resolver',
  COMPLETED: 'completado',
};
const SPHERE_LABEL = { on_time: 'completado a tiempo', late: 'completado con atraso', lost: 'perdido, racha rota' };

export function DayTile({ day, onOpen, index }: { day: DaySummary; onOpen: (d: number) => void; index: number }) {
  const sphere = day.sphereState ?? 'pending';
  const locked = day.status === 'LOCKED';
  const available = day.status === 'AVAILABLE';
  const onTime = sphere === 'on_time';
  const late = sphere === 'late';
  const lost = sphere === 'lost';
  // Perdido pero aún con vidas: sigue «pendiente», con un borde de aviso.
  const missed = sphere === 'pending' && day.status === 'MISSED';

  return (
    <motion.button
      initial={{ opacity: 0, scale: 0.85, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ delay: index * 0.025, type: 'spring', stiffness: 260, damping: 20 }}
      whileHover={{ y: -3, scale: 1.03 }}
      whileTap={{ scale: 0.96 }}
      onClick={() => onOpen(day.day)}
      aria-label={`Día ${day.day}, ${sphere === 'pending' ? STATUS_LABEL[day.status] : SPHERE_LABEL[sphere]}`}
      className={[
        'group relative aspect-square w-full rounded-[3px] shadow-[0_2px_0_rgba(91,42,134,0.15)] outline-none transition-colors focus-visible:ring-4 focus-visible:ring-plum-600',
        onTime ? 'tile-on-time bg-gradient-to-br from-[#f9a8e0] via-[#e05cc8] to-[#a21caf] ring-[3px] ring-[#fbcfe8]' : '',
        late ? 'bg-gradient-to-br from-[#d4e2f6] to-[#a9c2e8] ring-[3px] ring-[#8eaad3]' : '',
        lost ? 'bg-gradient-to-br from-[#3f9a52] to-[#1f6a35] ring-[3px] ring-[#185a2b]' : '',
        available ? 'bg-lilac-300 animate-pulse-glow ring-2 ring-gold' : '',
        missed ? 'bg-lilac-200 ring-[3px] ring-ember' : '',
        locked ? 'bg-lilac-200' : '',
      ].join(' ')}
    >
      <span className="tile-number absolute z-10 -left-1.5 -top-3 text-3xl leading-none sm:-top-4 sm:text-4xl">{day.day}</span>
      <DayImage
        icon={day.icon}
        day={day.day}
        className={`absolute inset-[9%] text-4xl transition duration-300 sm:text-5xl ${locked ? 'opacity-55 grayscale-[75%]' : 'drop-shadow-[0_2px_2px_rgba(61,26,92,0.35)] group-hover:scale-105'}`}
      />
      {locked && <Badge className="bg-plum-900/80">🔒</Badge>}
      {onTime && <Badge className="bg-white">✅</Badge>}
      {late && <Badge className="bg-[#8eaad3] text-white">⏰</Badge>}
      {lost && <Badge className="bg-[#185a2b] text-white">🍃</Badge>}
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
