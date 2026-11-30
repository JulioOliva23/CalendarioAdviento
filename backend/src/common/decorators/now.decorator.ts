import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';

/**
 * Devuelve el valor crudo de la cabecera `X-Simulated-Now`.
 * El ClockService decide si se respeta (según ALLOW_TIME_SIMULATION).
 */
export const SimulatedNow = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string | undefined => {
    const req = ctx.switchToHttp().getRequest<Request>();
    const value = req.headers['x-simulated-now'];
    return Array.isArray(value) ? value[0] : value;
  },
);
