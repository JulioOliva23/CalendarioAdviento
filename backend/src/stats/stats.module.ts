import { Module } from '@nestjs/common';
import { ParticipantStatsService } from './participant-stats.service';

@Module({
  providers: [ParticipantStatsService],
  exports: [ParticipantStatsService],
})
export class StatsModule {}
