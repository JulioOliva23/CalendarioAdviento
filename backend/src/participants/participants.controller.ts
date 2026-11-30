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
import { CreateParticipantDto } from './dto/create-participant.dto';
import { ParticipantsService } from './participants.service';

@Controller('participants')
export class ParticipantsController {
  constructor(private readonly participants: ParticipantsService) {}

  @Post()
  create(@Body() dto: CreateParticipantDto) {
    return this.participants.create(dto);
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
