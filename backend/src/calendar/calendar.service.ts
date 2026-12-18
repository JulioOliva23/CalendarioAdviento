import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AdventDay, DayProgress, EvidenceType, Participant, Prisma } from '@prisma/client';
import { normalizeAudioMime, normalizeImageMime, parseDataUrl } from '../common/data-url';
import { formatMb, MAX_PHOTO_BYTES, maxAudioBytes, maxAudioSizeMb } from '../common/evidence-limits';
import { ClockService, TOTAL_DAYS } from '../common/time/clock.service';
import { toParticipantView } from '../participants/participants.service';
import { PrismaService } from '../prisma/prisma.service';
import { computeDayStates, DayState, isOnTime, penaltyCutoff, sphereStateFor, WEEKS } from './day-rules';
import { SubmitEvidenceDto } from './dto/submit-evidence.dto';


export interface PenaltyEvents {
  /** Días que acaban de quedar perdidos. */
  missedDays: number[];
  /** Vidas efectivamente consumidas (no baja de 0). */
  livesLost: number;
  /** La racha volvió a 0 por quedarse sin vidas. */
  streakReset: boolean;
}

@Injectable()
export class CalendarService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clock: ClockService,
  ) {}

  // ---------------------------------------------------------------- fecha efectiva

  /**
   * Fecha con la que se evalúa una petición del participante. `X-Simulated-Now` sólo se
   * respeta si ese participante tiene `canSimulate` (o con ALLOW_TIME_SIMULATION=true en
   * desarrollo); en cualquier otro caso se usa la fecha real del servidor.
   */
  async nowFor(participantId: string, simulated?: string): Promise<Date> {
    if (!simulated || this.clock.simulationEnabled) return this.clock.resolveNow(simulated);
    const participant = await this.prisma.participant.findUnique({
      where: { id: participantId },
      select: { canSimulate: true },
    });
    return this.clock.resolveNow(simulated, participant?.canSimulate === true);
  }

  // ---------------------------------------------------------------- lectura

  async getCalendar(participantId: string, now: Date) {
    const { participant, events } = await this.applyMissedPenalties(participantId, now);
    const [progress, days] = await Promise.all([
      this.loadProgress(participantId),
      this.prisma.adventDay.findMany({ orderBy: { day: 'asc' } }),
    ]);
    return this.buildSummary(participant, progress, days, now, events);
  }

  async getDay(participantId: string, day: number, now: Date) {
    this.assertDay(day);
    await this.applyMissedPenalties(participantId, now);
    const progress = await this.loadProgress(participantId);
    const state = this.stateFor(day, now, progress);
    const content = await this.loadDayOrThrow(day);
    return this.buildDayDetail(content, state, progress.get(day));
  }

  // ---------------------------------------------------------------- acciones

  async markVerseRead(participantId: string, day: number, now: Date) {
    this.assertDay(day);
    await this.ensureParticipant(participantId);
    const progress = await this.loadProgress(participantId);
    const state = this.stateFor(day, now, progress);
    this.assertCanOpen(state);

    await this.prisma.dayProgress.upsert({
      where: { participantId_day: { participantId, day } },
      create: { participantId, day, verseReadAt: now },
      update: progress.get(day)?.verseReadAt ? {} : { verseReadAt: now },
    });
    return this.getDay(participantId, day, now);
  }

  async submitEvidence(participantId: string, day: number, dto: SubmitEvidenceDto, now: Date) {
    this.assertDay(day);
    await this.ensureParticipant(participantId);
    const content = await this.loadDayOrThrow(day);
    const progress = await this.loadProgress(participantId);
    const state = this.stateFor(day, now, progress);

    if (state.status === 'COMPLETED') {
      throw new ConflictException('Ya enviaste la evidencia de este día');
    }
    this.assertCanOpen(state);
    if (dto.type !== content.evidenceType) {
      throw new BadRequestException(
        `El reto de este día requiere evidencia de tipo ${content.evidenceType}`,
      );
    }

    const evidence = this.parseEvidence(dto);
    const existing = progress.get(day);
    // Sólo un reto entregado dentro de su ventana de 24 h suma a la racha; uno atrasado se
    // guarda igual (y enciende su esfera en color «atrasada») pero no suma.
    const onTime = isOnTime(this.clock, day, now);

    const updatedParticipant = await this.prisma.$transaction(async (tx) => {
      const data = {
        completedAt: now,
        verseReadAt: existing?.verseReadAt ?? now,
        ...evidence,
      };
      if (existing) {
        const { count } = await tx.dayProgress.updateMany({
          where: { participantId, day, completedAt: null },
          data,
        });
        if (count === 0) throw new ConflictException('Ya enviaste la evidencia de este día');
      } else {
        try {
          await tx.dayProgress.create({ data: { participantId, day, ...data } });
        } catch (e) {
          if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
            throw new ConflictException('Ya enviaste la evidencia de este día');
          }
          throw e;
        }
      }
      const current = await tx.participant.findUniqueOrThrow({ where: { id: participantId } });
      if (!onTime) return current;
      const streak = current.streak + 1;
      return tx.participant.update({
        where: { id: participantId },
        data: { streak, bestStreak: Math.max(current.bestStreak, streak) },
      });
    });

    const after = await this.loadProgress(participantId);
    const completedCount = [...after.values()].filter((p) => p.completedAt).length;
    const week = WEEKS.find((w) => day >= w.from && day <= w.to);
    const weekLit =
      week && week.key !== 'final' && this.isRangeComplete(after, week.from, week.to) ? week.key : null;

    return {
      participant: toParticipantView(updatedParticipant),
      day: this.buildDayDetail(content, this.stateFor(day, now, after), after.get(day)),
      events: {
        streakIncreased: onTime,
        onTime,
        streak: updatedParticipant.streak,
        lightsOn: completedCount,
        weekLit,
        allCompleted: completedCount === TOTAL_DAYS,
      },
    };
  }

  // ---------------------------------------------------------------- vidas

  /**
   * Cada día que pasa sin reto consume 1 vida (una sola vez por día) y la racha se mantiene.
   * El día que deja al participante en 0 vidas (y los que se pierdan después) rompe la racha:
   * vuelve a 0 y esa esfera queda «perdida» hasta que el reto se complete atrasado.
   */
  private async applyMissedPenalties(
    participantId: string,
    now: Date,
  ): Promise<{ participant: Participant; events: PenaltyEvents }> {
    const participant = await this.ensureParticipant(participantId);
    const progress = await this.loadProgress(participantId);
    const toPenalize = computeDayStates(now, this.clock, progress)
      // Un día cuyo plazo terminó antes de registrarse (o antes del último ajuste manual de vidas)
      // no resta vidas.
      .filter((s) => s.deadline.getTime() > penaltyCutoff(participant))
      .filter((s) => s.status === 'MISSED' && !progress.get(s.day)?.lifeLostAt)
      .map((s) => s.day);

    const noEvents: PenaltyEvents = { missedDays: [], livesLost: 0, streakReset: false };
    if (toPenalize.length === 0) return { participant, events: noEvents };

    return this.prisma.$transaction(async (tx) => {
      const current = await tx.participant.findUniqueOrThrow({ where: { id: participantId } });
      // Se descuentan en orden: el día que deja al participante en 0 vidas (y los siguientes)
      // rompe la racha y su esfera queda «camuflada» (`streakLostAt`).
      let livesLeft = current.lives;
      let marked = 0;
      let streakBroken = false;
      for (const day of [...toPenalize].sort((a, b) => a - b)) {
        const breaks = livesLeft <= 1;
        const data = { lifeLostAt: now, ...(breaks ? { streakLostAt: now } : {}) };
        let count: number;
        if (progress.has(day)) {
          ({ count } = await tx.dayProgress.updateMany({
            where: { participantId, day, lifeLostAt: null, completedAt: null },
            data,
          }));
        } else {
          ({ count } = await tx.dayProgress.createMany({
            data: [{ participantId, day, ...data }],
            skipDuplicates: true,
          }));
        }
        if (count === 0) continue; // otra petición ya lo descontó
        livesLeft = Math.max(0, livesLeft - 1);
        marked += count;
        if (breaks) streakBroken = true;
      }

      if (marked === 0) return { participant: current, events: noEvents };

      const lives = Math.max(0, current.lives - marked);
      const streakReset = streakBroken && current.streak > 0;
      const updated = await tx.participant.update({
        where: { id: participantId },
        data: { lives, ...(lives === 0 ? { streak: 0 } : {}) },
      });
      return {
        participant: updated,
        events: { missedDays: toPenalize, livesLost: current.lives - lives, streakReset },
      };
    });
  }

  // ---------------------------------------------------------------- helpers

  private buildSummary(
    participant: Participant,
    progress: Map<number, DayProgress>,
    days: AdventDay[],
    now: Date,
    events: PenaltyEvents,
  ) {
    const states = computeDayStates(now, this.clock, progress);
    const byDay = new Map(days.map((d) => [d.day, d]));
    const lightsOn = states.filter((s) => s.status === 'COMPLETED').length;

    return {
      now: now.toISOString(),
      year: this.clock.year,
      participant: toParticipantView(participant),
      lights: { on: lightsOn, total: TOTAL_DAYS },
      weeks: WEEKS.map((w) => ({
        ...w,
        completed: states.filter((s) => s.day >= w.from && s.day <= w.to && s.status === 'COMPLETED')
          .length,
        lit: this.isRangeComplete(progress, w.from, w.to),
      })),
      starLit: lightsOn === TOTAL_DAYS,
      days: states.map((s) => {
        const content = byDay.get(s.day);
        return {
          day: s.day,
          icon: content?.icon ?? `/days/${s.day}.png`,
          evidenceType: content?.evidenceType ?? null,
          status: s.status,
          lockReason: s.lockReason,
          canOpen: s.canOpen,
          unlocksAt: s.unlocksAt.toISOString(),
          deadline: s.deadline.toISOString(),
          verseRead: Boolean(progress.get(s.day)?.verseReadAt),
          completedAt: progress.get(s.day)?.completedAt?.toISOString() ?? null,
          lifeLost: Boolean(progress.get(s.day)?.lifeLostAt),
          sphereState: sphereStateFor(this.clock, s, progress.get(s.day)),
        };
      }),
      events,
    };
  }

  private buildDayDetail(content: AdventDay, state: DayState, progress?: DayProgress) {
    const visible = state.canOpen;
    return {
      day: content.day,
      icon: content.icon,
      evidenceType: content.evidenceType,
      status: state.status,
      lockReason: state.lockReason,
      canOpen: state.canOpen,
      unlocksAt: state.unlocksAt.toISOString(),
      deadline: state.deadline.toISOString(),
      // Antes de las 00:01 de su fecha no se muestra el versículo.
      content: visible
        ? { reference: content.reference, verse: content.verse, challenge: content.challenge }
        : null,
      verseReadAt: progress?.verseReadAt?.toISOString() ?? null,
      completedAt: progress?.completedAt?.toISOString() ?? null,
      lifeLost: Boolean(progress?.lifeLostAt),
      sphereState: sphereStateFor(this.clock, state, progress),
      evidence:
        progress?.completedAt && progress.evidenceType
          ? {
              type: progress.evidenceType,
              text: progress.evidenceText,
              dataUrl:
                progress.evidenceData && progress.evidenceMime
                  ? `data:${progress.evidenceMime};base64,${Buffer.from(progress.evidenceData).toString('base64')}`
                  : null,
            }
          : null,
    };
  }

  private parseEvidence(dto: SubmitEvidenceDto): {
    evidenceType: EvidenceType;
    evidenceText: string | null;
    evidenceData: Uint8Array<ArrayBuffer> | null;
    evidenceMime: string | null;
  } {
    if (dto.type === EvidenceType.TEXT) {
      return { evidenceType: dto.type, evidenceText: dto.text!.trim(), evidenceData: null, evidenceMime: null };
    }
    const parsed = parseDataUrl(dto.dataUrl ?? '');
    if (!parsed) throw new BadRequestException('Formato de archivo inválido');
    const buffer = parsed.data;
    if (buffer.length === 0) throw new BadRequestException('El archivo está vacío');
    const mime =
      dto.type === EvidenceType.PHOTO
        ? normalizeImageMime(parsed.mime, buffer)
        : normalizeAudioMime(parsed.mime, buffer);
    if (!mime) {
      throw new BadRequestException(
        dto.type === EvidenceType.PHOTO ? 'La evidencia debe ser una imagen' : 'La evidencia debe ser un audio',
      );
    }
    if (dto.type === EvidenceType.PHOTO && buffer.length > MAX_PHOTO_BYTES) {
      throw new BadRequestException(
        `La foto es demasiado grande. Tamaño máximo permitido: ${formatMb(MAX_PHOTO_BYTES / 1024 / 1024)}.`,
      );
    }
    if (dto.type === EvidenceType.AUDIO && buffer.length > maxAudioBytes()) {
      throw new BadRequestException(
        `El audio es demasiado grande. Tamaño máximo permitido: ${formatMb(maxAudioSizeMb())}.`,
      );
    }
    return {
      evidenceType: dto.type,
      evidenceText: null,
      evidenceData: new Uint8Array(buffer),
      evidenceMime: mime,
    };
  }

  private assertCanOpen(state: DayState): void {
    if (state.canOpen) return;
    throw new ForbiddenException(`Este día se abre el ${state.unlocksAt.toISOString()}`);
  }

  private assertDay(day: number): void {
    if (day < 1 || day > TOTAL_DAYS) {
      throw new NotFoundException(`El día debe estar entre 1 y ${TOTAL_DAYS}`);
    }
  }

  private isRangeComplete(progress: Map<number, Pick<DayProgress, 'completedAt'>>, from: number, to: number) {
    for (let d = from; d <= to; d++) if (!progress.get(d)?.completedAt) return false;
    return true;
  }

  private stateFor(day: number, now: Date, progress: Map<number, DayProgress>): DayState {
    return computeDayStates(now, this.clock, progress)[day - 1];
  }

  private async loadProgress(participantId: string): Promise<Map<number, DayProgress>> {
    const rows = await this.prisma.dayProgress.findMany({ where: { participantId } });
    return new Map(rows.map((r) => [r.day, r]));
  }

  private async loadDayOrThrow(day: number): Promise<AdventDay> {
    const content = await this.prisma.adventDay.findUnique({ where: { day } });
    if (!content) {
      throw new NotFoundException(`El día ${day} no tiene contenido. ¿Ejecutaste el seed?`);
    }
    return content;
  }

  private async ensureParticipant(id: string): Promise<Participant> {
    const participant = await this.prisma.participant.findUnique({ where: { id } });
    if (!participant) throw new NotFoundException('Participante no encontrado');
    return participant;
  }
}
