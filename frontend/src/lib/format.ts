export const MONTH_DAY = (iso: string) =>
  new Date(iso).toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' });

export const DATE_TIME = (iso: string) =>
  new Date(iso).toLocaleString('es', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });

export const EVIDENCE_LABEL: Record<string, string> = {
  PHOTO: '📷 Foto',
  AUDIO: '🎙️ Audio',
  TEXT: '✍️ Texto',
};

export const AVATAR_COLORS = ['#7c3aed', '#c026d3', '#db2777', '#e11d48', '#ea580c', '#ca8a04', '#16a34a', '#0891b2', '#2563eb', '#475569'];

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');
}

/** Convierte un Date a valor de <input type="datetime-local"> en hora local. */
export function toLocalInput(date: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
