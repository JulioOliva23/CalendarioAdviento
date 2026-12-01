import type { CalendarState } from '../api/types';

/**
 * Piri, la ovejita mascota del Calendario de Adviento.
 * Las imágenes viven en `frontend/public/mascot/` y se generan con `scripts/build-mascot.py`
 * a partir de `AI-CONTEXT/piri`. Para cambiar una expresión basta con editar POSES / MOODS.
 */
export const POSES = {
  feliz: '/mascot/feliz.webp',
  emocionada: '/mascot/emocionada.webp',
  emocion: '/mascot/emocion.webp',
  racha: '/mascot/racha.webp',
  guino: '/mascot/guino.webp',
  enPaz: '/mascot/en_paz.webp',
  enamorada: '/mascot/enamorada.webp',
  risa: '/mascot/risa.webp',
  sorprendida: '/mascot/sorprendida.webp',
  confundida: '/mascot/confundida.webp',
  nerviosa: '/mascot/nerviosa.webp',
  triste: '/mascot/triste.webp',
  llorando: '/mascot/llorando.webp',
  dormida: '/mascot/dormida.webp',
  enojada: '/mascot/enojada.webp',
} as const;

export type Pose = keyof typeof POSES;

/** Estados de ánimo de Piri según lo que pasa en la app. */
export type MascotState =
  | 'idle' // normal, tranquila
  | 'happy' // hay un reto disponible: motiva a abrirlo
  | 'welcoming' // bienvenida o señala algo pendiente
  | 'celebrating' // acaba de enviar un reto
  | 'streak' // racha destacada / semana completa
  | 'love' // completó los 24 días
  | 'worried' // le queda 1 vida
  | 'sad' // perdió una vida
  | 'crying' // 0 vidas / racha en 0
  | 'sleeping'; // no hay nada que hacer hasta la próxima apertura

/** Animación continua (CSS) y reacción al entrar en el estado (framer-motion). */
export type IdleLoop = 'breathe' | 'hop' | 'slow' | 'sleep';
export type Reaction = 'none' | 'jump' | 'shake' | 'droop';

export const MOODS: Record<MascotState, { pose: Pose; loop: IdleLoop; reaction: Reaction }> = {
  idle: { pose: 'feliz', loop: 'breathe', reaction: 'none' },
  happy: { pose: 'emocionada', loop: 'breathe', reaction: 'jump' },
  welcoming: { pose: 'guino', loop: 'breathe', reaction: 'jump' },
  celebrating: { pose: 'emocion', loop: 'hop', reaction: 'jump' },
  streak: { pose: 'racha', loop: 'hop', reaction: 'jump' },
  love: { pose: 'enamorada', loop: 'hop', reaction: 'jump' },
  worried: { pose: 'nerviosa', loop: 'slow', reaction: 'shake' },
  sad: { pose: 'triste', loop: 'slow', reaction: 'shake' },
  crying: { pose: 'llorando', loop: 'slow', reaction: 'droop' },
  sleeping: { pose: 'dormida', loop: 'sleep', reaction: 'none' },
};

/** Poses que Piri pone un momento cuando la tocan (según su ánimo). */
export const TAP_POSES: Record<MascotState, Pose[]> = {
  idle: ['risa', 'guino', 'sorprendida', 'enamorada'],
  happy: ['emocion', 'risa', 'guino'],
  welcoming: ['feliz', 'risa', 'enamorada'],
  celebrating: ['risa', 'emocionada', 'enamorada'],
  streak: ['emocion', 'risa', 'emocionada'],
  love: ['emocion', 'risa', 'enPaz'],
  worried: ['confundida', 'feliz', 'guino'],
  sad: ['enPaz', 'feliz', 'confundida'],
  crying: ['triste', 'enPaz', 'feliz'],
  sleeping: ['sorprendida', 'confundida', 'dormida'],
};

export interface MascotContext {
  name?: string;
  streak?: number;
  lives?: number;
  lightsOn?: number;
  /** Día que se puede abrir ahora mismo. */
  availableDay?: number | null;
  /** Día perdido que aún se puede completar. */
  missedDay?: number | null;
}

