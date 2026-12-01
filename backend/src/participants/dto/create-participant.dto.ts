import { Transform } from 'class-transformer';
import { IsEmail, IsHexColor, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value;
const normalizeEmail = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

/** Ingreso directo: si el correo ya existe se recupera ese participante; si no, se crea. */
export class LoginParticipantDto {
  @Transform(trim)
  @IsString({ message: 'El nombre es obligatorio' })
  @MinLength(2, { message: 'El nombre debe tener al menos 2 caracteres' })
  @MaxLength(80, { message: 'El nombre no puede superar 80 caracteres' })
  name: string;

  @Transform(normalizeEmail)
  @IsString({ message: 'El correo es obligatorio' })
  @IsEmail({}, { message: 'El correo no es válido' })
  @MaxLength(120)
  email: string;

  @IsOptional()
  @IsHexColor({ message: 'El color de avatar debe ser hexadecimal' })
  avatarColor?: string;

  /**
   * Participante guardado en este dispositivo antes de que el correo fuera obligatorio.
   * Si aún no tiene correo real, se le asigna este (conserva su avance) en vez de crear otro.
   */
  @IsOptional()
  @IsUUID('4', { message: 'Identificador de participante inválido' })
  claimParticipantId?: string;
}
