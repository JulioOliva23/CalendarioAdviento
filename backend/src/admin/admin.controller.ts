import {
  Body,
  Patch,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  UseGuards,
} from '@nestjs/common';
import { SimulatedNow } from '../common/decorators/now.decorator';
import { ClockService } from '../common/time/clock.service';
import { AdminKeyGuard } from './admin-key.guard';
import { AdminService } from './admin.service';
import { SetLivesDto } from './dto/set-lives.dto';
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

  /** Suma/resta vidas (`{ delta }`) o las fija (`{ lives }`), entre 0 y 3. */
  @Patch('participants/:id/lives')
  setLives(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetLivesDto,
    @SimulatedNow() simulated?: string,
  ) {
    return this.admin.setLives(id, dto, this.clock.resolveNow(simulated));
  }

  /** Elimina un participante (p. ej. registros de prueba) junto con su avance. */
  @Delete('participants/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.admin.remove(id);
  }
}