const first = (name?: string) => name?.trim().split(/\s+/)[0] ?? '';
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Frases de Piri. Al tocarla avanza a la siguiente. */
export function mascotLines(mood: MascotState, ctx: MascotContext = {}): string[] {
  const name = first(ctx.name);
  const hi = name ? `, ${name}` : '';
  const streak = ctx.streak ?? 0;
  const lives = ctx.lives ?? 3;
  const lights = ctx.lightsOn ?? 0;

  switch (mood) {
    case 'happy':
      return [
        ctx.availableDay ? `¡El día ${ctx.availableDay} ya está abierto${hi}! ¿Vamos por tu reto? ✨` : `¡Hay un reto esperándote${hi}!`,
        streak > 0 ? `Llevas ${plural(streak, 'día', 'días')} de racha. ¡No la sueltes! 🔥` : '¡Hoy puede empezar tu racha! 🔥',
        'Lee el versículo con calma y luego ve al reto. 📖',
        `Ya van ${plural(lights, 'luz encendida', 'luces encendidas')} en el árbol. 🎄`,
        '¡Bee-e-e! Toca el adorno que brilla para abrir el día. 🐑',
      ];
    case 'welcoming':
      return ctx.missedDay
        ? [
            `Psst${hi}… el día ${ctx.missedDay} quedó pendiente, ¡pero aún puedes completarlo! 😉`,
            'Completar días atrasados mantiene tu árbol iluminado. 💡',
            '¡Yo te acompaño, paso a pasito! 🐑',
          ]
        : [
            `¡Hola${hi}! Soy Piri y te acompañaré estos 24 días de Adviento. 🐑`,
            'Cada día a las 00:01 se abre una ventana nueva. 🕛',
            'Entra con tu correo y tu racha te seguirá en cualquier dispositivo. ✉️',
            '¡Prepara el corazón: Jesús viene! ✨',
          ];
    case 'celebrating':
      return [
        streak > 1 ? `¡${streak} días seguidos! ¡Eres una lucecita imparable! 🔥` : '¡Primera luz encendida! ¡Así se empieza! 🔥',
        '¡Bee-e-e-e! ¡Qué alegría! 🎉',
        '¡Una luz más en el árbol! Cada reto acerca la Navidad. 🎄',
      ];
    case 'streak':
      return [
        `¡Racha de ${plural(streak, 'día', 'días')}! ¡Piri está orgullosa! 🕯️`,
        '¡Una semana completa encendida! El árbol brilla más alto. ✨',
        '¡Sigue así y llegaremos juntos a la estrella! ⭐',
      ];
    case 'love':
      return [
        '¡Completaste los 24 días! ¡La estrella brilla por ti! 🌟',
        'Gracias por caminar este Adviento conmigo. ❤️',
        '¡Feliz Navidad! Jesús nació para ti. 👶✨',
      ];
    case 'worried':
      return [
        `Ojo${hi}: te queda ${plural(lives, 'vida', 'vidas')}. ¡Cuidemos tu racha! 😬`,
        'Un reto al día y no perderás más vidas. 💪',
        ctx.availableDay ? `El día ${ctx.availableDay} ya está listo. ¡Vamos! 🐑` : 'Mañana a las 00:01 se abre el siguiente día. ⏰',
      ];
    case 'sad':
      return [
        streak > 0
          ? `Perdimos una vida… pero tu racha de ${plural(streak, 'día', 'días')} sigue en pie. ¡Ánimo! 💜`
          : `Perdimos una vida… ¡pero aún te ${lives === 1 ? 'queda 1' : `quedan ${lives}`}! ¡Ánimo! 💜`,
        'Un día difícil no borra todo lo que avanzaste. 🌱',
        'Puedes completar el día perdido cuando quieras. 😉',
      ];
    case 'crying':
      return [
        'Nos quedamos sin vidas… pero siempre se puede volver a empezar. 💜',
        'Pulsa «Nueva racha» y recuperamos las 3 vidas. ❤️❤️❤️',
        'Dios nos da nuevas oportunidades cada mañana. 🌅',
      ];
    case 'sleeping':
      return lights > 0
        ? [
            'Zzz… ya cumpliste por hoy. El siguiente día se abre a las 00:01. 🌙',
            `Zzz… ${plural(lights, 'luz', 'luces')} encendidas… qué bonito brilla el árbol… ✨`,
            'Shhh… Piri está soñando con la Navidad. 💤',
          ]
        : [
            'Zzz… despiértame el 1 de diciembre a las 00:01, cuando se abra el primer día. 🕯️',
            'Shhh… Piri está soñando con la Navidad. 💤',
            'Zzz… mientras tanto, prepara el corazón. ✨',
          ];
    case 'idle':
    default:
      return [
        `¡Hola${hi}! Aquí estoy contigo este Adviento. 🐑`,
        streak > 0 ? `Tu racha va en ${streak}. 🔥` : '¡Hoy es un buen día para empezar! ✨',
        '¿Sabías que «Adviento» significa «venida»? Preparamos el corazón para Jesús. 💜',
      ];
  }
}

/** Ánimo de Piri en la pantalla principal, según el estado del calendario. */
export function moodFromCalendar(state: CalendarState): { mood: MascotState; ctx: MascotContext } {
  const available = state.days.find((d) => d.status === 'AVAILABLE');
  const missed = state.days.find((d) => d.status === 'MISSED' && d.canOpen);
  const { participant } = state;
  const ctx: MascotContext = {
    name: participant.name,
    streak: participant.streak,
    lives: participant.lives,
    lightsOn: state.lights.on,
    availableDay: available?.day ?? null,
    missedDay: missed?.day ?? null,
  };
  let mood: MascotState;
  if (state.starLit) mood = 'love';
  else if (participant.lives === 0) mood = 'crying';
  else if (participant.lives === 1) mood = 'worried';
  else if (available) mood = 'happy';
  else if (missed) mood = 'welcoming';
  else mood = 'sleeping';
  return { mood, ctx };
}
