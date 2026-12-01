import { Module } from '@nestjs/common';
import { StatsModule } from '../stats/stats.module';
import { LeaderboardController } from './leaderboard.controller';

@Module({
  imports: [StatsModule],
  controllers: [LeaderboardController],
})
export class LeaderboardModule {}
