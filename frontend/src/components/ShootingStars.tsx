import { useEffect, useState } from 'react';

/** Lanza `count` estrellas fugaces cada vez que cambia `trigger`. */
export function ShootingStars({ trigger, count = 5 }: { trigger: number; count?: number }) {
  const [stars, setStars] = useState<{ id: string; top: number; delay: number }[]>([]);

  useEffect(() => {
    if (!trigger) return;
    const batch = Array.from({ length: count }, (_, i) => ({
      id: `${trigger}-${i}`,
      top: 3 + Math.random() * 30,
      delay: i * 0.35 + Math.random() * 0.2,
    }));
    setStars(batch);
    const t = window.setTimeout(() => setStars([]), count * 400 + 2000);
    return () => window.clearTimeout(t);
  }, [trigger, count]);

  return (
    <div className="pointer-events-none fixed inset-0 z-30 overflow-hidden" aria-hidden>
      {stars.map((s) => (
        <span key={s.id} className="shooting-star" style={{ top: `${s.top}%`, right: '-160px', animationDelay: `${s.delay}s` }} />
      ))}
    </div>
  );
}
