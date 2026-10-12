// usuarios/dto/create-usuario.dto.ts
import {
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsEmail,
  IsIn,
  IsInt,
  IsIP,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { PERMISOS } from '../../common/permisos';

export const ROLES_USUARIO = ['admin', 'tecnico', 'supervisor'] as const;

// Quita espacios solo si el valor es texto; si no, lo deja pasar
// para que el validador lo rechace con un 400 en lugar de romper con un 500.
const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateUsuarioDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  @Transform(trim)
  nombre: string;

  // Obligatorio para admin y supervisor (entran con usuario y contraseña)
  @ValidateIf(
    (o: CreateUsuarioDto) => o.rol !== 'tecnico' || o.username !== undefined,
  )
  @IsString()
  @MinLength(3)
  @MaxLength(50)
  @Transform(trim)
  username?: string;

  // Todos los roles entran con contraseña.
  // bcrypt solo lee los primeros 72 bytes, por eso el máximo
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password: string;

  // Obligatorio para técnicos (entran con nombre, expediente y contraseña)
  @ValidateIf(
    (o: CreateUsuarioDto) => o.rol === 'tecnico' || o.expediente !== undefined,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  @Transform(trim)
  expediente?: string;

  @IsOptional()
  @IsIP()
  ip?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  @Transform(trim)
  telefono?: string;

  @IsOptional()
  @IsEmail()
  @Transform(trim)
  email?: string;

  @IsIn(ROLES_USUARIO)
  rol: (typeof ROLES_USUARIO)[number];

  @IsOptional()
  @IsInt()
  id_empresa?: number;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;

  // Páginas/módulos que puede usar este usuario (lista vacía = ninguno)
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsIn(PERMISOS, { each: true })
  permisos?: string[];
}
