import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseIntPipe, ParseUUIDPipe, Post } from '@nestjs/common';
import { SimulatedNow } from '../common/decorators/now.decorator';
import { CalendarService } from './calendar.service';
import { SubmitEvidenceDto } from './dto/submit-evidence.dto';

/** Todas las rutas resuelven la fecha con el permiso `canSimulate` del participante. */
@Controller('participants/:id')
export class CalendarController {
  constructor(private readonly calendar: CalendarService) {}

  /** Estado completo del calendario (aplica antes el consumo de vidas por días perdidos). */
  @Get('calendar')
  async getCalendar(@Param('id', ParseUUIDPipe) id: string, @SimulatedNow() simulated?: string) {
    return this.calendar.getCalendar(id, await this.calendar.nowFor(id, simulated));
  }

  @Get('days/:day')
  async getDay(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('day', ParseIntPipe) day: number,
    @SimulatedNow() simulated?: string,
  ) {
    return this.calendar.getDay(id, day, await this.calendar.nowFor(id, simulated));
  }

  /** «Ir al reto diario»: marca el versículo como leído. */
  @Post('days/:day/read')
  @HttpCode(HttpStatus.OK)
  async markRead(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('day', ParseIntPipe) day: number,
    @SimulatedNow() simulated?: string,
  ) {
    return this.calendar.markVerseRead(id, day, await this.calendar.nowFor(id, simulated));
  }

  @Post('days/:day/evidence')
  async submitEvidence(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('day', ParseIntPipe) day: number,
    @Body() dto: SubmitEvidenceDto,
    @SimulatedNow() simulated?: string,
  ) {
    return this.calendar.submitEvidence(id, day, dto, await this.calendar.nowFor(id, simulated));
  }
}
