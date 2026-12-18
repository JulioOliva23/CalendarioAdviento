/**
 * Límites de tamaño de las evidencias. El de audio se configura con MAX_AUDIO_SIZE_MB
 * (por defecto 5 MB; se acepta entre 0.5 y 20). Se lee de process.env, que ConfigModule
 * ya cargó desde .env cuando se usa.
 */
export const DEFAULT_MAX_AUDIO_SIZE_MB = 5;
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024; // la foto llega comprimida desde el cliente

const MB = 1024 * 1024;

export function maxAudioSizeMb(): number {
  const raw = Number(process.env.MAX_AUDIO_SIZE_MB);
  if (!Number.isFinite(raw) || raw <= 0) return DEFAULT_MAX_AUDIO_SIZE_MB;
  return Math.min(20, Math.max(0.5, raw));
}

export function maxAudioBytes(): number {
  return Math.floor(maxAudioSizeMb() * MB);
}

/**
 * Límite del body JSON: las evidencias viajan como data URL en Base64 (~33 % más grandes),
 * así que se deja margen para que Express no corte con 413 antes de que el servicio
 * responda con un mensaje claro.
 */
export function jsonBodyLimit(): string {
  const largest = Math.max(maxAudioBytes(), MAX_PHOTO_BYTES);
  return `${Math.ceil((largest * 1.4) / MB) + 1}mb`;
}

/** «5 MB», «2,5 MB». */
export function formatMb(mb: number): string {
  return `${Number.isInteger(mb) ? mb : mb.toFixed(1).replace('.', ',')} MB`;
}
