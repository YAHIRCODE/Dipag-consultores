// folios/dto/create-folio.dto.ts
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { Transform } from 'class-transformer';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

// El técnico dueño del folio sale del token, nunca del cuerpo de la petición
export class CreateFolioDto {
  // Cadena pegada por el técnico; se guarda en su propia tabla
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  texto_original?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  @Transform(trim)
  folio_codigo?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  @Transform(trim)
  tipo_problema: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  @Transform(trim)
  telefono_cliente: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  @Transform(trim)
  centro_trabajo: string;

  @IsString()
  @IsNotEmpty()
  @Transform(trim)
  ubicacion_domicilio: string;

  @IsString()
  @IsNotEmpty()
  @Transform(trim)
  ubicacion_terminal: string;

  @IsString()
  @IsNotEmpty()
  @Transform(trim)
  ubicacion_tecnico: string;

  @IsOptional()
  @IsBoolean()
  uso_app?: boolean;

  @IsOptional()
  @IsInt()
  id_empresa?: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsInt({ each: true })
  opciones_memoria?: number[];
}
