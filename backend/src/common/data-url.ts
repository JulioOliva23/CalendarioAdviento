/**
 * Lectura tolerante de data URLs de evidencias. Los navegadores móviles generan variantes:
 *  - iPhone/Safari: `audio/mp4;codecs=mp4a.40.2`, `audio/x-m4a`, a veces `video/mp4` o tipo vacío.
 *  - Android/Chrome: `audio/webm;codecs=opus`, `audio/ogg`, `audio/3gpp`, `audio/aac`.
 * Se aceptan cualquier parámetro entre el MIME y `;base64,` y espacios/saltos en el Base64,
 * y el MIME se normaliza a uno reproducible (sin parámetros).
 */

export interface ParsedDataUrl {
  /** MIME declarado, en minúsculas y sin parámetros ('' si venía vacío). */
  mime: string;
  data: Buffer;
}

/** Devuelve null si no es un data URL en Base64 válido. */
export function parseDataUrl(dataUrl: string): ParsedDataUrl | null {
  const comma = dataUrl.indexOf(',');
  if (!dataUrl.startsWith('data:') || comma < 0) return null;
  const header = dataUrl.slice(5, comma);
  const parts = header.split(';').map((p) => p.trim());
  if (parts[parts.length - 1]?.toLowerCase() !== 'base64') return null;
  const base64 = dataUrl.slice(comma + 1).replace(/\s+/g, '');
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(base64)) return null;
  return { mime: (parts[0] ?? '').toLowerCase(), data: Buffer.from(base64, 'base64') };
}

const AUDIO_ALIASES: Record<string, string> = {
  'audio/mp4': 'audio/mp4',
  'audio/x-m4a': 'audio/mp4',
  'audio/m4a': 'audio/mp4',
  'audio/mp4a-latm': 'audio/mp4',
  'video/mp4': 'audio/mp4', // Safari a veces etiqueta así la grabación de sólo audio
  'video/quicktime': 'audio/mp4',
  'audio/aac': 'audio/aac',
  'audio/x-aac': 'audio/aac',
  'audio/mpeg': 'audio/mpeg',
  'audio/mp3': 'audio/mpeg',
  'audio/x-mp3': 'audio/mpeg',
  'audio/mpeg3': 'audio/mpeg',
  'audio/ogg': 'audio/ogg',
  'audio/opus': 'audio/ogg',
  'audio/wav': 'audio/wav',
  'audio/x-wav': 'audio/wav',
  'audio/wave': 'audio/wav',
  'audio/vnd.wave': 'audio/wav',
  'audio/webm': 'audio/webm',
  'video/webm': 'audio/webm',
  'audio/3gpp': 'audio/3gpp',
  'video/3gpp': 'audio/3gpp',
  'audio/3gpp2': 'audio/3gpp',
  'audio/amr': 'audio/amr',
  'audio/flac': 'audio/flac',
  'audio/x-flac': 'audio/flac',
};

/** Detecta el formato de audio por sus primeros bytes («magic numbers»). */
export function sniffAudioMime(data: Buffer): string | null {
  if (data.length < 12) return null;
  const ascii = (start: number, end: number) => data.subarray(start, end).toString('latin1');
  if (ascii(4, 8) === 'ftyp') return ascii(8, 11) === '3gp' ? 'audio/3gpp' : 'audio/mp4';
  if (data[0] === 0x1a && data[1] === 0x45 && data[2] === 0xdf && data[3] === 0xa3) return 'audio/webm';
  if (ascii(0, 4) === 'OggS') return 'audio/ogg';
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WAVE') return 'audio/wav';
  if (ascii(0, 4) === 'fLaC') return 'audio/flac';
  if (ascii(0, 5) === '#!AMR') return 'audio/amr';
  if (ascii(0, 3) === 'ID3') return 'audio/mpeg';
  if (data[0] === 0xff && (data[1] & 0xf6) === 0xf0) return 'audio/aac'; // ADTS
  if (data[0] === 0xff && (data[1] & 0xe0) === 0xe0) return 'audio/mpeg'; // frame MP3
  return null;
}

/**
 * MIME reproducible para una evidencia de audio, o null si el contenido no parece audio.
 * Primero el contenido real (más fiable que lo que declara el navegador), luego los alias y,
 * por último, cualquier `audio/*` desconocido tal cual.
 */
export function normalizeAudioMime(declared: string, data: Buffer): string | null {
  const sniffed = sniffAudioMime(data);
  if (sniffed) return sniffed;
  if (sniffImageMime(data)) return null; // una imagen declarada como audio
  if (AUDIO_ALIASES[declared]) return AUDIO_ALIASES[declared];
  if (declared.startsWith('audio/')) return declared;
  return null;
}

const IMAGE_SIGNATURES: [string, (d: Buffer) => boolean][] = [
  ['image/jpeg', (d) => d[0] === 0xff && d[1] === 0xd8 && d[2] === 0xff],
  ['image/png', (d) => d.subarray(0, 4).toString('latin1') === '\x89PNG'],
  ['image/gif', (d) => d.subarray(0, 3).toString('latin1') === 'GIF'],
  ['image/webp', (d) => d.subarray(0, 4).toString('latin1') === 'RIFF' && d.subarray(8, 12).toString('latin1') === 'WEBP'],
];

function sniffImageMime(data: Buffer): string | null {
  return IMAGE_SIGNATURES.find(([, test]) => test(data))?.[0] ?? null;
}

/** MIME de imagen (declarado `image/*` o detectado por contenido), o null. */
export function normalizeImageMime(declared: string, data: Buffer): string | null {
  if (declared.startsWith('image/')) return declared;
  return sniffImageMime(data);
}
