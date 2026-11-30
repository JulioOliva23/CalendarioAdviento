import { Module } from '@nestjs/common';
import { ParticipantsModule } from '../participants/participants.module';
import { CalendarController } from './calendar.controller';
import { CalendarService } from './calendar.service';

@Module({
  imports: [ParticipantsModule],
  controllers: [CalendarController],
  providers: [CalendarService],
})
export class CalendarModule {}
