import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { LoginParticipantDto } from './dto/create-participant.dto';
import { ParticipantsService } from './participants.service';

@Controller('participants')
export class ParticipantsController {
  constructor(private readonly participants: ParticipantsService) {}

  /** Ingreso / registro con nombre + correo. */
  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: LoginParticipantDto) {
    return this.participants.login(dto);
  }

  /** Alias anterior de registro: ahora se comporta igual que /login. */
  @Post()
  @HttpCode(HttpStatus.OK)
  create(@Body() dto: LoginParticipantDto) {
    return this.participants.login(dto);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.participants.findOne(id);
  }

  @Post(':id/new-streak')
  @HttpCode(HttpStatus.OK)
  newStreak(@Param('id', ParseUUIDPipe) id: string) {
    return this.participants.newStreak(id);
  }

  @Delete(':id/progress')
  resetProgress(@Param('id', ParseUUIDPipe) id: string) {
    return this.participants.resetProgress(id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.participants.remove(id);
  }
}
