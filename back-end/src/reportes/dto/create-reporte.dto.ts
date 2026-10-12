// reportes/dto/create-reporte.dto.ts
import {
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

// El usuario y la fecha del reporte los pone el servidor, no el cliente
export class CreateReporteDto {
  @IsInt()
  id_folio: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  @Transform(trim)
  calificacion: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  @Transform(trim)
  observaciones: string;
}

export class UpdateReporteDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  @Transform(trim)
  calificacion?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  @Transform(trim)
  observaciones?: string;

  @IsOptional()
  @IsBoolean()
  exportado?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  formato_exportado?: string;
}
