import { EvidenceType } from '@prisma/client';
import { IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

/** Edición de un día desde /admin2. Las evidencias ya enviadas no se tocan. */
export class UpdateDayDto {
  @IsOptional()
  @IsString({ message: 'challenge debe ser texto' })
  @MinLength(3, { message: 'La consigna del reto es demasiado corta' })
  @MaxLength(1500, { message: 'La consigna del reto no puede superar 1500 caracteres' })
  challenge?: string;

  /** Texto del pasaje / versículo (`verse`). */
  @IsOptional()
  @IsString({ message: 'passage debe ser texto' })
  @MinLength(3, { message: 'El pasaje es demasiado corto' })
  @MaxLength(2000, { message: 'El pasaje no puede superar 2000 caracteres' })
  passage?: string;

  /** Cita bíblica (p. ej. «Lucas 2:6»). */
  @IsOptional()
  @IsString({ message: 'reference debe ser texto' })
  @MinLength(2, { message: 'La cita es demasiado corta' })
  @MaxLength(120, { message: 'La cita no puede superar 120 caracteres' })
  reference?: string;

  @IsOptional()
  @IsIn(['TEXT', 'PHOTO', 'AUDIO'], { message: 'evidenceType debe ser TEXT, PHOTO o AUDIO' })
  evidenceType?: EvidenceType;
}
