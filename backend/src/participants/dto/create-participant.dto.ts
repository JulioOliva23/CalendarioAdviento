import { Transform } from 'class-transformer';
import { IsEmail, IsHexColor, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateParticipantDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'El nombre o apodo es obligatorio' })
  @MaxLength(40)
  name: string;

  @Transform(({ value }) => (typeof value === 'string' && value.trim() === '' ? undefined : trim({ value })))
  @IsOptional()
  @IsEmail({}, { message: 'El correo no es válido' })
  @MaxLength(120)
  email?: string;

  @IsOptional()
  @IsHexColor({ message: 'El color de avatar debe ser hexadecimal' })
  avatarColor?: string;
}
