import { Controller, Get, Query } from '@nestjs/common';
import { SimulatedNow } from '../common/decorators/now.decorator';
import { ClockService } from '../common/time/clock.service';
import { MAX_LIVES } from '../participants/participants.service';
import { PrismaService } from '../prisma/prisma.service';
import { ParticipantStatsService } from '../stats/participant-stats.service';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Tabla de puntuaciones pública. No expone ids, correos ni evidencias:
 * el id de un participante da acceso a su calendario, por eso sólo se marca `isMe`
 * cuando el propio participante envía su id en `?me=`.
 */
@Controller('leaderboard')
export class LeaderboardController {
  constructor(
    private readonly stats: ParticipantStatsService,
    private readonly clock: ClockService,
    private readonly prisma: PrismaService,
  ) {}

  @Get()
  async leaderboard(@Query('me') me?: string, @SimulatedNow() simulated?: string) {
    const meId = me && UUID.test(me) ? me : null;
    const allowed =
      !!simulated &&
      !!meId &&
      (await this.prisma.participant.findUnique({ where: { id: meId }, select: { canSimulate: true } }))
        ?.canSimulate === true;
    const now = this.clock.resolveNow(simulated, allowed);
    const sorted = (await this.stats.all(now)).sort(ParticipantStatsService.sort);
    const positions = ParticipantStatsService.rank(sorted);
    return {
      generatedAt: now.toISOString(),
      total: sorted.length,
      entries: sorted.map((s, i) => ({
        position: positions[i],
        name: s.participant.name,
        avatarColor: s.participant.avatarColor,
        streak: s.streak,
        completedDays: s.completedDays,
        missedDays: s.missedDays,
        lives: s.lives,
        maxLives: MAX_LIVES,
        totalCompletionSeconds: s.totalCompletionSeconds,
        avgCompletionSeconds: s.avgCompletionSeconds,
        lastCompletedAt: s.lastCompletedAt?.toISOString() ?? null,
        isMe: s.participant.id === meId,
      })),
    };
  }
}
