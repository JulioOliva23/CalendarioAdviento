import {
  AnimatePresence,
  motion,
  type TargetAndTransition,
  useAnimationControls,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  mascotLines,
  MOODS,
  POSES,
  TAP_POSES,
  lineText,
  type MascotContext,
  type MascotLine,
  type MascotState,
  type Pose,
  type Reaction,
} from './mascot.config';

interface Props {
  state: MascotState;
  /** Clases de tamaño (p. ej. "h-20 w-20 sm:h-24 sm:w-24"). */
  sizeClass?: string;
  className?: string;
  /** Muestra la burbuja de diálogo a un lado de Piri. */
  bubble?: 'right' | 'top' | false;
  /** Datos para personalizar las frases (nombre, racha, vidas…). */
  context?: MascotContext;
  /** Frase fija para la burbuja (si no, usa las de mascot.config). */
  message?: string;
  bubbleClassName?: string;
}

const TAP_MS = 1600;
const SPAM_CLICKS = 6;
const SPAM_WINDOW_MS = 2500;

let preloaded = false;
/** Descarga el resto de poses cuando el navegador está libre, para que los cambios sean instantáneos. */
function preloadPoses() {
  if (preloaded || typeof window === 'undefined') return;
  preloaded = true;
  const run = () => Object.values(POSES).forEach((src) => (new Image().src = src));
  if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 3000 });
  else setTimeout(run, 1500);
}

const REACTIONS: Record<Exclude<Reaction, 'none'>, { body: TargetAndTransition; shadow: TargetAndTransition }> = {
  jump: {
    body: {
      y: ['0%', '-26%', '0%', '-10%', '0%'],
      scaleX: [1, 0.92, 1.08, 0.97, 1],
      scaleY: [1, 1.1, 0.9, 1.04, 1],
      rotate: [0, -6, 4, -2, 0],
      transition: { duration: 0.9, times: [0, 0.3, 0.55, 0.75, 1], ease: 'easeOut' },
    },
    shadow: { scale: [1, 0.55, 1.1, 0.8, 1], opacity: [0.35, 0.15, 0.4, 0.25, 0.35], transition: { duration: 0.9, times: [0, 0.3, 0.55, 0.75, 1] } },
  },
  shake: {
    body: {
      x: ['0%', '-6%', '6%', '-5%', '5%', '-2%', '0%'],
      rotate: [0, -5, 5, -4, 4, -1, 0],
      transition: { duration: 0.7, ease: 'easeInOut' },
    },
    shadow: { scale: [1, 0.95, 1.05, 0.95, 1], transition: { duration: 0.7 } },
  },
  droop: {
    body: {
      y: ['-14%', '4%', '2%', '3%', '2%'],
      rotate: [0, -8, -5, -7, -5],
      scaleY: [1.04, 0.9, 0.95, 0.93, 0.95],
      transition: { duration: 1.4, times: [0, 0.35, 0.55, 0.75, 1], ease: 'easeOut' },
    },
    shadow: { scale: [0.7, 1.15, 1.08, 1.12, 1.1], transition: { duration: 1.4 } },
  },
};

/**
 * Piri, mascota animada estilo Duolingo:
 * - Siempre viva: respira, se balancea y su sombra acompaña el movimiento (CSS, muy ligero).
 * - Reacciona al cambiar de ánimo: salta al celebrar, tiembla o se encoge al perder vidas.
 * - Al tocarla salta, cambia de expresión un momento y dice otra frase.
 * - Inclinación 2.5D con brillo al pasar el cursor o el dedo.
 */
