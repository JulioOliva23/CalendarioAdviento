import { DayProgress } from '@prisma/client';
import { TOTAL_DAYS } from '../common/time/clock.service';

export type DayStatus = 'LOCKED' | 'AVAILABLE' | 'MISSED' | 'COMPLETED';
export type LockReason = 'TIME' | 'PREVIOUS' | null;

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
 *  - Cada día se habilita a las 00:01 de su fecha.
 *  - Para abrir el día D+1 hay que haber enviado la evidencia del día D (el 1 sólo necesita la fecha).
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
    const previousDone = day === 1 || Boolean(progressByDay.get(day - 1)?.completedAt);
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
      if (!previousDone) lockReason = 'PREVIOUS';
    } else if (!previousDone) {
      status = 'LOCKED';
      lockReason = 'PREVIOUS';
    } else {
      status = 'AVAILABLE';
    }

    states.push({
      day,
      status,
      lockReason,
      canOpen: status === 'COMPLETED' || lockReason === null,
      unlocksAt,
      deadline,
    });
  }
  return states;
}

export const WEEKS = [
  { key: 'week1', label: 'Semana 1', from: 1, to: 7 },
  { key: 'week2', label: 'Semana 2', from: 8, to: 14 },
  { key: 'week3', label: 'Semana 3', from: 15, to: 21 },
  { key: 'final', label: 'Final', from: 22, to: 24 },
] as const;
