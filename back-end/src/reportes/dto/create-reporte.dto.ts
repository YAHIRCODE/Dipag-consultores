import { IsArray, IsString, IsNotEmpty } from 'class-validator';

export class CreateFolioDto {
  @IsArray()
  @IsNotEmpty()
  opciones_memoria: string[];

  // Otros campos como:
  @IsString()
  tipo_problema: string;

  // ...
}
