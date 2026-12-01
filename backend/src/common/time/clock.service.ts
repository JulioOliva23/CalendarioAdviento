import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { isValidTimeZone, zonedDate } from './zoned-time';

export const TOTAL_DAYS = 24;
export const DEFAULT_TIME_ZONE = 'America/La_Paz';

/** Centraliza el "ahora" (real o simulado) y las horas de apertura de cada día. */
@Injectable()
export class ClockService {
  private readonly logger = new Logger(ClockService.name);
  readonly year: number;
  readonly timeZone: string;
  readonly simulationEnabled: boolean;

  constructor(config: ConfigService) {
    this.year = Number(config.get('CALENDAR_YEAR')) || new Date().getFullYear();
    const tz = config.get<string>('CALENDAR_TIMEZONE') || DEFAULT_TIME_ZONE;
    if (!isValidTimeZone(tz)) {
      this.logger.warn(`CALENDAR_TIMEZONE inválida (${tz}); se usa UTC`);
    }
    this.timeZone = isValidTimeZone(tz) ? tz : 'UTC';
    this.simulationEnabled = String(config.get('ALLOW_TIME_SIMULATION', 'false')) === 'true';
  }

  /**
   * Hora actual. La cabecera de simulación sólo se respeta si `allowed` es true
   * (participante con `canSimulate`) o, como respaldo de desarrollo, con ALLOW_TIME_SIMULATION=true.
   */
  resolveNow(simulated?: string, allowed = false): Date {
    if ((allowed || this.simulationEnabled) && simulated) {
      const parsed = new Date(simulated);
      if (!Number.isNaN(parsed.getTime())) return parsed;
    }
    return new Date();
  }

  /** Cada día se habilita a las 00:01 de su fecha (1-24 de diciembre). */
  unlockAt(day: number): Date {
    return zonedDate(this.timeZone, this.year, 12, day, 0, 1);
  }

  /** Fecha local (YYYY-MM-DD) e inicio/fin del día de `now` en la zona del calendario. */
  localDay(now: Date): { date: string; start: Date; end: Date } {
    const date = new Intl.DateTimeFormat('en-CA', {
      timeZone: this.timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now);
    const [y, m, d] = date.split('-').map(Number);
    return {
      date,
      start: zonedDate(this.timeZone, y, m, d),
      end: zonedDate(this.timeZone, y, m, d + 1),
    };
  }

  /** El plazo de un día termina cuando abre el siguiente (el 24 cierra el 25 a las 00:01). */
  windowEnd(day: number): Date {
    return zonedDate(this.timeZone, this.year, 12, day + 1, 0, 1);
  }
}
