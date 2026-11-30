import { useState } from 'react';
import type { SubmitEvidencePayload } from '../../api/types';

const MIN = 15;

export function TextEvidence({ busy, onSubmit }: { busy: boolean; onSubmit: (p: SubmitEvidencePayload) => void }) {
  const [text, setText] = useState('');
  const length = text.trim().length;
  const ok = length >= MIN;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (ok) onSubmit({ type: 'TEXT', text: text.trim() });
      }}
      className="space-y-2"
    >
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={4}
        maxLength={2000}
        placeholder="Escribe tu respuesta…"
        className="w-full rounded-xl border-2 border-lilac-300 bg-white px-3 py-2 font-semibold text-plum-900 outline-none focus:border-plum-600"
      />
      <div className="flex items-center justify-between text-xs font-bold">
        <span className={ok ? 'text-emerald-700' : 'text-plum-600'}>
          {length}/{MIN} caracteres mínimos
        </span>
        <SubmitButton disabled={!ok || busy} busy={busy} />
      </div>
    </form>
  );
}

export function SubmitButton({ disabled, busy }: { disabled: boolean; busy: boolean }) {
  return (
    <button
      type="submit"
      disabled={disabled}
      className="rounded-full bg-gradient-to-r from-plum-800 to-magenta px-5 py-2 font-display text-white shadow transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {busy ? 'Enviando…' : 'Enviar evidencia ✨'}
    </button>
  );
}
