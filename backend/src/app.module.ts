import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CalendarModule } from './calendar/calendar.module';
import { ClockModule } from './common/time/clock.module';
import { HealthController } from './health/health.controller';
import { ParticipantsModule } from './participants/participants.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    ClockModule,
    ParticipantsModule,
    CalendarModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
