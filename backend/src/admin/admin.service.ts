import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { computeDayStates } from '../calendar/day-rules';
import { ClockService } from '../common/time/clock.service';
import { hasPlaceholderEmail, MAX_LIVES, toParticipantView } from '../participants/participants.service';
import { PrismaService } from '../prisma/prisma.service';
import { ParticipantStats, ParticipantStatsService } from '../stats/participant-stats.service';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: ClockService,
    private readonly stats: ParticipantStatsService,
  ) {}

  async overview(now: Date) {
    const today = this.clock.localDay(now);
    const [all, evidenceToday, totalEvidence] = await Promise.all([
      this.stats.all(now),
      this.prisma.dayProgress.findMany({
        where: { completedAt: { gte: today.start, lt: today.end } },
        select: { participantId: true },
      }),
      this.prisma.dayProgress.count({ where: { completedAt: { not: null } } }),
    ]);
    const sorted = all.sort(ParticipantStatsService.sort);
    const positions = ParticipantStatsService.rank(sorted);
    const top = sorted.reduce<ParticipantStats | null>((m, s) => (!m || s.streak > m.streak ? s : m), null);

    return {
      generatedAt: now.toISOString(),
      timeZone: this.clock.timeZone,
      today: today.date,
      totals: {
        participants: all.length,
        evidenceToday: evidenceToday.length,
        activeToday: new Set(evidenceToday.map((e) => e.participantId)).size,
        totalEvidence,
        averageStreak: all.length
          ? Math.round((all.reduce((n, s) => n + s.streak, 0) / all.length) * 10) / 10
          : 0,
        maxStreak: top?.streak ?? 0,
        maxStreakName: top && top.streak > 0 ? top.participant.name : null,
      },
      participants: sorted.map((s, i) => ({
        position: positions[i],
        ...this.row(s),
      })),
    };
  }

  async participant(id: string, now: Date) {
    const stats = (await this.stats.all(now)).find((s) => s.participant.id === id);
    if (!stats) throw new NotFoundException('Participante no encontrado');
    const [progress, days] = await Promise.all([
      this.prisma.dayProgress.findMany({ where: { participantId: id } }),
      this.prisma.adventDay.findMany({ orderBy: { day: 'asc' } }),
    ]);
    const byDay = new Map(progress.map((p) => [p.day, p]));
    const states = computeDayStates(now, this.clock, byDay);
    const content = new Map(days.map((d) => [d.day, d]));

    return {
      ...this.row(stats),
      days: states.map((s) => {
        const p = byDay.get(s.day);
        const c = content.get(s.day);
        return {
          day: s.day,
          icon: c?.icon ?? `/days/${s.day}.png`,
          reference: c?.reference ?? null,
          challenge: c?.challenge ?? null,
          expectedEvidence: c?.evidenceType ?? null,
          status: s.status,
          unlocksAt: s.unlocksAt.toISOString(),
          verseReadAt: p?.verseReadAt?.toISOString() ?? null,
          completedAt: p?.completedAt?.toISOString() ?? null,
          lifeLostAt: p?.lifeLostAt?.toISOString() ?? null,
          evidence:
            p?.completedAt && p.evidenceType
              ? {
                  type: p.evidenceType,
                  text: p.evidenceText,
                  dataUrl:
                    p.evidenceData && p.evidenceMime
                      ? `data:${p.evidenceMime};base64,${Buffer.from(p.evidenceData).toString('base64')}`
                      : null,
                }
              : null,
        };
      }),
    };
  }

  /**
   * Ajuste manual de vidas (entre 0 y MAX_LIVES). Marca `livesAdjustedAt = now`: los días cuyo plazo
   * ya terminó quedan evaluados y el recálculo automático no vuelve a restar esas vidas.
   */
  async setLives(id: string, dto: { delta?: number; lives?: number }, now: Date) {
    if ((dto.delta === undefined) === (dto.lives === undefined)) {
      throw new BadRequestException('Envía `delta` (p. ej. 1 o -1) o `lives` (0 a 3), uno de los dos');
    }
    const current = await this.prisma.participant.findUnique({ where: { id }, select: { lives: true } });
    if (!current) throw new NotFoundException('Participante no encontrado');
    const target = dto.lives ?? current.lives + dto.delta!;
    const lives = Math.min(MAX_LIVES, Math.max(0, target));
    const updated = await this.prisma.participant.update({
      where: { id },
      data: { lives, livesAdjustedAt: now },
    });
    return { ...toParticipantView(updated), livesAdjustedAt: updated.livesAdjustedAt?.toISOString() ?? null };
  }

  /** Activa/desactiva el simulador de fecha de un participante (sin valor: alterna). */
  async setSimulation(id: string, canSimulate: boolean | undefined) {
    const current = await this.prisma.participant.findUnique({
      where: { id },
      select: { canSimulate: true },
    });
    if (!current) throw new NotFoundException('Participante no encontrado');
    const updated = await this.prisma.participant.update({
      where: { id },
      data: { canSimulate: canSimulate ?? !current.canSimulate },
    });
    return toParticipantView(updated);
  }

  async remove(id: string): Promise<void> {
    const { count } = await this.prisma.participant.deleteMany({
      where: { id },
    });
    if (count === 0) throw new NotFoundException('Participante no encontrado');
  }

  private row(s: ParticipantStats) {
    const p = s.participant;
    return {
      id: p.id,
      name: p.name,
      email: hasPlaceholderEmail(p.email) ? null : p.email,
      avatarColor: p.avatarColor,
      streak: s.streak,
      bestStreak: p.bestStreak,
      canSimulate: p.canSimulate,
      completedDays: s.completedDays,
      missedDays: s.missedDays,
      lives: s.lives,
      maxLives: MAX_LIVES,
      createdAt: p.createdAt.toISOString(),
      lastCompletedAt: s.lastCompletedAt?.toISOString() ?? null,
      totalCompletionSeconds: s.totalCompletionSeconds,
      avgCompletionSeconds: s.avgCompletionSeconds,
    };
  }
}
