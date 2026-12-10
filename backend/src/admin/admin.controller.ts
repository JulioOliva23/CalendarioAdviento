import {
  Body,
  Patch,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { SimulatedNow } from '../common/decorators/now.decorator';
import { ClockService } from '../common/time/clock.service';
import { AdminKeyGuard } from './admin-key.guard';
import { AdminService } from './admin.service';
import { BulkLivesDto, SetLivesDto } from './dto/set-lives.dto';
import { SetStreakDto } from './dto/set-streak.dto';
import { UpdateDayDto } from './dto/update-day.dto';
import { SetSimulationDto } from './dto/set-simulation.dto';

/** Panel de administración: todas las rutas exigen la cabecera `x-admin-key`. */
@Controller('admin')
@UseGuards(AdminKeyGuard)
export class AdminController {
  constructor(
    private readonly admin: AdminService,
    private readonly clock: ClockService,
  ) {}

  /** Valida la clave (lo usa la pantalla de acceso). */
  @Get('check')
  check() {
    return { ok: true };
  }

  @Get('overview')
  overview(@SimulatedNow() simulated?: string) {
    return this.admin.overview(this.clock.resolveNow(simulated));
  }

  @Get('participants/:id')
  participant(@Param('id', ParseUUIDPipe) id: string, @SimulatedNow() simulated?: string) {
    return this.admin.participant(id, this.clock.resolveNow(simulated));
  }

  /** Activa o desactiva el simulador de fecha de un participante. */
  @Patch('participants/:id/simulation')
  setSimulation(@Param('id', ParseUUIDPipe) id: string, @Body() dto: SetSimulationDto = {}) {
    return this.admin.setSimulation(id, dto?.canSimulate);
  }

  /** +1 vida a todos los participantes (contingencia). */
  @Post('participants/lives/bulk')
  @HttpCode(HttpStatus.OK)
  bulkLives(@Body() dto: BulkLivesDto, @SimulatedNow() simulated?: string) {
    return this.admin.bulkAddLife(dto ?? {}, this.clock.resolveNow(simulated));
  }

  /**
   * Suma/resta vidas (`{ delta }`) o las fija (`{ lives }`), entre 0 y 3 (más con `allowBonus`),
   * y/o descamufla sus esferas perdidas (`restoreLostSpheres`).
   */
  @Patch('participants/:id/lives')
  setLives(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetLivesDto,
    @SimulatedNow() simulated?: string,
  ) {
    return this.admin.setLives(id, dto, this.clock.resolveNow(simulated));
  }

  /** Los 24 retos con su estado temporal y cuántas evidencias tienen (editor de /admin2). */
  @Get('days')
  days(@SimulatedNow() simulated?: string) {
    return this.admin.days(this.clock.resolveNow(simulated));
  }

  /** Edita consigna, pasaje, cita y/o tipo de evidencia. No toca las evidencias ya enviadas. */
  @Patch('days/:dayNumber')
  updateDay(
    @Param('dayNumber', ParseIntPipe) day: number,
    @Body() dto: UpdateDayDto,
    @SimulatedNow() simulated?: string,
  ) {
    return this.admin.updateDay(day, dto, this.clock.resolveNow(simulated));
  }

  /** Últimos 40 cambios hechos desde el panel. */
  @Get('audit-logs')
  auditLogs() {
    return this.admin.auditLogs();
  }

  /** Fija la racha (`{ streak }`) o la restaura según sus retos completados a tiempo. */
  @Patch('participants/:id/streak')
  setStreak(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetStreakDto,
    @SimulatedNow() simulated?: string,
  ) {
    return this.admin.setStreak(id, dto, this.clock.resolveNow(simulated));
  }

  /** Elimina un participante (p. ej. registros de prueba) junto con su avance. */
  @Delete('participants/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.admin.remove(id);
  }
}
