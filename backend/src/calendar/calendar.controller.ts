import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseIntPipe, ParseUUIDPipe, Post } from '@nestjs/common';
import { SimulatedNow } from '../common/decorators/now.decorator';
import { ClockService } from '../common/time/clock.service';
import { CalendarService } from './calendar.service';
import { SubmitEvidenceDto } from './dto/submit-evidence.dto';

@Controller('participants/:id')
export class CalendarController {
  constructor(
    private readonly calendar: CalendarService,
    private readonly clock: ClockService,
  ) {}

  /** Estado completo del calendario (aplica antes el consumo de vidas por días perdidos). */
  @Get('calendar')
  getCalendar(@Param('id', ParseUUIDPipe) id: string, @SimulatedNow() simulated?: string) {
    return this.calendar.getCalendar(id, this.clock.resolveNow(simulated));
  }

  @Get('days/:day')
  getDay(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('day', ParseIntPipe) day: number,
    @SimulatedNow() simulated?: string,
  ) {
    return this.calendar.getDay(id, day, this.clock.resolveNow(simulated));
  }

  /** «Ir al reto diario»: marca el versículo como leído. */
  @Post('days/:day/read')
  @HttpCode(HttpStatus.OK)
  markRead(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('day', ParseIntPipe) day: number,
    @SimulatedNow() simulated?: string,
  ) {
    return this.calendar.markVerseRead(id, day, this.clock.resolveNow(simulated));
  }

  @Post('days/:day/evidence')
  submitEvidence(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('day', ParseIntPipe) day: number,
    @Body() dto: SubmitEvidenceDto,
    @SimulatedNow() simulated?: string,
  ) {
    return this.calendar.submitEvidence(id, day, dto, this.clock.resolveNow(simulated));
  }
}
