import type { Evidence } from '../../api/types';

export function EvidenceViewer({ evidence }: { evidence: Evidence }) {
  return (
    <div className="rounded-2xl bg-white/90 p-3 ring-2 ring-gold">
      <p className="mb-2 text-xs font-black uppercase tracking-wide text-gold-dark">Tu evidencia</p>
      {evidence.type === 'TEXT' && <p className="whitespace-pre-wrap font-semibold text-plum-900">{evidence.text}</p>}
      {evidence.type === 'PHOTO' && evidence.dataUrl && (
        <img src={evidence.dataUrl} alt="Evidencia enviada" className="max-h-64 w-full rounded-lg object-contain" />
      )}
      {evidence.type === 'AUDIO' && evidence.dataUrl && <audio src={evidence.dataUrl} controls className="w-full" />}
    </div>
  );
}
