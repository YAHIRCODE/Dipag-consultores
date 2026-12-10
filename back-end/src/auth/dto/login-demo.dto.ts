import { IsIn } from 'class-validator';
import { ROLES_DEMO, type RolDemo } from '../../common/demo';

// Demo pública: solo se elige el rol; la cuenta la decide la API
export class LoginDemoDto {
  @IsIn(ROLES_DEMO)
  rol: RolDemo;
}
