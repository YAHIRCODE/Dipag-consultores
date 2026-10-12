// usuarios/dto/update-usuario.dto.ts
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
} from 'class-validator';
import { Transform } from 'class-transformer';
import { PERMISOS } from '../../common/permisos';
import { ROLES_USUARIO } from './create-usuario.dto';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

// Igual que el de creación, pero TODO es opcional: en un PUT solo se manda lo que cambia.
export class UpdateUsuarioDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  @Transform(trim)
  nombre?: string;

  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(50)
  @Transform(trim)
  username?: string;

  @IsOptional()
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password?: string;

  @IsOptional()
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

  @IsOptional()
  @IsIn(ROLES_USUARIO)
  rol?: (typeof ROLES_USUARIO)[number];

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

  // Permite al admin desbloquear (o bloquear) una cuenta
  @IsOptional()
  @IsBoolean()
  bloqueado?: boolean;
}
