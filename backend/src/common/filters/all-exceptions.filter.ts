import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Request, Response } from 'express';
import { formatMb, maxAudioSizeMb } from '../evidence-limits';

/** Error de body-parser (`PayloadTooLargeError`, type `entity.too.large`, status 413). */
function isPayloadTooLarge(e: unknown): boolean {
  if (!e || typeof e !== 'object') return false;
  const err = e as { type?: unknown; status?: unknown };
  return err.type === 'entity.too.large' || err.status === 413;
}

interface ErrorBody {
  statusCode: number;
  error: string;
  message: string | string[];
  path: string;
  timestamp: string;
}

/** Normaliza cualquier error a un JSON homogéneo. */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'Error interno del servidor';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const response = exception.getResponse();
      if (typeof response === 'string') {
        message = response;
      } else if (response && typeof response === 'object' && 'message' in response) {
        message = (response as { message: string | string[] }).message;
      } else {
        message = exception.message;
      }
    } else if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      if (exception.code === 'P2025') {
        status = HttpStatus.NOT_FOUND;
        message = 'Recurso no encontrado';
      } else if (exception.code === 'P2002') {
        status = HttpStatus.CONFLICT;
        message = 'El recurso ya existe';
      } else {
        status = HttpStatus.BAD_REQUEST;
        message = `Error de base de datos (${exception.code})`;
      }
    } else if (isPayloadTooLarge(exception)) {
      // body-parser corta antes del controlador: el JSON (data URL en Base64) supera el límite.
      status = HttpStatus.PAYLOAD_TOO_LARGE;
      message = `El archivo es demasiado grande. Tamaño máximo permitido para audios: ${formatMb(maxAudioSizeMb())}.`;
    } else if (exception instanceof Prisma.PrismaClientInitializationError) {
      status = HttpStatus.SERVICE_UNAVAILABLE;
      message = 'No se pudo conectar con la base de datos';
    }

    if (status >= 500) {
      this.logger.error(
        `${req.method} ${req.url}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    const body: ErrorBody = {
      statusCode: status,
      error: HttpStatus[status] ?? 'Error',
      message,
      path: req.url,
      timestamp: new Date().toISOString(),
    };
    res.status(status).json(body);
  }
}
