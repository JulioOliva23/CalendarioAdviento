import { Injectable, NotFoundException } from '@nestjs/common';
import { Participant } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateParticipantDto } from './dto/create-participant.dto';

export const MAX_LIVES = 3;

export type ParticipantView = Pick<
  Participant,
  'id' | 'name' | 'email' | 'avatarColor' | 'lives' | 'streak' | 'bestStreak' | 'createdAt'
> & { maxLives: number };

export function toParticipantView(p: Participant): ParticipantView {
  return {
    id: p.id,
    name: p.name,
    email: p.email,
    avatarColor: p.avatarColor,
    lives: p.lives,
    maxLives: MAX_LIVES,
    streak: p.streak,
    bestStreak: p.bestStreak,
    createdAt: p.createdAt,
  };
}

@Injectable()
export class ParticipantsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateParticipantDto): Promise<ParticipantView> {
    const participant = await this.prisma.participant.create({
      data: { name: dto.name, email: dto.email ?? null, avatarColor: dto.avatarColor ?? '#7c3aed' },
    });
    return toParticipantView(participant);
  }

  async findOrThrow(id: string): Promise<Participant> {
    const participant = await this.prisma.participant.findUnique({ where: { id } });
    if (!participant) throw new NotFoundException('Participante no encontrado');
    return participant;
  }

  async findOne(id: string): Promise<ParticipantView> {
    return toParticipantView(await this.findOrThrow(id));
  }

  /** «Nueva racha»: devuelve las 3 vidas. */
  async newStreak(id: string): Promise<ParticipantView> {
    await this.findOrThrow(id);
    const updated = await this.prisma.participant.update({ where: { id }, data: { lives: MAX_LIVES } });
    return toParticipantView(updated);
  }

  /** Borra todo el avance del participante y lo deja como recién registrado. */
  async resetProgress(id: string): Promise<ParticipantView> {
    await this.findOrThrow(id);
    const [, updated] = await this.prisma.$transaction([
      this.prisma.dayProgress.deleteMany({ where: { participantId: id } }),
      this.prisma.participant.update({
        where: { id },
        data: { lives: MAX_LIVES, streak: 0, bestStreak: 0 },
      }),
    ]);
    return toParticipantView(updated);
  }

  async remove(id: string): Promise<void> {
    await this.findOrThrow(id);
    await this.prisma.participant.delete({ where: { id } });
  }
}
