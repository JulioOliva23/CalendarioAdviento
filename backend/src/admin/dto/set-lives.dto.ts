import { IsBoolean, IsInt, IsOptional, Max, Min } from 'class-validator';
import { MAX_LIVES } from '../../participants/participants.service';

/** Tope absoluto con vidas extra de bonificación (`allowBonus`). */
export const MAX_BONUS_LIVES = 9;

/**
 * Ajuste de vidas desde /admin o /admin2:
 *  - `{ delta: 1 }` / `{ delta: -1 }` suma o resta; `{ lives: n }` fija el valor.
 *    Siempre entre 0 y MAX_LIVES, salvo `allowBonus: true` (vidas extra, hasta MAX_BONUS_LIVES).
 *  - `restoreLostSpheres: true` descamufla las esferas «perdidas» sin completar (puede ir solo).
 */
export class SetLivesDto {
  @IsOptional()
  @IsInt({ message: 'delta debe ser un número entero' })
  @Min(-MAX_LIVES, { message: `delta no puede ser menor que -${MAX_LIVES}` })
  @Max(MAX_LIVES, { message: `delta no puede ser mayor que ${MAX_LIVES}` })
  delta?: number;

  @IsOptional()
  @IsInt({ message: 'lives debe ser un número entero' })
  @Min(0, { message: 'lives no puede ser menor que 0' })
  @Max(MAX_BONUS_LIVES, { message: `lives no puede ser mayor que ${MAX_BONUS_LIVES}` })
  lives?: number;

  @IsOptional()
  @IsBoolean({ message: 'allowBonus debe ser true o false' })
  allowBonus?: boolean;

  @IsOptional()
  @IsBoolean({ message: 'restoreLostSpheres debe ser true o false' })
  restoreLostSpheres?: boolean;
}

/** `+1` vida a todos los participantes (contingencia). Con `allowBonus` no se respeta el tope de 3. */
export class BulkLivesDto {
  @IsOptional()
  @IsBoolean({ message: 'allowBonus debe ser true o false' })
  allowBonus?: boolean;
}
