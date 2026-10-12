// folios/dto/crear-desde-texto.dto.ts
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CrearDesdeTextoDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  texto: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  tipo_problema?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsInt({ each: true })
  opciones_memoria?: number[];
}
