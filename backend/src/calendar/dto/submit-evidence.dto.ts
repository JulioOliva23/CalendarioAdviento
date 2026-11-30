import { EvidenceType } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsEnum, IsString, Matches, MaxLength, MinLength, ValidateIf } from 'class-validator';

export const MIN_TEXT_LENGTH = 15;

export class SubmitEvidenceDto {
  @IsEnum(EvidenceType, { message: 'Tipo de evidencia inválido (PHOTO, AUDIO o TEXT)' })
  type: EvidenceType;

  @ValidateIf((o: SubmitEvidenceDto) => o.type === EvidenceType.TEXT)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'La respuesta escrita es obligatoria' })
  @MinLength(MIN_TEXT_LENGTH, {
    message: `La respuesta debe tener al menos ${MIN_TEXT_LENGTH} caracteres`,
  })
  @MaxLength(2000)
  text?: string;

  @ValidateIf((o: SubmitEvidenceDto) => o.type !== EvidenceType.TEXT)
  @IsString({ message: 'El archivo de la evidencia es obligatorio' })
  @Matches(/^data:(image|audio)\/[\w.+-]+(;[\w.+-]+=[\w.+-]+)*;base64,[A-Za-z0-9+/=]+$/, {
    message: 'La evidencia debe ser una imagen o un audio codificado como data URL',
  })
  dataUrl?: string;
}
