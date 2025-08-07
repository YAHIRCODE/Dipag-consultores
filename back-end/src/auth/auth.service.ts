// auth/auth.service.ts
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UsuariosService } from '../usuarios/usuarios.service';
import { JwtService } from '@nestjs/jwt'; // Importa el servicio JWT

@Injectable()
export class AuthService {
  constructor(
    private usuariosService: UsuariosService,
    private jwtService: JwtService,
  ) {}

  async loginAdmin(username: string, password: string) {
    const user = await this.usuariosService.findByUsername(username);

    // console.log('Usuario encontrado:', user);
    // console.log(' Password recibido:', password);
    // console.log(' Password en base:', user?.password);
    // console.log(' Rol:', user?.rol);

    if (!user) {
      throw new UnauthorizedException('Usuario no encontrado');
    }

    if (user.password !== password) {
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
}
