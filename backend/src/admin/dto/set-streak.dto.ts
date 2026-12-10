import { IsBoolean, IsInt, IsOptional, Max, Min } from 'class-validator';

/**
 * `{ streak: n }` fija la racha (0 a 24); `{ restoreFromCompleted: true }` la calcula con los
 * retos completados a tiempo (los únicos que suman racha). Uno de los dos.
 */
export class SetStreakDto {
  @IsOptional()
  @IsInt({ message: 'streak debe ser un número entero' })
  @Min(0, { message: 'streak no puede ser menor que 0' })
  @Max(24, { message: 'streak no puede ser mayor que 24' })
  streak?: number;

  @IsOptional()
  @IsBoolean({ message: 'restoreFromCompleted debe ser true o false' })
  restoreFromCompleted?: boolean;
}
