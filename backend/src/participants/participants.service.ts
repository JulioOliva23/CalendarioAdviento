import { Injectable, NotFoundException } from '@nestjs/common';
import { Participant, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { LoginParticipantDto } from './dto/create-participant.dto';

export const MAX_LIVES = 3;

/** Dominio de los correos de marcador que asignó la migración a participantes sin correo. */
export const PLACEHOLDER_EMAIL_DOMAIN = '@adviento.invalid';
export const hasPlaceholderEmail = (email: string) => email.endsWith(PLACEHOLDER_EMAIL_DOMAIN);

export type ParticipantView = Pick<
  Participant,
  'id' | 'name' | 'avatarColor' | 'lives' | 'streak' | 'bestStreak' | 'canSimulate' | 'createdAt'
> & { maxLives: number; email: string | null; needsEmail: boolean };

export function toParticipantView(p: Participant): ParticipantView {
  return {
    id: p.id,
    name: p.name,
    email: hasPlaceholderEmail(p.email) ? null : p.email,
    needsEmail: hasPlaceholderEmail(p.email),
    avatarColor: p.avatarColor,
    lives: p.lives,
    maxLives: MAX_LIVES,
    streak: p.streak,
    bestStreak: p.bestStreak,
    canSimulate: p.canSimulate,
    createdAt: p.createdAt,
  };
}

@Injectable()
export class ParticipantsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Ingreso con nombre + correo. Devuelve `created: true` si se registró ahora.
   * - Correo existente: inicia sesión con ese participante (otro dispositivo, mismo avance).
   * - Correo nuevo + `claimParticipantId` de un participante sin correo real: le asigna el correo.
   * - Si no: crea el participante.
   */
  async login(dto: LoginParticipantDto): Promise<ParticipantView & { created: boolean }> {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.participant.findUnique({
      where: { email },
    });
    if (existing) return { ...toParticipantView(existing), created: false };

    if (dto.claimParticipantId) {
      const legacy = await this.prisma.participant.findUnique({
        where: { id: dto.claimParticipantId },
      });
      if (legacy && hasPlaceholderEmail(legacy.email)) {
        const updated = await this.prisma.participant.update({
          where: { id: legacy.id },
          data: { email, name: dto.name },
        });
        return { ...toParticipantView(updated), created: false };
      }
    }

    try {
      const participant = await this.prisma.participant.create({
        data: {
          name: dto.name,
          email,
          avatarColor: dto.avatarColor ?? '#7c3aed',
        },
      });
      return { ...toParticipantView(participant), created: true };
    } catch (e) {
      // Dos ingresos simultáneos con el mismo correo: gana el primero.
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        const winner = await this.prisma.participant.findUniqueOrThrow({
          where: { email },
        });
        return { ...toParticipantView(winner), created: false };
      }
      throw e;
    }
  }

  async findOrThrow(id: string): Promise<Participant> {
    const participant = await this.prisma.participant.findUnique({
      where: { id },
    });
    if (!participant) throw new NotFoundException('Participante no encontrado');
    return participant;
  }

  async findOne(id: string): Promise<ParticipantView> {
    return toParticipantView(await this.findOrThrow(id));
  }

  /** «Nueva racha»: devuelve las 3 vidas. */
  async newStreak(id: string): Promise<ParticipantView> {
    await this.findOrThrow(id);
    const updated = await this.prisma.participant.update({
      where: { id },
      data: { lives: MAX_LIVES },
    });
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
