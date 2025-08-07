// auth/auth.service.ts
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UsuariosService } from '../usuarios/usuarios.service';
import { JwtService } from '@nestjs/jwt'; // Importa el servicio JWT
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  constructor(
    private usuariosService: UsuariosService,
    private jwtService: JwtService,
  ) {}

  async loginAdmin(username: string, password: string) {
    const user = await this.usuariosService.findByUsername(username);

    if (!user) {
      throw new UnauthorizedException('Usuario no encontrado');
    }

    if (user.password !== password) {
      throw new UnauthorizedException('Contraseña incorrecta');
    }
    const isPasswordMatching = await bcrypt.compare(password, user.password);

    if (!isPasswordMatching) {
      throw new UnauthorizedException('Contraseña incorrecta');
    }

    if (user.rol !== 'admin') {
      throw new UnauthorizedException('No tiene permisos de administrador');
    }
    const payload = {
      sub: user.id_usuario,
      nombre: user.nombre,
      rol: user.rol,
    };

    const token = this.jwtService.sign(payload);

    return {
      accessToken: token,
      mensaje: `Bienvenido admin ${user.nombre ?? 'desconocido'}`,
    };
  }

  async loginTecnico(nombre: string, expediente: string) {
    const user = await this.usuariosService.findByNombreExpedienteIp(
      nombre,
      expediente,
    );

    if (!user || user.rol !== 'tecnico') {
      throw new UnauthorizedException(
        'Técnico no encontrado o datos incorrectos',
      );
    }
    const payload = {
      sub: user.id_usuario,
      nombre: user.nombre,
      rol: user.rol,
    };
    const token = this.jwtService.sign(payload);
    return {
      accessToken: token,
      mensaje: `Bienvenido técnico ${user.nombre}`,
    };
  }

  async loginsupervisor(username: string, password: string) {
    const user = await this.usuariosService.findByUsername(username);

    if (!user) {
      throw new UnauthorizedException('Usuario no encontrado');
    }

    const isPasswordMatching = await bcrypt.compare(password, user.password);

    if (!isPasswordMatching) {
      throw new UnauthorizedException('Contraseña incorrecta');
    }

    if (user.rol !== 'supervisor') {
      throw new UnauthorizedException('No tiene permisos de supervisor');
    }
    const payload = {
      sub: user.id_usuario,
      nombre: user.nombre,
      rol: user.rol,
    };
    const token = this.jwtService.sign(payload);

    return {
      accessToken: token,
      mensaje: `Bienvenido supervisor ${user.nombre ?? 'desconocido'}`,
    };
  }
}
