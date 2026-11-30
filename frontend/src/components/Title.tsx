/** Título de la referencia con la corona de Adviento. */
export function Title({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`relative text-center ${compact ? 'pt-12' : 'pt-14 sm:pt-16'}`}>
      <AdventWreath className={`absolute right-0 top-0 ${compact ? 'w-20' : 'w-24 sm:w-28'}`} />
      <h1 className={`font-display leading-[1.05] drop-shadow-[0_2px_0_rgba(255,255,255,0.9)] ${compact ? 'text-3xl sm:text-4xl' : 'text-4xl sm:text-5xl'}`}>
        <span className="block text-plum-800">Calendario de</span>
        <span className="title-gradient block">Adviento Exodista</span>
      </h1>
    </div>
  );
}

function AdventWreath({ className }: { className?: string }) {
  const candles = [
    { x: 22, h: 34, c: '#8b3fb5' },
    { x: 42, h: 42, c: '#a05ac9' },
    { x: 62, h: 38, c: '#e9a7d8' },
    { x: 82, h: 46, c: '#8b3fb5' },
  ];
  return (
    <svg viewBox="0 0 104 80" className={className} aria-hidden>
      {candles.map((k) => (
        <g key={k.x}>
          <rect x={k.x - 5} y={66 - k.h} width="10" height={k.h} rx="2" fill={k.c} />
          <ellipse className="flame" cx={k.x} cy={60 - k.h} rx="3" ry="6" fill="#ffd36b" />
        </g>
      ))}
      <path d="M4 68 q20 -12 48 -6 q28 -6 48 6 q-22 12 -48 8 q-26 4 -48 -8z" fill="#3f8a4a" />
      <path d="M10 68 q14 -6 30 -2 M60 66 q16 -4 32 2" stroke="#2c6b37" strokeWidth="3" fill="none" />
      <circle cx="30" cy="70" r="2.5" fill="#d8344a" />
      <circle cx="72" cy="71" r="2.5" fill="#d8344a" />
      <circle cx="52" cy="73" r="2.5" fill="#d8344a" />
    </svg>
  );
}
