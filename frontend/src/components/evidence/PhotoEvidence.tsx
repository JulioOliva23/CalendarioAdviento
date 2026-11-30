import { useState } from 'react';
import type { SubmitEvidencePayload } from '../../api/types';
import { compressImage, dataUrlBytes } from '../../lib/media';
import { SubmitButton } from './TextEvidence';

export function PhotoEvidence({ busy, onSubmit }: { busy: boolean; onSubmit: (p: SubmitEvidencePayload) => void }) {
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  async function pick(file?: File) {
    if (!file) return;
    setError(null);
    if (!file.type.startsWith('image/')) return setError('Selecciona un archivo de imagen');
    setProcessing(true);
    try {
      setPreview(await compressImage(file));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setProcessing(false);
    }
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (preview) onSubmit({ type: 'PHOTO', dataUrl: preview });
      }}
      className="space-y-3"
    >
      <div className="flex flex-wrap gap-2">
        <label className="cursor-pointer rounded-full bg-lilac-200 px-4 py-2 text-sm font-extrabold text-plum-800 hover:bg-lilac-300">
          📁 Subir imagen
          <input type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
        </label>
        <label className="cursor-pointer rounded-full bg-lilac-200 px-4 py-2 text-sm font-extrabold text-plum-800 hover:bg-lilac-300">
          📷 Tomar foto
          <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
        </label>
      </div>
      {processing && <p className="text-sm font-bold text-plum-600">Comprimiendo imagen…</p>}
      {preview && (
        <figure className="overflow-hidden rounded-xl ring-2 ring-lilac-300">
          <img src={preview} alt="Vista previa de la evidencia" className="max-h-64 w-full object-contain bg-lilac-100" />
          <figcaption className="bg-lilac-100 px-3 py-1 text-xs font-bold text-plum-700">
            Comprimida: {Math.round(dataUrlBytes(preview) / 1024)} KB
          </figcaption>
        </figure>
      )}
      {error && <p className="text-sm font-bold text-rose-700">{error}</p>}
      <div className="flex justify-end">
        <SubmitButton disabled={!preview || busy || processing} busy={busy} />
      </div>
    </form>
  );
}
