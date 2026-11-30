import { motion } from 'framer-motion';
import { useMemo } from 'react';
import type { CalendarState, DaySummary } from '../../api/types';

interface Props {
  state: CalendarState;
  flashDay: number | null;
  onOpenDay: (day: number) => void;
  onOpenCalendar: () => void;
}

/** Posiciones de los 24 adornos, de abajo (1) hacia arriba (24). */
const ORNAMENTS: [number, number][] = [
  [380, 538], [460, 546], [540, 546], [620, 538],
  [420, 490], [500, 496], [580, 490],
  [400, 424], [467, 430], [533, 430], [600, 424],
  [435, 382], [500, 388], [565, 382],
  [430, 328], [477, 334], [523, 334], [570, 328],
  [455, 290], [500, 296], [545, 290],
  [472, 238], [528, 238],
  [500, 196],
];

/** Alturas del árbol: [ápice y, base y, media anchura de la base]. */
const TIERS = [
  { apex: 330, base: 565, half: 195 }, // semana 1
  { apex: 250, base: 445, half: 152 }, // semana 2
  { apex: 170, base: 345, half: 112 }, // semana 3
  { apex: 120, base: 252, half: 72 }, // final
];

const ORNAMENT_STYLE: Record<DaySummary['status'], { fill: string; stroke: string; text: string }> = {
  LOCKED: { fill: '#9ca3af', stroke: '#6b7280', text: '#f3f4f6' },
  AVAILABLE: { fill: '#b02fc0', stroke: '#fde68a', text: '#ffffff' },
  MISSED: { fill: '#f08a3c', stroke: '#9a4a12', text: '#ffffff' },
  COMPLETED: { fill: '#f3c34b', stroke: '#c8901c', text: '#5b2a86' },
};

function tierPath({ apex, base, half }: (typeof TIERS)[number]) {
  return `M500 ${apex} C ${500 - half * 0.35} ${apex + (base - apex) * 0.45}, ${500 - half * 0.8} ${base - 30}, ${500 - half} ${base}
          Q 500 ${base + 22} ${500 + half} ${base}
          C ${500 + half * 0.8} ${base - 30}, ${500 + half * 0.35} ${apex + (base - apex) * 0.45}, 500 ${apex} Z`;
}

