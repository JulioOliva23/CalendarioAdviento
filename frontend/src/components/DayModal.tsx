import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import type { DayDetail, SubmitEvidencePayload, SubmitResult } from '../api/types';
import { DATE_TIME, EVIDENCE_LABEL, MONTH_DAY } from '../lib/format';
import { DayImage } from './DayImage';
import { AudioEvidence } from './evidence/AudioEvidence';
import { EvidenceViewer } from './evidence/EvidenceViewer';
import { LinkifiedText } from './LinkifiedText';
import { PhotoEvidence } from './evidence/PhotoEvidence';
import { TextEvidence } from './evidence/TextEvidence';

interface Props {
  participantId: string;
  day: number;
  onClose: () => void;
  onSubmitted: (result: SubmitResult) => void;
  onChanged: () => void;
}

type Step = 'card' | 'challenge';

export function DayModal({ participantId, day, onClose, onSubmitted, onChanged }: Props) {
  const [detail, setDetail] = useState<DayDetail | null>(null);
  const [step, setStep] = useState<Step>('card');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      setDetail(await api.day(participantId, day));
    } catch (e) {
      setError((e as Error).message);
    }
  }, [participantId, day]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  async function goToChallenge() {
    if (!detail) return;
    setBusy(true);
    setError(null);
    try {
      if (!detail.verseReadAt) {
        setDetail(await api.markRead(participantId, day));
        onChanged();
      }
      setStep('challenge');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function submit(payload: SubmitEvidencePayload) {
    setBusy(true);
    setError(null);
    try {
      const result = await api.submitEvidence(participantId, day, payload);
      setDetail(result.day);
      setStep('card');
      onSubmitted(result);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center bg-plum-950/60 p-4 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      style={{ perspective: 1200 }}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={`Día ${day}`}
        onClick={(e) => e.stopPropagation()}
        initial={{ rotateY: -95, opacity: 0, scale: 0.8 }}
        animate={{ rotateY: 0, opacity: 1, scale: 1 }}
        exit={{ rotateY: 80, opacity: 0, scale: 0.85 }}
        transition={{ type: 'spring', stiffness: 140, damping: 18 }}
        style={{ transformOrigin: 'left center' }}
        className="relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-[28px] bg-gradient-to-b from-lilac-300 via-lilac-200 to-lilac-100 p-1.5 shadow-2xl"
      >
        <div className="rounded-[24px] bg-white/60 p-5">
          <button
            onClick={onClose}
            aria-label="Cerrar"
            className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 font-black text-plum-800 shadow hover:bg-white"
          >
            ✕
          </button>

          {!detail && !error && <p className="py-16 text-center font-bold text-plum-700">Abriendo la ventana…</p>}
          {!detail && error && <ErrorBox message={error} onRetry={load} />}

          {detail && (
            <>
              <div className="flex items-start gap-4">
                <div className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-md bg-lilac-400 text-5xl shadow-inner">
                  <DayImage
                    icon={detail.icon}
                    day={detail.day}
                    eager
                    className={`absolute inset-1.5 ${detail.canOpen ? 'drop-shadow-[0_2px_2px_rgba(61,26,92,0.35)]' : 'opacity-40 grayscale'}`}
                  />
                  <span className="tile-number absolute left-1 top-0 z-10 text-3xl">{detail.day}</span>
                </div>
                <div className="pt-1">
                  <p className="font-display text-2xl leading-tight text-plum-800">Día {detail.day}</p>
                  <p className="text-sm font-bold text-plum-600 first-letter:uppercase">{MONTH_DAY(detail.unlocksAt)}</p>
                  <StatusPill detail={detail} />
                </div>
              </div>

              <AnimatePresence mode="wait">
                {!detail.canOpen ? (
                  <motion.div key="locked" {...fade} className="mt-5 rounded-2xl bg-plum-900/90 p-5 text-center text-white">
                    <p className="text-4xl">🔒</p>
                    {detail.lockReason === 'TIME' ? (
                      <>
                        <p className="mt-2 font-display text-lg">Esta ventana aún está cerrada</p>
                        <p className="mt-1 text-sm font-semibold text-lilac-200">Se abre el {DATE_TIME(detail.unlocksAt)}</p>
                      </>
                    ) : (
                      <>
                        <p className="mt-2 font-display text-lg">Completa primero el día {detail.day - 1}</p>
                        <p className="mt-1 text-sm font-semibold text-lilac-200">
                          Para abrir este día necesitas enviar la evidencia del día anterior.
                        </p>
                      </>
                    )}
                  </motion.div>
                ) : step === 'card' ? (
                  <motion.div key="card" {...fade} className="mt-5 space-y-4">
                    <blockquote className="rounded-2xl bg-gradient-to-br from-plum-800 to-plum-700 p-5 text-white shadow-lg">
                      <p className="text-lg font-semibold italic leading-snug">“{detail.content?.verse}”</p>
                      <footer className="mt-3 font-display text-gold">— {detail.content?.reference}</footer>
                    </blockquote>

                    {detail.status === 'MISSED' && (
                      <p className="rounded-xl bg-ember/15 px-3 py-2 text-sm font-bold text-[#9a4a12]">
                        Este día quedó perdido{detail.lifeLost ? ' y consumió una vida' : ''}, pero aún puedes completarlo.
                      </p>
                    )}

                    {detail.evidence ? (
                      <>
                        <div className="rounded-2xl bg-white/80 p-4">
                          <p className="text-xs font-black uppercase tracking-wide text-plum-600">Reto del día</p>
                          <p className="mt-1 font-semibold text-plum-900">
                            <LinkifiedText text={detail.content?.challenge ?? ''} />
                          </p>
                        </div>
                        <EvidenceViewer evidence={detail.evidence} />
                      </>
                    ) : (
                      <button
                        onClick={goToChallenge}
                        disabled={busy}
                        className="w-full rounded-2xl bg-gradient-to-r from-plum-800 to-magenta py-3 font-display text-lg text-white shadow-lg transition hover:brightness-110 disabled:opacity-60"
                      >
                        {busy ? 'Abriendo…' : 'Ir al reto diario →'}
                      </button>
                    )}
                  </motion.div>
                ) : (
                  <motion.div key="challenge" {...fade} className="mt-5 space-y-4">
                    <div className="rounded-2xl bg-white/85 p-4 shadow">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-black uppercase tracking-wide text-plum-600">Reto del día</p>
                        <span className="rounded-full bg-lilac-200 px-2 py-0.5 text-xs font-extrabold text-plum-800">
                          {EVIDENCE_LABEL[detail.evidenceType]}
                        </span>
                      </div>
                      <p className="mt-1 text-lg font-bold text-plum-900">
                        <LinkifiedText text={detail.content?.challenge ?? ''} />
                      </p>
                    </div>
                    {detail.evidenceType === 'TEXT' && <TextEvidence busy={busy} onSubmit={submit} />}
                    {detail.evidenceType === 'PHOTO' && <PhotoEvidence busy={busy} onSubmit={submit} />}
                    {detail.evidenceType === 'AUDIO' && <AudioEvidence busy={busy} onSubmit={submit} />}
                    <button onClick={() => setStep('card')} className="text-sm font-bold text-plum-600 hover:underline">
                      ← Volver al versículo
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              {error && <p className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm font-bold text-rose-700">{error}</p>}
            </>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

const fade = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -14 },
  transition: { duration: 0.25 },
};

function StatusPill({ detail }: { detail: DayDetail }) {
  const map = {
    LOCKED: ['Bloqueado', 'bg-plum-900 text-white'],
    AVAILABLE: ['Disponible', 'bg-gold text-plum-900'],
    MISSED: ['Perdido', 'bg-ember text-white'],
    COMPLETED: ['Completado ✓', 'bg-emerald-600 text-white'],
  } as const;
  const [label, cls] = map[detail.status];
  return <span className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-extrabold ${cls}`}>{label}</span>;
}

function ErrorBox({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="py-10 text-center">
      <p className="font-bold text-rose-700">{message}</p>
      <button onClick={onRetry} className="mt-3 rounded-full bg-plum-800 px-4 py-1.5 text-sm font-bold text-white">
        Reintentar
      </button>
    </div>
  );
}
