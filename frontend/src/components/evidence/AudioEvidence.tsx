import { useEffect, useRef, useState } from 'react';
import type { SubmitEvidencePayload } from '../../api/types';
import { blobToDataUrl, dataUrlBytes } from '../../lib/media';
import { SubmitButton } from './TextEvidence';

const MAX_SECONDS = 20;
const MAX_UPLOAD_BYTES = 350 * 1024;

export function AudioEvidence({ busy, onSubmit }: { busy: boolean; onSubmit: (p: SubmitEvidencePayload) => void }) {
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
      const rec = new MediaRecorder(stream, { audioBitsPerSecond: 64_000 });
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
        if (blob.size) setAudio(await blobToDataUrl(blob));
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
    if (!file.type.startsWith('audio/')) return setError('Selecciona un archivo de audio');
    if (file.size > MAX_UPLOAD_BYTES) return setError('El archivo supera los 350 KB');
    const dataUrl = await blobToDataUrl(file);
    setAudio(dataUrl);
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
            ⏹ Detener ({MAX_SECONDS - seconds}s)
          </button>
        ) : (
          <button type="button" onClick={startRecording} className="rounded-full bg-lilac-200 px-4 py-2 text-sm font-extrabold text-plum-800 hover:bg-lilac-300">
            🎙️ Grabar (máx. {MAX_SECONDS}s)
          </button>
        )}
        <label className="cursor-pointer rounded-full bg-lilac-200 px-4 py-2 text-sm font-extrabold text-plum-800 hover:bg-lilac-300">
          📁 Subir audio (≤ 350 KB)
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
          <p className="px-1 pt-1 text-xs font-bold text-plum-700">{Math.round(dataUrlBytes(audio) / 1024)} KB</p>
        </div>
      )}
      {error && <p className="text-sm font-bold text-rose-700">{error}</p>}
      <div className="flex justify-end">
        <SubmitButton disabled={!audio || busy || recording} busy={busy} />
      </div>
    </form>
  );
}