export function Scene({ state, flashDay, onOpenDay, onOpenCalendar }: Props) {
  const litTiers = [state.weeks[0]?.lit, state.weeks[1]?.lit, state.weeks[2]?.lit, state.starLit];

  const gifts = useMemo(() => {
    const colors = ['#b02fc0', '#5b2a86', '#d8344a', '#f3c34b', '#3f8a4a', '#2563eb', '#ea580c', '#b9a0d4'];
    return Array.from({ length: 32 }, (_, i) => {
      const left = i < 16;
      const k = left ? i : i - 16;
      const row = Math.floor(k / 8);
      const col = k % 8;
      const x = left ? 300 + col * 22 - row * 10 : 545 + col * 22 + row * 10;
      const y = 588 + row * 20 + (col % 2) * 4;
      const size = 16 + ((i * 7) % 3) * 4;
      return { x, y, size, color: colors[i % colors.length], ribbon: colors[(i + 3) % colors.length] };
    });
  }, []);

  return (
    <div className="relative mx-auto w-full max-w-5xl px-2">
      <svg viewBox="0 0 1000 700" className="w-full drop-shadow-xl" role="img" aria-label="Árbol de Navidad con 24 adornos">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2a1240" />
            <stop offset="45%" stopColor="#6b3a9a" />
            <stop offset="75%" stopColor="#e58fb1" />
            <stop offset="100%" stopColor="#f8c98a" />
          </linearGradient>
          <radialGradient id="sun" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0%" stopColor="#fff6d0" />
            <stop offset="60%" stopColor="#ffd27a" />
            <stop offset="100%" stopColor="#ffb35c" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="treeGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#3f9a52" />
            <stop offset="100%" stopColor="#1f6a35" />
          </linearGradient>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="4" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <clipPath id="sceneClip">
            <rect width="1000" height="700" rx="28" />
          </clipPath>
        </defs>

        <g clipPath="url(#sceneClip)">
          {/* Cielo y amanecer */}
          <rect width="1000" height="700" fill="url(#sky)" />
          {Array.from({ length: 40 }, (_, i) => (
            <circle
              key={i}
              className="twinkle"
              style={{ animationDelay: `${(i * 0.37) % 2.4}s` }}
              cx={(i * 137) % 1000}
              cy={(i * 53) % 220}
              r={i % 3 === 0 ? 1.8 : 1.1}
              fill="#fff"
            />
          ))}
          <circle cx="760" cy="430" r="140" fill="url(#sun)" />
          <circle cx="760" cy="430" r="52" fill="#ffe7a3" opacity="0.9" />

          {/* Nubes */}
          <g className="cloud" opacity="0.85">
            <Cloud x={150} y={120} s={1} />
            <Cloud x={820} y={90} s={0.8} />
          </g>
          <g className="cloud" style={{ animationDuration: '26s' }} opacity="0.6">
            <Cloud x={420} y={70} s={0.6} />
          </g>

          {/* Cordilleras */}
          <path d="M0 470 L90 400 L170 440 L260 360 L360 430 L450 380 L560 440 L660 370 L760 430 L860 360 L1000 440 L1000 700 L0 700Z" fill="#8a5fb4" opacity="0.7" />
          <path d="M0 520 L120 450 L230 500 L330 440 L430 510 L600 460 L720 520 L840 450 L1000 510 L1000 700 L0 700Z" fill="#5d3a86" opacity="0.85" />
          {/* Montaña del árbol */}
          <path d="M0 700 L0 610 Q200 560 380 575 Q500 555 620 575 Q800 560 1000 610 L1000 700Z" fill="#eef2f7" />
          <path d="M0 700 L0 640 Q250 600 500 615 Q750 600 1000 640 L1000 700Z" fill="#dfe6ef" />

          {/* Pinos */}
          {[60, 110, 165, 840, 895, 950].map((x, i) => (
            <Pine key={x} x={x} y={600 + (i % 3) * 14} s={0.75 + (i % 3) * 0.15} />
          ))}

          {/* Tronco y árbol */}
          <rect x="482" y="560" width="36" height="42" rx="4" fill="#6b3f1f" />
          {TIERS.map((t, i) => (
            <path key={i} d={tierPath(t)} fill="url(#treeGrad)" stroke="#185a2b" strokeWidth="3" />
          ))}

          {/* Luces por altura (se encienden al completar la semana) */}
          {TIERS.map((t, tier) => {
            const y = t.base - 14;
            const n = tier === 3 ? 5 : 9;
            return (
              <g key={tier} filter={litTiers[tier] ? 'url(#glow)' : undefined}>
                <path
                  d={`M${500 - t.half * 0.85} ${y} Q500 ${y + 16} ${500 + t.half * 0.85} ${y}`}
                  stroke="#14532d"
                  strokeWidth="1.5"
                  fill="none"
                />
                {Array.from({ length: n }, (_, k) => {
                  const f = (k + 0.5) / n;
                  const x = 500 - t.half * 0.85 + f * t.half * 1.7;
                  const yy = y + 16 * 4 * f * (1 - f) * 0.5;
                  return (
                    <circle
                      key={k}
                      cx={x}
                      cy={yy}
                      r="4"
                      className={litTiers[tier] ? 'twinkle' : undefined}
                      style={{ animationDelay: `${k * 0.2}s` }}
                      fill={litTiers[tier] ? ['#fde047', '#f472b6', '#93c5fd', '#fdba74'][k % 4] : '#475569'}
                    />
                  );
                })}
              </g>
            );
          })}

          {/* Estrella */}
          <motion.path
            d="M500 70 L512 102 L546 103 L519 123 L529 156 L500 137 L471 156 L481 123 L454 103 L488 102 Z"
            fill={state.starLit ? '#fde047' : '#a1a1aa'}
            stroke={state.starLit ? '#f59e0b' : '#71717a'}
            strokeWidth="3"
            filter={state.starLit ? 'url(#glow)' : undefined}
            animate={state.starLit ? { scale: [1, 1.12, 1], rotate: [0, 4, 0] } : {}}
            transition={{ duration: 2, repeat: Infinity }}
            style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
          />

          {/* Adornos (1 abajo, 24 arriba) */}
          {state.days.map((d, i) => {
            const [x, y] = ORNAMENTS[i];
            const st = ORNAMENT_STYLE[d.status];
            return (
              <g
                key={d.day}
                role="button"
                tabIndex={0}
                aria-label={`Adorno del día ${d.day}`}
                onClick={() => onOpenDay(d.day)}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onOpenDay(d.day)}
                className="cursor-pointer outline-none"
              >
                <line x1={x} y1={y - 22} x2={x} y2={y - 16} stroke="#a8a29e" strokeWidth="2" />
                <g className={d.status === 'AVAILABLE' ? 'ornament-available' : undefined}>
                  <circle
                    cx={x}
                    cy={y}
                    r="16"
                    fill={st.fill}
                    stroke={st.stroke}
                    strokeWidth="3"
                    filter={d.status === 'COMPLETED' || d.status === 'AVAILABLE' ? 'url(#glow)' : undefined}
                  />
                  <text x={x} y={y + 5} textAnchor="middle" fontSize="14" fontWeight="900" fill={st.text} fontFamily="Nunito, sans-serif">
                    {d.status === 'COMPLETED' ? '✓' : d.day}
                  </text>
                </g>
                {flashDay === d.day && (
                  <motion.circle
                    cx={x}
                    cy={y}
                    fill="none"
                    stroke="#fde047"
                    strokeWidth="4"
                    initial={{ r: 16, opacity: 1 }}
                    animate={{ r: 70, opacity: 0 }}
                    transition={{ duration: 1.1, repeat: 2 }}
                  />
                )}
              </g>
            );
          })}

          {/* Regalos */}
          {gifts.map((g, i) => (
            <g key={i}>
              <rect x={g.x} y={g.y} width={g.size} height={g.size} rx="2" fill={g.color} stroke="#00000022" />
              <rect x={g.x + g.size / 2 - 2} y={g.y} width="4" height={g.size} fill={g.ribbon} />
              <rect x={g.x} y={g.y + g.size / 2 - 2} width={g.size} height="4" fill={g.ribbon} />
            </g>
          ))}

          {/* Fogata */}
          <Campfire x={190} y={655} />

          {/* Animales */}
          <text x="660" y="672" fontSize="34">🐄</text>
          <text x="610" y="682" fontSize="26">🐑</text>
          <text x="300" y="684" fontSize="26">🐑</text>
          <text x="720" y="684" fontSize="24">🐑</text>

          {/* Pesebre: abre el calendario */}
          <g
            role="button"
            tabIndex={0}
            aria-label="Abrir el Calendario de Adviento Exodista"
            onClick={onOpenCalendar}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onOpenCalendar()}
            className="cursor-pointer outline-none [&:hover_.manger-glow]:opacity-100"
          >
            <ellipse className="manger-glow transition-opacity" cx="860" cy="640" rx="110" ry="60" fill="#fde68a" opacity="0.35" filter="url(#glow)" />
            <path d="M770 600 L860 545 L950 600 Z" fill="#7a4a24" stroke="#4a2c14" strokeWidth="3" />
            <rect x="782" y="598" width="156" height="72" fill="#a0673a" stroke="#4a2c14" strokeWidth="3" />
            <rect x="805" y="615" width="110" height="55" fill="#3b2414" />
            <path d="M830 660 L890 660 L880 645 L840 645 Z" fill="#d9a441" />
            <text x="860" y="652" fontSize="20" textAnchor="middle">👶</text>
            <circle cx="860" cy="540" r="7" fill="#fde047" filter="url(#glow)" />
            {/* Letrero */}
            <rect x="770" y="485" width="180" height="46" rx="8" fill="#5b2a86" stroke="#f3c34b" strokeWidth="3" />
            <text x="860" y="503" textAnchor="middle" fontSize="12" fill="#fff" fontFamily="'Patua One', serif">Calendario de Adviento</text>
            <text x="860" y="521" textAnchor="middle" fontSize="14" fill="#f3c34b" fontFamily="'Patua One', serif">Exodista</text>
            <line x1="800" y1="531" x2="800" y2="545" stroke="#4a2c14" strokeWidth="3" />
            <line x1="920" y1="531" x2="920" y2="545" stroke="#4a2c14" strokeWidth="3" />
          </g>
        </g>
      </svg>
      <p className="mt-2 text-center text-xs font-bold text-plum-700">
        Toca un adorno o el pesebre para abrir el calendario.
      </p>
    </div>
  );
}

