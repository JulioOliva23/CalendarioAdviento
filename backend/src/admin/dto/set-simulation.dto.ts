import { IsBoolean, IsOptional } from 'class-validator';

/** `{ canSimulate: true | false }`; sin cuerpo (o sin el campo) alterna el valor actual. */
export class SetSimulationDto {
  @IsOptional()
  @IsBoolean({ message: 'canSimulate debe ser true o false' })
  canSimulate?: boolean;
}
