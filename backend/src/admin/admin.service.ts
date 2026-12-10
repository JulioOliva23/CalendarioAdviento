import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { computeDayStates } from '../calendar/day-rules';
import { ClockService } from '../common/time/clock.service';
import { hasPlaceholderEmail, MAX_LIVES, toParticipantView } from '../participants/participants.service';
import { PrismaService } from '../prisma/prisma.service';
import { ParticipantStats, ParticipantStatsService } from '../stats/participant-stats.service';
import { BulkLivesDto, MAX_BONUS_LIVES, SetLivesDto } from './dto/set-lives.dto';
import { SetStreakDto } from './dto/set-streak.dto';
import { UpdateDayDto } from './dto/update-day.dto';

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
   * Ajuste manual de vidas. Parte de las vidas que ve el panel (ya descontados los días perdidos
   * pendientes) y marca `livesAdjustedAt = now`: los días cuyo plazo ya terminó quedan evaluados y
   * el recálculo automático no vuelve a restar esas vidas.
   * Con `restoreLostSpheres` también descamufla sus esferas «perdidas» sin completar.
   */
  async setLives(id: string, dto: SetLivesDto, now: Date) {
    const hasDelta = dto.delta !== undefined;
    const hasLives = dto.lives !== undefined;
    if (hasDelta && hasLives) {
      throw new BadRequestException('Envía `delta` o `lives`, no los dos');
    }
    if (!hasDelta && !hasLives && !dto.restoreLostSpheres) {
      throw new BadRequestException('Envía `delta` (p. ej. 1 o -1), `lives` (0 a 3) o `restoreLostSpheres: true`');
    }
    const [stats] = await this.stats.all(now, [id]);
    if (!stats) throw new NotFoundException('Participante no encontrado');
    const name = stats.participant.name;
    const before = stats.lives;
    if (hasLives && !dto.allowBonus && dto.lives! > MAX_LIVES) {
      throw new BadRequestException(`Sin \`allowBonus\` las vidas van de 0 a ${MAX_LIVES}`);
    }
    // Sin bonificación el tope es 3 (o las vidas extra que ya tuviera, para no quitárselas al sumar/restar).
    const cap = dto.allowBonus ? MAX_BONUS_LIVES : hasLives ? MAX_LIVES : Math.max(MAX_LIVES, before);
    const changeLives = hasDelta || hasLives;
    const after = changeLives ? Math.min(cap, Math.max(0, hasLives ? dto.lives! : before + dto.delta!)) : before;

    const { updated, restored } = await this.prisma.$transaction(async (tx) => {
      const updated = changeLives
        ? await tx.participant.update({ where: { id }, data: { lives: after, livesAdjustedAt: now } })
        : await tx.participant.findUniqueOrThrow({ where: { id } });
      let restored = 0;
      if (dto.restoreLostSpheres) {
        ({ count: restored } = await tx.dayProgress.updateMany({
          where: { participantId: id, completedAt: null, streakLostAt: { not: null } },
          data: { streakLostAt: null },
        }));
      }
      const entries: { action: string; details: string }[] = [];
      if (changeLives) {
        const diff = after - before;
        const verb =
          hasLives
            ? `Se fijaron las vidas de ${name} en ${after}`
            : diff >= 0
              ? `Se añadió +${diff} vida${diff === 1 ? '' : 's'}${after > MAX_LIVES ? ' extra' : ''} a ${name}`
              : `Se quitó ${diff} vida${diff === -1 ? '' : 's'} a ${name}`;
        entries.push({ action: verb, details: `Vidas: ${before} → ${after}${dto.allowBonus ? ' (bonificación sin tope)' : ''}` });
      }
      if (dto.restoreLostSpheres) {
        entries.push({
          action: `Se descamuflaron las esferas perdidas de ${name}`,
          details: restored ? `${restored} esfera${restored === 1 ? '' : 's'} pasaron de «perdida» a «pendiente»` : 'No tenía esferas perdidas',
        });
      }
      await tx.adminAuditLog.createMany({ data: entries });
      return { updated, restored };
    });
    return {
      ...toParticipantView(updated),
      livesAdjustedAt: updated.livesAdjustedAt?.toISOString() ?? null,
      restoredSpheres: restored,
    };
  }

  /**
   * Restaura o fija la racha. Para que el recálculo del calendario no la vuelva a poner en 0:
   * marca `livesAdjustedAt = now` (los días ya vencidos quedan evaluados) y, si no le quedaban
   * vidas, le da 1.
   */
  async setStreak(id: string, dto: SetStreakDto, now: Date) {
    const fixed = dto.streak !== undefined;
    if (fixed === Boolean(dto.restoreFromCompleted)) {
      throw new BadRequestException('Envía `streak` (0 a 24) o `restoreFromCompleted: true`, uno de los dos');
    }
    const [stats] = await this.stats.all(now, [id]);
    if (!stats) throw new NotFoundException('Participante no encontrado');
    const { participant } = stats;
    const before = stats.streak;
    const after = fixed ? dto.streak! : stats.onTimeDays;
    const lives = stats.lives === 0 ? 1 : stats.lives;

    const updated = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.participant.update({
        where: { id },
        data: {
          streak: after,
          bestStreak: Math.max(participant.bestStreak, after),
          lives,
          livesAdjustedAt: now,
        },
      });
      const verb = fixed ? 'Se fijó' : 'Se restauró';
      await tx.adminAuditLog.create({
        data: {
          action: `${verb} la racha de ${participant.name} (${before} → ${after} día${after === 1 ? '' : 's'})`,
          details:
            (fixed
              ? 'Valor fijado a mano'
              : `Según retos completados a tiempo (${stats.onTimeDays} de ${stats.completedDays} completados)`) +
            (lives !== stats.lives ? ` · Vidas: ${stats.lives} → ${lives} para proteger la racha` : ''),
        },
      });
      return updated;
    });
    return { ...toParticipantView(updated), previousStreak: before };
  }

  /** +1 vida a todos (contingencia general). Sin `allowBonus` nadie pasa de MAX_LIVES. */
  async bulkAddLife(dto: BulkLivesDto, now: Date) {
    const all = await this.stats.all(now);
    const cap = dto.allowBonus ? MAX_BONUS_LIVES : MAX_LIVES;
    const changes = all
      .map((s) => ({ s, after: Math.min(Math.max(cap, s.lives), s.lives + 1) }))
      .filter(({ s, after }) => after !== s.lives);
    await this.prisma.$transaction(async (tx) => {
      for (const { s, after } of changes) {
        await tx.participant.update({ where: { id: s.participant.id }, data: { lives: after, livesAdjustedAt: now } });
      }
      await tx.adminAuditLog.create({
        data: {
          action: `Se añadió +1 vida a todos los participantes${dto.allowBonus ? ' (sin tope)' : ''}`,
          details: changes.length
            ? `${changes.length} de ${all.length} recibieron la vida: ` +
              changes.map(({ s, after }) => `${s.participant.name} (${s.lives} → ${after})`).join(', ')
            : `Ninguno de los ${all.length} participantes la necesitaba (ya tenían ${MAX_LIVES} vidas)`,
        },
      });
    });
    return { total: all.length, updated: changes.length };
  }

  // ---------------------------------------------------------------- editor de retos (/admin2)

  async days(now: Date) {
    const today = this.clock.localDay(now).date;
    const [days, counts] = await Promise.all([
      this.prisma.adventDay.findMany({ orderBy: { day: 'asc' } }),
      this.prisma.dayProgress.groupBy({ by: ['day'], where: { completedAt: { not: null } }, _count: { _all: true } }),
    ]);
    const countByDay = new Map(counts.map((c) => [c.day, c._count._all]));
    return days.map((d) => {
      const date = `${this.clock.year}-12-${String(d.day).padStart(2, '0')}`;
      return {
        day: d.day,
        date,
        timeStatus: date < today ? 'past' : date === today ? 'today' : 'future',
        icon: d.icon,
        challenge: d.challenge,
        passage: d.verse,
        reference: d.reference,
        evidenceType: d.evidenceType,
        customizedByAdmin: d.customizedByAdmin,
        evidenceCount: countByDay.get(d.day) ?? 0,
      };
    });
  }

  /** Edita un día y lo protege del sync del seed. Nunca toca las evidencias ya enviadas. */
  async updateDay(day: number, dto: UpdateDayDto, now: Date) {
    if (!Number.isInteger(day) || day < 1 || day > 24) throw new NotFoundException('El día debe estar entre 1 y 24');
    const current = await this.prisma.adventDay.findUnique({ where: { day } });
    if (!current) throw new NotFoundException(`El día ${day} no existe`);
    const data: { challenge?: string; verse?: string; reference?: string; evidenceType?: UpdateDayDto['evidenceType'] } = {};
    const changes: string[] = [];
    if (dto.challenge !== undefined && dto.challenge.trim() !== current.challenge) {
      data.challenge = dto.challenge.trim();
      changes.push('consigna');
    }
    if (dto.passage !== undefined && dto.passage.trim() !== current.verse) {
      data.verse = dto.passage.trim();
      changes.push('pasaje');
    }
    if (dto.reference !== undefined && dto.reference.trim() !== current.reference) {
      data.reference = dto.reference.trim();
      changes.push('cita');
    }
    if (dto.evidenceType !== undefined && dto.evidenceType !== current.evidenceType) {
      data.evidenceType = dto.evidenceType;
      changes.push(`tipo de evidencia ${current.evidenceType} → ${dto.evidenceType}`);
    }
    if (changes.length === 0) throw new BadRequestException('No hay cambios que guardar');
    await this.prisma.$transaction([
      this.prisma.adventDay.update({ where: { day }, data: { ...data, customizedByAdmin: true } }),
      this.prisma.adminAuditLog.create({
        data: { action: `Se editó el reto del Día ${day}`, details: `Cambios: ${changes.join(', ')}` },
      }),
    ]);
    return (await this.days(now)).find((d) => d.day === day)!;
  }

  async auditLogs() {
    const logs = await this.prisma.adminAuditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 40 });
    return logs.map((l) => ({ ...l, createdAt: l.createdAt.toISOString() }));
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
    const p = await this.prisma.participant.findUnique({ where: { id }, select: { name: true } });
    const { count } = await this.prisma.participant.deleteMany({
      where: { id },
    });
    if (count === 0 || !p) throw new NotFoundException('Participante no encontrado');
    await this.prisma.adminAuditLog.create({ data: { action: `Se eliminó al participante ${p.name}` } });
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
      lostSpheres: s.lostSpheres,
      onTimeDays: s.onTimeDays,
    };
  }
}
