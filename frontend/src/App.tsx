import { AnimatePresence } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, ApiError } from './api/client';
import type { AppConfig, CalendarState, PenaltyEvents, SubmitResult } from './api/types';
import { CalendarBoard } from './components/CalendarBoard';
import { Celebration, LifeAlert } from './components/Celebration';
import { DateSimulator } from './components/DateSimulator';
import { DayModal } from './components/DayModal';
import { Header } from './components/Header';
import { Mascot } from './components/Mascot';
import { moodFromCalendar, type MascotContext, type MascotState } from './components/mascot.config';
import { Scene } from './components/scene/Scene';
import { ADMIN_SYNC_STORAGE } from './lib/adminSync';
import { ShootingStars } from './components/ShootingStars';
import { Snowfall } from './components/Snowfall';
import { Title } from './components/Title';
import { WelcomeScreen } from './components/WelcomeScreen';
import { LeaderboardPage } from './pages/LeaderboardPage';
import type { Route } from './hooks/useRoute';
import { useSession } from './hooks/useSession';
import { useSimulatedClock } from './hooks/useSimulatedClock';

export default function App({ route, navigate }: { route: Route; navigate: (to: Route) => void }) {
  const session = useSession();

  const [config, setConfig] = useState<AppConfig | null>(null);
  const [calendar, setCalendar] = useState<CalendarState | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [openDay, setOpenDay] = useState<number | null>(null);
  const [celebration, setCelebration] = useState<SubmitResult | null>(null);
  const [alert, setAlert] = useState<PenaltyEvents | null>(null);
  const [flashDay, setFlashDay] = useState<number | null>(null);
  const [shootingTrigger, setShootingTrigger] = useState(0);
  const requestId = useRef(0);

  const { activeId, forget } = session;
  // El permiso llega con el calendario: hasta entonces es desconocido (null).
  const canSimulate = calendar && calendar.participant.id === activeId ? calendar.participant.canSimulate : null;
  const { simulated, setSimulated } = useSimulatedClock(activeId, canSimulate);

  const refresh = useCallback(async () => {
    if (!activeId) return;
    const id = ++requestId.current;
    try {
      const state = await api.calendar(activeId);
      // Sólo mostramos el aviso cuando el servidor informa de días recién perdidos. El servidor
      // lo informa una única vez, así que no se descarta aunque llegue otra respuesta más nueva.
      if (state.events.missedDays.length > 0) setAlert(state.events);
      if (id !== requestId.current) return;
      setCalendar(state);
      setLoadError(null);
    } catch (e) {
      if (id !== requestId.current) return;
      if (e instanceof ApiError && e.status === 404) {
        forget(activeId);
        return;
      }
      setLoadError((e as Error).message);
    }
  }, [activeId, forget]);

  // Configuración pública (y hora efectiva del servidor) cada vez que cambia la fecha simulada.
  useEffect(() => {
    api.config().then(setConfig).catch((e: Error) => setLoadError(e.message));
  }, [simulated]);

  useEffect(() => {
    setCalendar(null);
    setCalendarOpen(false);
    setOpenDay(null);
  }, [activeId]);

  useEffect(() => {
    void refresh();
  }, [refresh, simulated]);

  // Sincronización automática: cambios hechos desde /admin2 (vidas, texto o tipo del reto) y la
  // apertura de un día nuevo se reflejan sin cerrar la app. Se refresca al volver a la pestaña,
  // al enfocar la ventana, cuando /admin2 avisa por `storage` y cada 45 s (sólo con la pestaña visible).
  useEffect(() => {
    if (!activeId) return;
    let last = 0;
    const sync = () => {
      if (document.visibilityState !== 'visible') return;
      const now = Date.now();
      if (now - last < 2_000) return; // focus + visibilitychange llegan juntos
      last = now;
      void refresh();
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === ADMIN_SYNC_STORAGE) sync();
    };
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('focus', sync);
    window.addEventListener('storage', onStorage);
    const t = window.setInterval(sync, 45_000);
    return () => {
      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('focus', sync);
      window.removeEventListener('storage', onStorage);
      window.clearInterval(t);
    };
  }, [activeId, refresh]);

  const handleSubmitted = (result: SubmitResult) => {
    setOpenDay(null);
    setCelebration(result);
    setFlashDay(result.day.day);
    window.setTimeout(() => setFlashDay(null), 3500);
    if (result.events.allCompleted) setShootingTrigger((n) => n + 1);
    void refresh();
  };

  const runAction = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
      await refresh();
    } catch (e) {
      setLoadError((e as Error).message);
    }
  };

  if (route === '/ranking') {
    return (
      <LeaderboardPage
        participantId={activeId}
        onBack={() => navigate('/')}
        backLabel={activeId ? 'Volver al calendario' : 'Volver'}
      />
    );
  }

  if (!activeId) {
    return (
      <WelcomeScreen
        profiles={session.profiles}
        onSignedIn={session.signIn}
        onForget={session.forget}
        onOpenRanking={() => navigate('/ranking')}
        onPick={async (id) => {
          try {
            session.signIn(await api.getParticipant(id));
          } catch (e) {
            if (e instanceof ApiError && e.status === 404) session.forget(id);
            else window.alert((e as Error).message);
          }
        }}
      />
    );
  }

  // Participante registrado antes de que el correo fuera obligatorio: se le pide ahora.
  if (calendar?.participant.needsEmail) {
    return (
      <WelcomeScreen
        profiles={[]}
        legacy={{ id: calendar.participant.id, name: calendar.participant.name }}
        onCancelLegacy={session.signOut}
        onSignedIn={(p) => {
          session.signIn(p);
          if (p.id === activeId) void refresh();
        }}
        onForget={session.forget}
        onOpenRanking={() => navigate('/ranking')}
        onPick={() => undefined}
      />
    );
  }

  // Ánimo de Piri: reacciona primero a lo que acaba de pasar y luego al estado del calendario.
  const base = calendar ? moodFromCalendar(calendar) : null;
  const mascotCtx: MascotContext = { ...base?.ctx, streak: celebration?.events.streak ?? base?.ctx.streak };
  const mascot: MascotState = celebration
    ? 'celebrating'
    : alert
      ? calendar?.participant.lives === 0
        ? 'crying'
        : 'sad'
      : (base?.mood ?? 'idle');

  return (
    <div className="snow-bg relative min-h-screen overflow-x-hidden pb-10">
      <Snowfall count={24} />
      <ShootingStars trigger={shootingTrigger} />

      {!calendar ? (
        <div className="relative flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
          <Title compact />
          {loadError ? (
            <>
              <p className="max-w-sm rounded-xl bg-white/90 px-4 py-3 font-bold text-rose-700 shadow">{loadError}</p>
              <div className="flex gap-2">
                <button onClick={() => void refresh()} className="rounded-full bg-plum-800 px-4 py-2 font-bold text-white">
                  Reintentar
                </button>
                <button onClick={session.signOut} className="rounded-full bg-white px-4 py-2 font-bold text-plum-800">
                  Cambiar de usuario
                </button>
              </div>
            </>
          ) : (
            <p className="font-bold text-plum-700">Cargando tu calendario…</p>
          )}
        </div>
      ) : (
        <>
          <Header
            state={calendar}
            onSwitchUser={session.signOut}
            onOpenCalendar={() => setCalendarOpen(true)}
            onOpenRanking={() => navigate('/ranking')}
            onNewStreak={() => runAction(() => api.newStreak(activeId))}
          />
          {loadError && (
            <p className="mx-auto mt-3 max-w-5xl rounded-xl bg-rose-50 px-4 py-2 text-sm font-bold text-rose-700">{loadError}</p>
          )}
          <Mascot
            state={mascot}
            context={mascotCtx}
            bubble="right"
            sizeClass="h-[72px] w-[72px] sm:h-24 sm:w-24"
            className="relative z-20 mx-auto mt-3 w-full max-w-5xl px-4"
            bubbleClassName="max-w-md flex-1 sm:flex-none"
          />
          <main className="relative z-10 mt-2">
            <Scene
              state={calendar}
              flashDay={flashDay}
              onOpenDay={setOpenDay}
              onOpenCalendar={() => setCalendarOpen(true)}
              canPreviewFinale={calendar.participant.canSimulate}
            />
            {calendar.participant.canSimulate && (
            <div className="px-4">
              <DateSimulator
                year={config?.year ?? calendar.year}
                simulated={simulated}
                serverNow={calendar.now}
                onChange={setSimulated}
                onNewStreak={() => runAction(() => api.newStreak(activeId))}
                onShootingStar={() => setShootingTrigger((n) => n + 1)}
                onReset={() => runAction(() => api.resetProgress(activeId))}
              />
            </div>
            )}
          </main>
        </>
      )}

      <AnimatePresence>
        {calendar && calendarOpen && (
          <CalendarBoard
            key="board"
            state={calendar}
            mascot={mascot}
            mascotContext={mascotCtx}
            onOpenDay={setOpenDay}
            onClose={() => setCalendarOpen(false)}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {openDay !== null && (
          <DayModal
            key={`day-${openDay}`}
            participantId={activeId}
            day={openDay}
            maxAudioBytes={config?.maxAudioBytes}
            onClose={() => setOpenDay(null)}
            onSubmitted={handleSubmitted}
            onChanged={() => void refresh()}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {celebration && <Celebration key="celebration" result={celebration} onClose={() => setCelebration(null)} />}
      </AnimatePresence>
      <AnimatePresence>
        {alert && !celebration && calendar && (
          <LifeAlert
            key="alert"
            livesLost={alert.livesLost}
            streakReset={alert.streakReset}
            missedDays={alert.missedDays}
            lives={calendar.participant.lives}
            onClose={() => setAlert(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
