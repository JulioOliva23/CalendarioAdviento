import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, timingSafeEqual } from 'crypto';
import { Request } from 'express';

const MIN_KEY_LENGTH = 8;
const MAX_FAILURES = 10;
const WINDOW_MS = 15 * 60 * 1000;

/**
 * Protege /api/admin/* con la cabecera `x-admin-key`, comparada en tiempo constante con ADMIN_KEY.
 * Sin ADMIN_KEY (o si es muy corta) el panel queda desactivado.
 * Tras 10 intentos fallidos desde una IP en 15 minutos se bloquea temporalmente.
 */
@Injectable()
export class AdminKeyGuard implements CanActivate {
  private readonly expected: Buffer | null;
  private readonly failures = new Map<string, { count: number; resetAt: number }>();

  constructor(config: ConfigService) {
    const key = config.get<string>('ADMIN_KEY')?.trim();
    this.expected = key && key.length >= MIN_KEY_LENGTH ? this.digest(key) : null;
  }

  canActivate(context: ExecutionContext): boolean {
    if (!this.expected) {
      throw new ServiceUnavailableException(
        `Panel de administración desactivado: configura ADMIN_KEY (mínimo ${MIN_KEY_LENGTH} caracteres).`,
      );
    }
    const req = context.switchToHttp().getRequest<Request>();
    const ip = req.ip ?? 'unknown';
    const now = Date.now();
    const record = this.failures.get(ip);
    if (record && record.resetAt > now && record.count >= MAX_FAILURES) {
      throw new HttpException(
        'Demasiados intentos fallidos. Espera unos minutos.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const header = req.headers['x-admin-key'];
    const provided = Array.isArray(header) ? header[0] : header;
    if (provided && timingSafeEqual(this.digest(provided.trim()), this.expected)) {
      this.failures.delete(ip);
      return true;
    }

    const current = record && record.resetAt > now ? record : { count: 0, resetAt: now + WINDOW_MS };
    current.count++;
    this.failures.set(ip, current);
    throw new UnauthorizedException('Clave de administrador incorrecta');
  }

  private digest(value: string): Buffer {
    return createHash('sha256').update(value).digest();
  }
}
