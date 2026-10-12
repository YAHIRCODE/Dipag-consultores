// empresas/dto/update-empresa.dto.ts
import {
  IsBoolean,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { Transform } from 'class-transformer';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class UpdateEmpresaDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  @Transform(trim)
  nombre?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  @Transform(trim)
  expediente?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  @Transform(trim)
  direccion?: string;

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
  @IsString()
  @MaxLength(100)
  @Transform(trim)
  contacto_principal?: string;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}
