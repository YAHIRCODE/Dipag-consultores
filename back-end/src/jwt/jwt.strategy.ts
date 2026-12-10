// src/jwt/jwt.strategy.ts
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UsuariosService } from '../usuarios/usuarios.service';
import { permisosEfectivos } from '../common/permisos';
import { demoPublico } from '../common/demo';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    private readonly usuariosService: UsuariosService,
    config: ConfigService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: config.getOrThrow<string>('JWT_SECRET'),
      ignoreExpiration: false,
    });
  }

  async validate(payload: { sub: number; rol: string; demo?: boolean }) {
    // Si se apaga la demo pública, sus sesiones dejan de valer
    if (payload.demo && !demoPublico()) {
      throw new UnauthorizedException('La demo pública no está activa');
    }
    const user = await this.usuariosService.findOne(payload.sub);
    // Un usuario desactivado o bloqueado pierde acceso aunque su token siga vigente
    if (!user || !user.activo || user.bloqueado) {
      throw new UnauthorizedException('Usuario no válido');
    }
    return {
      id_usuario: user.id_usuario,
      rol: user.rol,
      nombre: user.nombre,
      expediente: user.expediente,
      permisos: permisosEfectivos(user.rol, user.permisos),
      demo: payload.demo === true,
    };
  }
}
