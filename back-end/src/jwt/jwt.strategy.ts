// src/jwt/jwt.strategy.ts
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UsuariosService } from '../usuarios/usuarios.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(private readonly usuariosService: UsuariosService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: process.env.JWT_SECRET || 'clave_jwt_segura',
      ignoreExpiration: false,
    });
  }

  async validate(payload: { sub: number; rol: string }) {
    const user = await this.usuariosService.findOne(payload.sub);
    if (!user) {
      throw new UnauthorizedException('Usuario no válido');
    }
    return { id_usuario: user.id_usuario, rol: user.rol };
  }
}
