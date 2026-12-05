import { IsInt, Max, Min } from 'class-validator';

export class UpdateRadioZonaDto {
  @IsInt()
  @Min(10)
  @Max(100000)
  valor: number;
}
