// folios/dto/update-folio.dto.ts
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { Transform } from 'class-transformer';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export const STATUS_FOLIO = ['proceso', 'finalizado', 'no terminado'] as const;

// Todo opcional. No incluye usuario ni folio_codigo: el dueño y el código no se cambian
export class UpdateFolioDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  @Transform(trim)
  tipo_problema?: string;

  @ValidateIf((_, v) => v !== undefined)
  @IsIn(STATUS_FOLIO)
  status?: (typeof STATUS_FOLIO)[number];

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  @Transform(trim)
  telefono_cliente?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  @Transform(trim)
  centro_trabajo?: string;

  @IsOptional()
  @IsString()
  @Transform(trim)
  ubicacion_domicilio?: string;

  @IsOptional()
  @IsString()
  @Transform(trim)
  ubicacion_terminal?: string;

  @IsOptional()
  @IsString()
  @Transform(trim)
  ubicacion_tecnico?: string;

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
