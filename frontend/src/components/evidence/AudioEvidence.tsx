import { useEffect, useRef, useState } from 'react';
import type { SubmitEvidencePayload } from '../../api/types';
import { audioToDataUrl, dataUrlBytes, formatBytes } from '../../lib/media';
import { SubmitButton } from './TextEvidence';

/** Por defecto, igual que el backend (MAX_AUDIO_SIZE_MB=5); el real llega en /api/config. */
export const DEFAULT_MAX_AUDIO_BYTES = 5 * 1024 * 1024;
/** Bitrate eficiente para voz: 1 minuto ≈ 240 KB. */
const VOICE_BITS_PER_SECOND = 32_000;
/** Duración máxima de la grabación (5 min ≈ 1,2 MB), recortada si el límite fuera menor. */
const MAX_RECORD_SECONDS = 300;

export function AudioEvidence({
  busy,
  onSubmit,
  maxBytes = DEFAULT_MAX_AUDIO_BYTES,
}: {
  busy: boolean;
  onSubmit: (p: SubmitEvidencePayload) => void;
  maxBytes?: number;
}) {
  // Deja un 15 % de margen por la cabecera del contenedor y variaciones del codec.
  const MAX_SECONDS = Math.max(20, Math.min(MAX_RECORD_SECONDS, Math.floor(((maxBytes * 8) / VOICE_BITS_PER_SECOND) * 0.85)));
  const maxLabel = formatBytes(maxBytes);
  const [audio, setAudio] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => () => stopEverything(), []);

  function stopEverything() {
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = null;
    const rec = recorderRef.current;
    if (rec && rec.state !== 'inactive') rec.stop();
  }

  async function startRecording() {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      return setError('Tu navegador no permite grabar. Sube un archivo de audio.');
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream, { audioBitsPerSecond: VOICE_BITS_PER_SECOND });
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        // Safari puede dejar rec.mimeType vacío: audioToDataUrl detecta el formato real.
        const blob = new Blob(chunks, rec.mimeType ? { type: rec.mimeType } : undefined);
        if (!blob.size) return;
        if (blob.size > maxBytes) {
          setError(`El audio es demasiado grande (${formatBytes(blob.size)}). Tamaño máximo permitido: ${maxLabel}.`);
          return;
        }
        setAudio(await audioToDataUrl(blob, { mimeType: rec.mimeType }));
      };
      recorderRef.current = rec;
      rec.start();
      setRecording(true);
      setSeconds(0);
      const startedAt = Date.now();
      timerRef.current = window.setInterval(() => {
        const s = Math.floor((Date.now() - startedAt) / 1000);
        setSeconds(s);
        if (s >= MAX_SECONDS) stopEverything();
      }, 200);
    } catch {
      setError('No se pudo acceder al micrófono. Puedes subir un archivo de audio.');
    }
  }

  async function upload(file?: File) {
    if (!file) return;
    setError(null);
    // iPhone puede entregar notas de voz .m4a con tipo vacío o `video/mp4`.
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    const looksAudio =
      file.type.startsWith('audio/') ||
      (['video/mp4', 'video/quicktime', 'video/webm', 'video/3gpp', 'application/octet-stream', ''].includes(file.type) &&
        ['m4a', 'mp4', 'aac', 'mp3', 'ogg', 'oga', 'opus', 'wav', 'webm', '3gp', 'amr', 'flac'].includes(ext));
    if (!looksAudio) return setError('Selecciona un archivo de audio');
    if (file.size > maxBytes) {
      return setError(`El audio es demasiado grande (${formatBytes(file.size)}). Tamaño máximo permitido: ${maxLabel}.`);
    }
    setAudio(await audioToDataUrl(file, { fileName: file.name }));
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (audio) onSubmit({ type: 'AUDIO', dataUrl: audio });
      }}
      className="space-y-3"
    >
      <div className="flex flex-wrap items-center gap-2">
        {recording ? (
          <button type="button" onClick={stopEverything} className="rounded-full bg-rose-600 px-4 py-2 text-sm font-extrabold text-white shadow">
            ⏹ Detener ({formatSeconds(MAX_SECONDS - seconds)})
          </button>
        ) : (
          <button type="button" onClick={startRecording} className="rounded-full bg-lilac-200 px-4 py-2 text-sm font-extrabold text-plum-800 hover:bg-lilac-300">
            🎙️ Grabar (máx. {formatSeconds(MAX_SECONDS)})
          </button>
        )}
        <label className="cursor-pointer rounded-full bg-lilac-200 px-4 py-2 text-sm font-extrabold text-plum-800 hover:bg-lilac-300">
          📁 Subir audio (máx. {maxLabel})
          <input type="file" accept="audio/*" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
        </label>
      </div>
      {recording && (
        <div className="h-2 overflow-hidden rounded-full bg-lilac-100">
          <div className="h-full bg-rose-500 transition-all" style={{ width: `${(seconds / MAX_SECONDS) * 100}%` }} />
        </div>
      )}
      {audio && (
        <div className="rounded-xl bg-lilac-100 p-2">
          <audio src={audio} controls className="w-full" />
          <p className="px-1 pt-1 text-xs font-bold text-plum-700">
            Tamaño: {formatBytes(dataUrlBytes(audio))} de {maxLabel} permitidos
          </p>
        </div>
      )}
      {error && <p className="text-sm font-bold text-rose-700">{error}</p>}
      <div className="flex justify-end">
        <SubmitButton disabled={!audio || busy || recording} busy={busy} />
      </div>
    </form>
  );
}

/** 300 → «5 min», 95 → «1:35», 20 → «20 s». */
function formatSeconds(total: number): string {
  if (total < 60) return `${total} s`;
  const m = Math.floor(total / 60);
  const s = total % 60;
  return s ? `${m}:${String(s).padStart(2, '0')}` : `${m} min`;
}
