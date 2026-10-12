import { IsInt, Max, Min } from 'class-validator';

export class UpdateLimiteFoliosDto {
  @IsInt()
  @Min(1)
  @Max(100)
  valor: number;
}
