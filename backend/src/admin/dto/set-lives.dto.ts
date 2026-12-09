import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { MAX_LIVES } from '../../participants/participants.service';

/** `{ delta: 1 }` / `{ delta: -1 }` suma o resta; `{ lives: n }` fija el valor. Siempre entre 0 y MAX_LIVES. */
export class SetLivesDto {
  @IsOptional()
  @IsInt({ message: 'delta debe ser un número entero' })
  @Min(-MAX_LIVES, { message: `delta no puede ser menor que -${MAX_LIVES}` })
  @Max(MAX_LIVES, { message: `delta no puede ser mayor que ${MAX_LIVES}` })
  delta?: number;

  @IsOptional()
  @IsInt({ message: 'lives debe ser un número entero' })
  @Min(0, { message: 'lives no puede ser menor que 0' })
  @Max(MAX_LIVES, { message: `lives no puede ser mayor que ${MAX_LIVES}` })
  lives?: number;
}