export function Mascot({
  state,
  sizeClass = 'h-16 w-16',
  className = '',
  bubble = false,
  context,
  message,
  bubbleClassName = '',
}: Props) {
  const mood = MOODS[state];
  const reduce = useReducedMotion();
  const body = useAnimationControls();
  const shadow = useAnimationControls();

  const lines = useMemo(() => mascotLines(state, context), [state, context]);
  const [lineIndex, setLineIndex] = useState(0);
  const [tapPose, setTapPose] = useState<Pose | null>(null);
  const tapTimer = useRef<number | undefined>(undefined);
  const clicks = useRef<number[]>([]);
  const [spamLine, setSpamLine] = useState<string | null>(null);

  // 2.5D: inclinación según la posición del puntero
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const rotateY = useSpring(useTransform(px, [-0.5, 0.5], [-16, 16]), { stiffness: 180, damping: 14 });
  const rotateX = useSpring(useTransform(py, [-0.5, 0.5], [14, -14]), { stiffness: 180, damping: 14 });
  const glowX = useTransform(px, [-0.5, 0.5], ['20%', '80%']);
  const glowY = useTransform(py, [-0.5, 0.5], ['15%', '85%']);
  const glow = useMotionTemplate`radial-gradient(circle at ${glowX} ${glowY}, rgba(255,255,255,0.55), rgba(255,255,255,0) 55%)`;
  const [hover, setHover] = useState(false);

  useEffect(preloadPoses, []);

  // Al cambiar de ánimo: vuelve a la primera frase y ejecuta su reacción.
  useEffect(() => {
    setLineIndex(0);
    setSpamLine(null);
    if (reduce || mood.reaction === 'none') return;
    void body.start(REACTIONS[mood.reaction].body);
    void shadow.start(REACTIONS[mood.reaction].shadow);
  }, [state, mood.reaction, reduce, body, shadow]);

  useEffect(() => () => window.clearTimeout(tapTimer.current), []);

  function handleTap() {
    const now = Date.now();
    clicks.current = [...clicks.current.filter((t) => now - t < SPAM_WINDOW_MS), now];
    const spam = clicks.current.length >= SPAM_CLICKS;

    const options = TAP_POSES[state];
    const pose = spam ? 'enojada' : options[Math.floor(Math.random() * options.length)];
    setTapPose(pose);
    window.clearTimeout(tapTimer.current);
    tapTimer.current = window.setTimeout(() => setTapPose(null), TAP_MS);

    if (spam) {
      clicks.current = [];
      setSpamLine('¡Bee-e-e! ¡Me haces cosquillas! 😤 Mejor ve a tu reto.');
    } else {
      setSpamLine(null);
      setLineIndex((i) => (i + 1) % lines.length);
    }
    if (!reduce) {
      const r = spam ? REACTIONS.shake : REACTIONS.jump;
      void body.start(r.body);
      void shadow.start(r.shadow);
    }
  }

  function handlePointer(e: React.PointerEvent<HTMLButtonElement>) {
    if (reduce) return;
    const rect = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - rect.left) / rect.width - 0.5);
    py.set((e.clientY - rect.top) / rect.height - 0.5);
  }

  function resetTilt() {
    px.set(0);
    py.set(0);
    setHover(false);
  }

  const src = POSES[tapPose ?? mood.pose];
  const line: MascotLine = spamLine ?? message ?? lines[lineIndex % lines.length];
  const text = lineText(line);

  const figure = (
    <button
      type="button"
      onClick={handleTap}
      onPointerMove={handlePointer}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={resetTilt}
      onPointerCancel={resetTilt}
      aria-label={`Piri, la ovejita: ${text}`}
      className={`piri relative shrink-0 cursor-pointer select-none rounded-full outline-none focus-visible:ring-4 focus-visible:ring-plum-600/50 ${sizeClass}`}
      style={{ perspective: 600, WebkitTapHighlightColor: 'transparent' }}
      data-mascot-state={state}
    >
      {/* Sombra dinámica */}
      <motion.span
        aria-hidden
        animate={shadow}
        initial={{ scale: 1, opacity: 0.35 }}
        className={`piri-shadow piri-shadow--${reduce ? 'none' : mood.loop}`}
      />
      <motion.span className="absolute inset-0 block" style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}>
        <motion.span className="absolute inset-0 block origin-bottom" animate={body}>
          <span className={`piri-sway piri-sway--${reduce ? 'none' : mood.loop}`}>
            <span className={`piri-breathe piri-breathe--${reduce ? 'none' : mood.loop}`}>
              <AnimatePresence initial={false} mode="popLayout">
                <motion.img
                  key={src}
                  src={src}
                  alt=""
                  draggable={false}
                  decoding="async"
                  initial={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.04 }}
                  transition={{ duration: 0.18 }}
                  className="absolute inset-0 h-full w-full object-contain drop-shadow-[0_6px_10px_rgba(61,26,92,0.25)]"
                />
              </AnimatePresence>
              {/* Brillo 2.5D recortado con la silueta de Piri */}
              <motion.span
                aria-hidden
                className="pointer-events-none absolute inset-0 transition-opacity duration-300"
                style={{
                  background: glow,
                  opacity: hover && !reduce ? 1 : 0,
                  WebkitMaskImage: `url(${src})`,
                  maskImage: `url(${src})`,
                  WebkitMaskSize: 'contain',
                  maskSize: 'contain',
                  WebkitMaskRepeat: 'no-repeat',
                  maskRepeat: 'no-repeat',
                  WebkitMaskPosition: 'center',
                  maskPosition: 'center',
                  mixBlendMode: 'soft-light',
                }}
              />
            </span>
          </span>
        </motion.span>
      </motion.span>
    </button>
  );

  if (!bubble) return <span className={`inline-flex ${className}`}>{figure}</span>;

  return (
    <div
      className={`flex ${bubble === 'top' ? 'flex-col-reverse items-center' : 'items-end'} gap-2 ${className}`}
    >
      {figure}
      <SpeechBubble side={bubble} line={line} className={bubbleClassName} />
    </div>
  );
}

function SpeechBubble({ side, line, className }: { side: 'right' | 'top'; line: MascotLine; className: string }) {
  const isQuote = typeof line !== 'string';
  return (
    <div className={`relative min-w-0 ${side === 'right' ? 'mb-3' : ''} ${className}`} aria-live="polite">
      <AnimatePresence mode="wait" initial={false}>
        <motion.p
          key={lineText(line)}
          initial={{ opacity: 0, scale: 0.85, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: -4 }}
          transition={{ type: 'spring', stiffness: 380, damping: 24 }}
          className={`relative whitespace-normal break-words rounded-2xl bg-white px-3.5 py-2 text-sm font-bold leading-snug text-plum-900 shadow-md ring-2 ring-lilac-200 ${side === 'right' ? 'origin-bottom-left' : 'origin-bottom'}`}
        >
          {isQuote ? (
            <>
              <span className="block font-semibold italic text-plum-900">«{line.quote}»</span>
              <span className="mt-1 block text-right text-xs font-extrabold not-italic text-magenta">— {line.author}</span>
            </>
          ) : (
            line
          )}
          {/* Colita de la burbuja */}
          <span
            aria-hidden
            className={`absolute h-3 w-3 rotate-45 bg-white ${side === 'right' ? '-left-1.5 bottom-3 border-b-2 border-l-2 border-lilac-200' : '-bottom-1.5 left-1/2 -ml-1.5 border-b-2 border-r-2 border-lilac-200'}`}
          />
        </motion.p>
      </AnimatePresence>
    </div>
  );
}