function Cloud({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="#fff">
      <ellipse cx="0" cy="0" rx="60" ry="20" />
      <ellipse cx="-25" cy="-12" rx="30" ry="20" />
      <ellipse cx="20" cy="-16" rx="34" ry="24" />
    </g>
  );
}

function Pine({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-4" y="0" width="8" height="14" fill="#5b3a1f" />
      <path d="M0 -70 L28 0 L-28 0Z" fill="#2f6f44" />
      <path d="M0 -70 L14 -36 Q0 -30 -14 -36Z" fill="#fff" opacity="0.8" />
    </g>
  );
}

function Campfire({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="0" cy="8" rx="60" ry="14" fill="#f59e0b" opacity="0.25" />
      <rect x="-34" y="-2" width="68" height="10" rx="5" fill="#6b3f1f" transform="rotate(12)" />
      <rect x="-34" y="-2" width="68" height="10" rx="5" fill="#7c4a26" transform="rotate(-12)" />
      <path className="flame" d="M0 -60 C 18 -30, 26 -12, 0 4 C -26 -12, -18 -30, 0 -60Z" fill="#f97316" />
      <path className="flame" style={{ animationDelay: '0.2s' }} d="M0 -42 C 12 -22, 16 -10, 0 2 C -16 -10, -12 -22, 0 -42Z" fill="#fbbf24" />
      <path className="flame" style={{ animationDelay: '0.1s' }} d="M0 -24 C 6 -14, 8 -6, 0 2 C -8 -6, -6 -14, 0 -24Z" fill="#fef3c7" />
      {[-12, -4, 6, 14].map((dx, i) => (
        <circle
          key={i}
          className="spark"
          style={{ animationDelay: `${i * 0.45}s`, ['--dx' as string]: `${dx}px` }}
          cx={dx / 2}
          cy="-40"
          r="2"
          fill="#fde047"
        />
      ))}
    </g>
  );
}
