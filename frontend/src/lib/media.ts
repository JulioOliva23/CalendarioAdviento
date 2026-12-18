export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('No se pudo leer el archivo'));
    reader.readAsDataURL(blob);
  });
}

const AUDIO_MIME_ALIASES: Record<string, string> = {
  'audio/x-m4a': 'audio/mp4',
  'audio/m4a': 'audio/mp4',
  'audio/mp4a-latm': 'audio/mp4',
  'video/mp4': 'audio/mp4', // Safari/iOS a veces etiqueta así la grabación de sólo audio
  'video/quicktime': 'audio/mp4',
  'audio/x-aac': 'audio/aac',
  'audio/mp3': 'audio/mpeg',
  'audio/x-mp3': 'audio/mpeg',
  'audio/mpeg3': 'audio/mpeg',
  'audio/x-wav': 'audio/wav',
  'audio/wave': 'audio/wav',
  'audio/vnd.wave': 'audio/wav',
  'audio/opus': 'audio/ogg',
  'video/webm': 'audio/webm',
  'video/3gpp': 'audio/3gpp',
};

const AUDIO_EXTENSIONS: Record<string, string> = {
  m4a: 'audio/mp4', mp4: 'audio/mp4', aac: 'audio/aac', mp3: 'audio/mpeg', ogg: 'audio/ogg', oga: 'audio/ogg',
  opus: 'audio/ogg', wav: 'audio/wav', webm: 'audio/webm', '3gp': 'audio/3gpp', amr: 'audio/amr', flac: 'audio/flac',
};

/** Detecta el formato por los primeros bytes (por si el navegador no informa el tipo). */
async function sniffAudioMime(blob: Blob): Promise<string | null> {
  try {
    const b = new Uint8Array(await blob.slice(0, 12).arrayBuffer());
    const ascii = (s: number, e: number) => String.fromCharCode(...b.slice(s, e));
    if (ascii(4, 8) === 'ftyp') return ascii(8, 11) === '3gp' ? 'audio/3gpp' : 'audio/mp4';
    if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return 'audio/webm';
    if (ascii(0, 4) === 'OggS') return 'audio/ogg';
    if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WAVE') return 'audio/wav';
    if (ascii(0, 3) === 'ID3' || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)) return 'audio/mpeg';
  } catch {
    /* sin acceso a los bytes: se usa el tipo declarado */
  }
  return null;
}

/**
 * Convierte un audio (grabado o subido) a data URL con un MIME limpio y reproducible, sin
 * parámetros (`audio/mp4;codecs=mp4a.40.2` → `audio/mp4`). En iPhone/Safari el Blob puede venir
 * con tipo vacío, `video/mp4` o `;codecs=…`, y algunos servidores/validadores lo rechazan.
 */
export async function audioToDataUrl(blob: Blob, hints: { mimeType?: string; fileName?: string } = {}) {
  const declared = (blob.type || hints.mimeType || '').split(';')[0].trim().toLowerCase();
  const ext = hints.fileName?.split('.').pop()?.toLowerCase() ?? '';
  const mime =
    (await sniffAudioMime(blob)) ??
    AUDIO_MIME_ALIASES[declared] ??
    (declared.startsWith('audio/') ? declared : null) ??
    AUDIO_EXTENSIONS[ext] ??
    'audio/mp4';
  const raw = await blobToDataUrl(blob);
  return `data:${mime};base64,${raw.slice(raw.indexOf(',') + 1)}`;
}

/** Tamaño en bytes del contenido de un data URL base64. */
export function dataUrlBytes(dataUrl: string) {
  const base64 = dataUrl.split(',')[1] ?? '';
  return Math.floor((base64.length * 3) / 4) - (base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0);
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('El archivo no es una imagen válida'));
    };
    img.src = url;
  });
}

/** «820 KB» o «2,4 MB». */
export function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  const mb = bytes / 1024 / 1024;
  return `${(Math.round(mb * 10) / 10).toString().replace('.', ',')} MB`;
}

/** Redimensiona y comprime a JPEG hasta quedar por debajo de `maxBytes`. */
export async function compressImage(file: File, maxSide = 1280, maxBytes = 1_200_000): Promise<string> {
  const img = await loadImage(file);
  let side = maxSide;
  let quality = 0.82;
  for (let attempt = 0; attempt < 8; attempt++) {
    const scale = Math.min(1, side / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Tu navegador no permite procesar imágenes');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    if (dataUrlBytes(dataUrl) <= maxBytes) return dataUrl;
    quality = Math.max(0.5, quality - 0.1);
    side = Math.round(side * 0.8);
  }
  throw new Error('No se pudo comprimir la imagen lo suficiente');
}
