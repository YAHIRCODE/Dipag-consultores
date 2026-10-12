// auth/dto/login-tecnico.dto.ts
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { Transform } from 'class-transformer';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class LoginTecnicoDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  @Transform(trim)
  nombre: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  @Transform(trim)
  expediente: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(72)
  password: string;
}
