import confetti from 'canvas-confetti';
import { animate, motion, useMotionValue, useTransform } from 'framer-motion';
import { useEffect, useState } from 'react';
import type { SubmitResult } from '../api/types';
import { Mascot } from './Mascot';
import { peekNextQuoteOffset, saveQuoteOffset } from './mascot.config';

const WEEK_TEXT: Record<string, string> = {
  week1: '¡Semana 1 completa! Se encendió la primera altura del árbol.',
  week2: '¡Semana 2 completa! Se encendió la segunda altura del árbol.',
  week3: '¡Semana 3 completa! Se encendió la tercera altura del árbol.',
};

export function Celebration({ result, onClose }: { result: SubmitResult; onClose: () => void }) {
  const { events } = result;
  // Un reto atrasado no suma racha: el contador no sube.
  const late = events.onTime === false;
  const count = useMotionValue(late ? events.streak : Math.max(0, events.streak - 1));
  const rounded = useTransform(count, (v) => Math.round(v));
  // Cada reto completado avanza a la siguiente cita de los santos.
  // (se calcula sin efectos secundarios y se guarda en un efecto idempotente).
  const [quoteOffset] = useState(peekNextQuoteOffset);
  useEffect(() => saveQuoteOffset(quoteOffset), [quoteOffset]);

  useEffect(() => {
    const controls = animate(count, events.streak, { duration: 1.2, delay: 0.3, ease: 'easeOut' });
    const colors = ['#5b2a86', '#b02fc0', '#f3c34b', '#ffffff', '#b9a0d4'];
    confetti({ particleCount: 140, spread: 90, origin: { y: 0.6 }, colors, zIndex: 70 });
    const t = window.setTimeout(
      () => confetti({ particleCount: events.allCompleted ? 260 : 80, spread: 140, origin: { y: 0.4 }, colors, zIndex: 70 }),
      400,
    );
    return () => {
      controls.stop();
      window.clearTimeout(t);
    };
  }, [count, events.streak, events.allCompleted]);

  return (
    <Overlay onClose={onClose}>
      <Mascot
        state={events.allCompleted ? 'love' : events.weekLit || events.streak >= 3 ? 'streak' : 'celebrating'}
        context={{ streak: events.streak, lightsOn: events.lightsOn, quoteOffset }}
        bubble="top"
        sizeClass="h-28 w-28"
        className="mx-auto"
      />
      <p className="mt-2 font-display text-3xl text-plum-800">
        {events.allCompleted ? '¡Completaste el Adviento!' : late ? '¡Reto recuperado!' : '¡Luz encendida!'}
      </p>
      <p className="mt-1 font-semibold text-plum-700">Día {result.day.day} completado · {events.lightsOn}/24 luces</p>
      <div className="mx-auto mt-4 flex w-40 items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-orange-400 to-rose-500 py-3 text-white shadow-lg">
        <span className="text-3xl">🔥</span>
        <motion.span className="font-display text-4xl">{rounded}</motion.span>
      </div>
      <p className="mt-1 text-xs font-bold uppercase tracking-wider text-plum-600">Racha</p>
      {late && (
        <p className="mt-3 rounded-xl bg-[#d4e2f6] px-3 py-2 text-sm font-bold text-[#3d4f7a]">
          ⏰ Lo entregaste después de su día: queda guardado y su esfera cambia de color, pero no suma a tu racha.
        </p>
      )}
      {events.weekLit && <p className="mt-3 rounded-xl bg-gold/30 px-3 py-2 text-sm font-bold text-plum-900">{WEEK_TEXT[events.weekLit]}</p>}
      {events.allCompleted && (
        <p className="mt-3 rounded-xl bg-gold/30 px-3 py-2 text-sm font-bold text-plum-900">🌟 ¡La estrella del árbol está encendida!</p>
      )}
      <button onClick={onClose} className="mt-5 rounded-full bg-plum-800 px-6 py-2 font-display text-white shadow hover:bg-plum-700">
        Seguir
      </button>
    </Overlay>
  );
}

export function LifeAlert({ livesLost, streakReset, missedDays, lives, onClose }: {
  livesLost: number;
  streakReset: boolean;
  missedDays: number[];
  lives: number;
  onClose: () => void;
}) {
  return (
    <Overlay onClose={onClose}>
      <Mascot
        state={lives === 0 || streakReset ? 'crying' : 'sad'}
        context={{ lives }}
        bubble="top"
        sizeClass="h-28 w-28"
        className="mx-auto"
      />
      <p className="mt-2 font-display text-2xl text-plum-800">
        {streakReset ? '¡Tu racha volvió a 0!' : livesLost > 0 ? `Perdiste ${livesLost === 1 ? 'una vida' : `${livesLost} vidas`}` : 'Días sin reto'}
      </p>
      <p className="mt-2 font-semibold text-plum-700">
        {missedDays.length === 1 ? `El día ${missedDays[0]} pasó sin reto.` : `Los días ${missedDays.join(', ')} pasaron sin reto.`}{' '}
        {streakReset ? 'Te quedaste sin vidas. Usa «Nueva racha» para recuperar las 3 vidas.' : livesLost > 0 ? 'Tu racha se mantiene.' : ''}
      </p>
      <p className="mt-3 text-2xl" aria-label={`${lives} de 3 vidas`}>
        {Array.from({ length: 3 }, (_, i) => (
          <span key={i} className={`mx-0.5 inline-block ${i < lives ? '' : 'opacity-30 grayscale'}`}>
            ❤️
          </span>
        ))}
      </p>
      <p className="mt-2 text-sm font-semibold text-plum-600">Puedes completar un día perdido después.</p>
      <button onClick={onClose} className="mt-5 rounded-full bg-plum-800 px-6 py-2 font-display text-white shadow hover:bg-plum-700">
        Entendido
      </button>
    </Overlay>
  );
}

function Overlay({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <motion.div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-plum-950/55 p-4 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        role="alertdialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        initial={{ scale: 0.6, y: 40 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.7, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 18 }}
        className="w-full max-w-sm rounded-[28px] bg-gradient-to-b from-white to-lilac-100 p-6 text-center shadow-2xl ring-4 ring-lilac-300"
      >
        {children}
      </motion.div>
    </motion.div>
  );
}
