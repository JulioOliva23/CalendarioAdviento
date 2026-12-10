import { DayProgress } from '@prisma/client';
import { TOTAL_DAYS } from '../common/time/clock.service';

export type DayStatus = 'LOCKED' | 'AVAILABLE' | 'MISSED' | 'COMPLETED';
/** Sólo se bloquea por fecha: cada día se abre a las 00:01, sin depender de los anteriores. */
export type LockReason = 'TIME' | null;

export interface DayState {
  day: number;
  status: DayStatus;
  /** Motivo por el que no se puede abrir (o null si se puede). */
  lockReason: LockReason;
  /** Si el participante puede abrir el reto y enviar evidencia ahora mismo. */
  canOpen: boolean;
  unlocksAt: Date;
  deadline: Date;
}

export interface ClockLike {
  unlockAt(day: number): Date;
  windowEnd(day: number): Date;
}

/**
 * Reglas de horario:
 *  - Cada día se habilita a las 00:01 de su fecha, sin importar si se completaron los anteriores.
 *  - Un día cuyo plazo terminó sin evidencia queda «perdido», pero se puede completar después.
 */
export function computeDayStates(
  now: Date,
  clock: ClockLike,
  progressByDay: Map<number, Pick<DayProgress, 'completedAt'>>,
): DayState[] {
  const states: DayState[] = [];
  for (let day = 1; day <= TOTAL_DAYS; day++) {
    const unlocksAt = clock.unlockAt(day);
    const deadline = clock.windowEnd(day);
    const completed = Boolean(progressByDay.get(day)?.completedAt);
    const timeReached = now.getTime() >= unlocksAt.getTime();
    const windowPassed = now.getTime() >= deadline.getTime();

    let status: DayStatus;
    let lockReason: LockReason = null;
    if (completed) {
      status = 'COMPLETED';
    } else if (!timeReached) {
      status = 'LOCKED';
      lockReason = 'TIME';
    } else if (windowPassed) {
      status = 'MISSED';
    } else {
      status = 'AVAILABLE';
    }

    states.push({
      day,
      status,
      lockReason,
      canOpen: lockReason === null,
      unlocksAt,
      deadline,
    });
  }
  return states;
}

/**
 * Estado visual de la esfera de cada día en el árbol:
 *  - `on_time`: completado dentro de su ventana (00:01 del día N → 00:00:59 del día N+1).
 *  - `late`: completado después del cierre de su ventana (no suma racha).
 *  - `lost`: sin completar, su plazo terminó y el participante se quedó sin vidas (racha rota).
 *  - `pending`: todo lo demás (futuro, disponible hoy o perdido con vidas restantes).
 * Se deriva de `completedAt` frente a la ventana del día, así que aplica también a los
 * registros que ya existían.
 */
export type SphereState = 'pending' | 'on_time' | 'late' | 'lost';

export function isOnTime(clock: ClockLike, day: number, completedAt: Date): boolean {
  return completedAt.getTime() < clock.windowEnd(day).getTime();
}

export function sphereStateFor(
  clock: ClockLike,
  state: Pick<DayState, 'day' | 'status'>,
  progress?: Pick<DayProgress, 'completedAt' | 'streakLostAt'> | null,
): SphereState {
  if (progress?.completedAt) return isOnTime(clock, state.day, progress.completedAt) ? 'on_time' : 'late';
  if (state.status === 'MISSED' && progress?.streakLostAt) return 'lost';
  return 'pending';
}

/**
 * Momento desde el cual los días perdidos restan vidas: el registro del participante o, si el
 * administrador ajustó sus vidas, ese ajuste (los días vencidos antes quedan ya evaluados).
 */
export function penaltyCutoff(p: { createdAt: Date; livesAdjustedAt?: Date | null }): number {
  return Math.max(p.createdAt.getTime(), p.livesAdjustedAt?.getTime() ?? 0);
}

export const WEEKS = [
  { key: 'week1', label: 'Semana 1', from: 1, to: 7 },
  { key: 'week2', label: 'Semana 2', from: 8, to: 14 },
  { key: 'week3', label: 'Semana 3', from: 15, to: 21 },
  { key: 'final', label: 'Final', from: 22, to: 24 },
] as const;
