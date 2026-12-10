import { Injectable } from '@nestjs/common';
import { Participant } from '@prisma/client';
import { computeDayStates, isOnTime, penaltyCutoff } from '../calendar/day-rules';
import { ClockService } from '../common/time/clock.service';
import { PrismaService } from '../prisma/prisma.service';

export interface ParticipantStats {
  participant: Participant;
  streak: number;
  lives: number;
  completedDays: number;
  missedDays: number;
  lastCompletedAt: Date | null;
  /**
   * Rapidez: suma, en segundos, de lo que tardó en cada reto completado desde su apertura
   * (00:01 de ese día en CALENDAR_TIMEZONE) hasta `completedAt`. Menos es mejor.
   */
  totalCompletionSeconds: number;
  /** Promedio por reto completado (0 si no completó ninguno). */
  avgCompletionSeconds: number;
  /** Esferas «perdidas» (camufladas) sin completar: se pueden descamuflar desde /admin2. */
  lostSpheres: number;
  /** Retos completados dentro de su ventana de 24 h (los únicos que suman racha). */
  onTimeDays: number;
}

/**
 * Estadísticas de todos los participantes para el ranking y el panel de administración.
 * No escribe en la base: las vidas/racha pendientes de descontar (días perdidos que el
 * participante aún no ha visto) se proyectan con la misma regla que aplica el calendario,
 * para que el aviso de «vida perdida» se siga mostrando al participante cuando entre.
 */
@Injectable()
export class ParticipantStatsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: ClockService,
  ) {}

  async all(now: Date, ids?: string[]): Promise<ParticipantStats[]> {
    const participants = await this.prisma.participant.findMany({
      where: ids ? { id: { in: ids } } : undefined,
      include: {
        progress: {
          select: { day: true, completedAt: true, lifeLostAt: true, streakLostAt: true },
        },
      },
    });
    return participants.map(({ progress, ...participant }) => {
      const byDay = new Map(progress.map((p) => [p.day, p]));
      const states = computeDayStates(now, this.clock, byDay);
      const missed = states.filter((s) => s.status === 'MISSED');
      const pending = missed.filter(
        (s) => s.deadline.getTime() > penaltyCutoff(participant) && !byDay.get(s.day)?.lifeLostAt,
      ).length;
      const lives = pending ? Math.max(0, participant.lives - pending) : participant.lives;
      const completed = progress.filter((p) => p.completedAt);
      // Se calcula con el completedAt ya guardado: no requiere datos nuevos.
      const totalCompletionSeconds = completed.reduce((sum, p) => {
        const elapsed = p.completedAt!.getTime() - this.clock.unlockAt(p.day).getTime();
        return sum + Math.max(0, Math.floor(elapsed / 1000));
      }, 0);
      return {
        participant,
        streak: pending && lives === 0 ? 0 : participant.streak,
        // Puede superar MAX_LIVES si el administrador dio vidas extra de bonificación.
        lives,
        completedDays: completed.length,
        missedDays: missed.length,
        lastCompletedAt: completed.reduce<Date | null>(
          (max, p) => (!max || p.completedAt! > max ? p.completedAt : max),
          null,
        ),
        totalCompletionSeconds,
        avgCompletionSeconds: completed.length ? Math.round(totalCompletionSeconds / completed.length) : 0,
        lostSpheres: progress.filter((p) => p.streakLostAt && !p.completedAt).length,
        onTimeDays: completed.filter((p) => isOnTime(this.clock, p.day, p.completedAt!)).length,
      };
    });
  }

  /**
   * Orden del ranking:
   * 1) racha ↓  2) retos completados ↓  3) días perdidos ↑
   * 4) tiempo acumulado desde la apertura de cada reto ↑ (más rápido arriba)
   * 5) registro más antiguo (createdAt ↑), sólo para fijar el orden visual de un empate.
   */
  static sort(a: ParticipantStats, b: ParticipantStats): number {
    return (
      b.streak - a.streak ||
      b.completedDays - a.completedDays ||
      a.missedDays - b.missedDays ||
      a.totalCompletionSeconds - b.totalCompletionSeconds ||
      a.participant.createdAt.getTime() - b.participant.createdAt.getTime() ||
      a.participant.id.localeCompare(b.participant.id)
    );
  }

  /** Posiciones con empates (1, 1, 3…): comparten puesto si coinciden los cuatro criterios. */
  static rank(sorted: ParticipantStats[]): number[] {
    const positions: number[] = [];
    sorted.forEach((s, i) => {
      const prev = sorted[i - 1];
      const tie =
        prev &&
        prev.streak === s.streak &&
        prev.completedDays === s.completedDays &&
        prev.missedDays === s.missedDays &&
        prev.totalCompletionSeconds === s.totalCompletionSeconds;
      positions.push(tie ? positions[i - 1] : i + 1);
    });
    return positions;
  }
}
