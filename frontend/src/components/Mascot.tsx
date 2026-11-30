import { motion, type TargetAndTransition } from 'framer-motion';
import { MASCOT_ASSETS, type MascotState } from './mascot.config';

interface Props {
  state: MascotState;
  size?: number;
  className?: string;
}

const MOTION: Record<MascotState, TargetAndTransition> = {
  idle: { y: [0, -4, 0], transition: { duration: 3, repeat: Infinity } },
  celebrating: { y: [0, -14, 0], rotate: [0, -8, 8, 0], transition: { duration: 0.7, repeat: Infinity } },
  warning: { x: [0, -4, 4, -4, 0], transition: { duration: 0.6, repeat: Infinity, repeatDelay: 1.2 } },
};

/** Contenedor de la mascota con tres estados: idle, celebrating y warning. */
export function Mascot({ state, size = 64, className = '' }: Props) {
  const asset = MASCOT_ASSETS[state];
  return (
    <motion.div
      className={`inline-flex shrink-0 items-center justify-center ${className}`}
      style={{ width: size, height: size }}
      animate={MOTION[state]}
      data-mascot-state={state}
      aria-label={`Mascota (${state})`}
      role="img"
    >
      {asset ? (
        <img src={asset} alt="" className="h-full w-full object-contain" />
      ) : (
        <DefaultMascot state={state} />
      )}
    </motion.div>
  );
}

/** Estrellita por defecto; su cara cambia según el estado. */
function DefaultMascot({ state }: { state: MascotState }) {
  const body = state === 'warning' ? '#f6b35c' : '#f3c34b';
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full drop-shadow">
      <path
        d="M50 6 L62 36 L94 38 L69 58 L78 90 L50 72 L22 90 L31 58 L6 38 L38 36 Z"
        fill={body}
        stroke="#c8901c"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <circle cx="36" cy="58" r="5" fill="#f59aa8" opacity="0.7" />
      <circle cx="64" cy="58" r="5" fill="#f59aa8" opacity="0.7" />
      {state === 'celebrating' ? (
        <>
          <path d="M36 48 q5 -6 10 0" stroke="#3d1a5c" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M54 48 q5 -6 10 0" stroke="#3d1a5c" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M40 58 q10 12 20 0 z" fill="#3d1a5c" />
        </>
      ) : state === 'warning' ? (
        <>
          <circle cx="41" cy="48" r="3.5" fill="#3d1a5c" />
          <circle cx="59" cy="48" r="3.5" fill="#3d1a5c" />
          <path d="M42 64 q8 -7 16 0" stroke="#3d1a5c" strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M70 30 q4 8 0 10 q-4 -2 0 -10" fill="#7cc4f0" />
        </>
      ) : (
        <>
          <circle cx="41" cy="48" r="3.5" fill="#3d1a5c" />
          <circle cx="59" cy="48" r="3.5" fill="#3d1a5c" />
          <path d="M42 58 q8 7 16 0" stroke="#3d1a5c" strokeWidth="3" fill="none" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}
