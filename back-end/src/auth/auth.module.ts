import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { UsuariosModule } from '../usuarios/usuarios.module'; //  Bien hecho
import { JwtCustomModule } from '../jwt/jwt.module';

@Module({
  imports: [
    UsuariosModule,
    JwtCustomModule, // 👈 Aquí usas tu módulo personalizado
  ],
  controllers: [AuthController],
  providers: [AuthService],
  exports: [AuthService],
})
export class AuthModule {}
