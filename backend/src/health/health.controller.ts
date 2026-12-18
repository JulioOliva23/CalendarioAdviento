import { Controller, Get } from '@nestjs/common';
import { SimulatedNow } from '../common/decorators/now.decorator';
import { maxAudioBytes, maxAudioSizeMb } from '../common/evidence-limits';
import { ClockService, TOTAL_DAYS } from '../common/time/clock.service';
import { PrismaService } from '../prisma/prisma.service';

@Controller()
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: ClockService,
  ) {}

  @Get('health')
  async health() {
    await this.prisma.$queryRaw`SELECT 1`;
    return { status: 'ok' };
  }

  /** Configuración pública que necesita el frontend. */
  @Get('config')
  config(@SimulatedNow() simulated?: string) {
    return {
      year: this.clock.year,
      timeZone: this.clock.timeZone,
      totalDays: TOTAL_DAYS,
      maxLives: 3,
      simulationEnabled: this.clock.simulationEnabled,
      now: this.clock.resolveNow(simulated).toISOString(),
      firstUnlockAt: this.clock.unlockAt(1).toISOString(),
      // Mismo límite que valida el backend (MAX_AUDIO_SIZE_MB).
      maxAudioSizeMb: maxAudioSizeMb(),
      maxAudioBytes: maxAudioBytes(),
    };
  }
}
