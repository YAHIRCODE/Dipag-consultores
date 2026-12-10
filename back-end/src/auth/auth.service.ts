// auth/auth.service.ts
import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { UsuariosService } from '../usuarios/usuarios.service';
import { JwtService } from '@nestjs/jwt'; // Importa el servicio JWT
import * as bcrypt from 'bcrypt';
import { Usuario } from '../usuarios/usuario.entity';
import { permisosEfectivos } from '../common/permisos';
import {
  CUENTAS_DEMO,
  DURACION_SESION_DEMO,
  type RolDemo,
} from '../common/demo';

const MAX_INTENTOS_FALLIDOS = 5;

@Injectable()
export class AuthService {
  constructor(
    private usuariosService: UsuariosService,
    private jwtService: JwtService,
  ) {}

  async loginAdmin(username: string, password: string) {
    const user = await this.usuariosService.findByUsername(username);
    await this.validarCredenciales(user, password, 'admin');
    return {
      accessToken: this.firmarToken(user!),
      mensaje: this.mensajeBienvenida('admin', user!),
      permisos: permisosEfectivos(user!.rol, user!.permisos),
    };
  }

  async loginTecnico(nombre: string, expediente: string, password: string) {
    const user = await this.usuariosService.findByNombreExpedienteIp(
      nombre,
      expediente,
    );
    await this.validarCredenciales(user, password, 'tecnico');
    return {
      accessToken: this.firmarToken(user!),
      mensaje: this.mensajeBienvenida('técnico', user!),
      permisos: permisosEfectivos(user!.rol, user!.permisos),
    };
  }

  async loginsupervisor(username: string, password: string) {
    const user = await this.usuariosService.findByUsername(username);
    await this.validarCredenciales(user, password, 'supervisor');
    return {
      accessToken: this.firmarToken(user!),
      mensaje: this.mensajeBienvenida('supervisor', user!),
      permisos: permisosEfectivos(user!.rol, user!.permisos),
    };
  }

  /**
   * Demo pública: entra sin contraseña con la cuenta de prueba del rol.
   * El token lleva demo: true, que deja en solo lectura usuarios y empresas.
   */
  async loginDemo(rol: RolDemo) {
    const user = await this.usuariosService.findCuentaDemo(CUENTAS_DEMO[rol]);
    if (!user || user.rol !== rol) {
      throw new NotFoundException(
        'La cuenta de demostración no está disponible',
      );
    }
    // Un visitante no puede dejar la demo inservible: la cuenta se restaura al entrar
    await this.usuariosService.restaurarCuentaDemo(user.id_usuario);
    await this.usuariosService.registrarAcceso(user.id_usuario);
    const nombreRol = rol === 'tecnico' ? 'técnico' : rol;
    return {
      accessToken: this.jwtService.sign(
        {
          sub: user.id_usuario,
          nombre: user.nombre,
          rol: user.rol,
          demo: true,
        },
        { expiresIn: DURACION_SESION_DEMO },
      ),
      mensaje: this.mensajeBienvenida(nombreRol, user),
      permisos: permisosEfectivos(user.rol, null),
    };
  }

  // Acceso por IP (técnico y supervisor). El administrador siempre usa contraseña.

  /** Entra sin pedir datos si el equipo ya está registrado. */
  async accesoPorIp(ip: string) {
    const user = await this.usuariosService.findByIp(ip);
    if (!user) return { registrado: false as const };
    this.verificarCuentaActiva(user);
    return this.sesionPorIp(user);
  }

  /** Primera vez: con nombre y expediente se liga el equipo al usuario. */
  async registrarEquipo(nombre: string, expediente: string, ip: string) {
    const user = await this.usuariosService.findByNombreExpedienteIp(
      nombre,
      expediente,
    );
    if (!user || user.rol === 'admin' || (user.ip && user.ip !== ip)) {
      throw new UnauthorizedException(
        'No se pudo registrar. Revisa los datos o pide al administrador que libere tu equipo',
      );
    }
    this.verificarCuentaActiva(user);
    const dueno = await this.usuariosService.findByIp(ip);
    if (dueno && dueno.id_usuario !== user.id_usuario) {
      throw new ConflictException(
        'Este equipo ya está registrado a otro usuario. El administrador puede liberarlo',
      );
    }
    await this.usuariosService.ligarIp(user.id_usuario, ip);
    return this.sesionPorIp(user);
  }

  private async sesionPorIp(user: Usuario) {
    await this.usuariosService.registrarAcceso(user.id_usuario);
    const rol = user.rol === 'tecnico' ? 'técnico' : user.rol;
    return {
      registrado: true as const,
      accessToken: this.firmarToken(user),
      mensaje: this.mensajeBienvenida(rol, user),
    };
  }

  /**
   * Comprueba rol y contraseña de un usuario ya buscado (admin, supervisor o técnico).
   * Cuenta los intentos fallidos y bloquea la cuenta al llegar a MAX_INTENTOS_FALLIDOS.
   * Siempre responde el mismo mensaje para no revelar si el usuario existe o
   * si el fallo fue la contraseña o el rol.
   */
  private async validarCredenciales(
    user: Usuario | null,
    password: string,
    rolEsperado: Usuario['rol'],
  ): Promise<void> {
    const credencialesIncorrectas = new UnauthorizedException(
      'Credenciales incorrectas, intenta de nuevo',
    );

    if (!user || user.rol !== rolEsperado || !user.password) {
      throw credencialesIncorrectas;
    }

    const coincide = await bcrypt.compare(password, user.password);
    if (!coincide) {
      await this.usuariosService.registrarFallo(user, MAX_INTENTOS_FALLIDOS);
      throw credencialesIncorrectas;
    }

    this.verificarCuentaActiva(user);
    await this.usuariosService.registrarAcceso(user.id_usuario);
  }

  /** Ej.: "Bienvenido técnico Luis Pérez (expediente E1234)". Sin expediente, solo el nombre. */
  private mensajeBienvenida(rol: string, user: Usuario) {
    const nombre = user.nombre ?? 'desconocido';
    const expediente = user.expediente
      ? ` (expediente ${user.expediente})`
      : '';
    return `Bienvenido ${rol} ${nombre}${expediente}`;
  }

  private verificarCuentaActiva(user: Usuario) {
    if (!user.activo || user.bloqueado) {
      throw new UnauthorizedException(
        'Cuenta desactivada o bloqueada, contacta al administrador',
      );
    }
  }

  private firmarToken(user: Usuario) {
    return this.jwtService.sign({
      sub: user.id_usuario,
      nombre: user.nombre,
      rol: user.rol,
    });
  }
}
