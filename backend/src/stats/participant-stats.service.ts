import { Injectable } from '@nestjs/common';
import { Participant } from '@prisma/client';
import { computeDayStates } from '../calendar/day-rules';
import { ClockService } from '../common/time/clock.service';
import { PrismaService } from '../prisma/prisma.service';
import { MAX_LIVES } from '../participants/participants.service';

export interface ParticipantStats {
  participant: Participant;
  streak: number;
  lives: number;
  completedDays: number;
  missedDays: number;
  lastCompletedAt: Date | null;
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

  async all(now: Date): Promise<ParticipantStats[]> {
    const participants = await this.prisma.participant.findMany({
      include: {
        progress: {
          select: { day: true, completedAt: true, lifeLostAt: true },
        },
      },
    });
    return participants.map(({ progress, ...participant }) => {
      const byDay = new Map(progress.map((p) => [p.day, p]));
      const states = computeDayStates(now, this.clock, byDay);
      const missed = states.filter((s) => s.status === 'MISSED');
      const pending = missed.filter(
        (s) => s.deadline.getTime() > participant.createdAt.getTime() && !byDay.get(s.day)?.lifeLostAt,
      ).length;
      const lives = pending ? Math.max(0, participant.lives - pending) : participant.lives;
      const completed = progress.filter((p) => p.completedAt);
      return {
        participant,
        streak: pending && lives === 0 ? 0 : participant.streak,
        lives: Math.min(lives, MAX_LIVES),
        completedDays: completed.length,
        missedDays: missed.length,
        lastCompletedAt: completed.reduce<Date | null>(
          (max, p) => (!max || p.completedAt! > max ? p.completedAt : max),
          null,
        ),
      };
    });
  }

  /** Racha ↓, retos completados ↓, días perdidos ↑ (y nombre para desempatar el orden visual). */
  static sort(a: ParticipantStats, b: ParticipantStats): number {
    return (
      b.streak - a.streak ||
      b.completedDays - a.completedDays ||
      a.missedDays - b.missedDays ||
      a.participant.name.localeCompare(b.participant.name, 'es')
    );
  }

  /** Posiciones con empates (1, 1, 3…) según los tres criterios del ranking. */
  static rank(sorted: ParticipantStats[]): number[] {
    const positions: number[] = [];
    sorted.forEach((s, i) => {
      const prev = sorted[i - 1];
      const tie =
        prev &&
        prev.streak === s.streak &&
        prev.completedDays === s.completedDays &&
        prev.missedDays === s.missedDays;
      positions.push(tie ? positions[i - 1] : i + 1);
    });
    return positions;
  }
}
