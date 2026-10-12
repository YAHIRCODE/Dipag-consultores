// texto-processor/dto/procesar-texto.dto.ts
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class ProcesarTextoDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  texto: string;
}
