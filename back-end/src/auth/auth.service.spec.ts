import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { UsuariosService } from '../usuarios/usuarios.service';
import { Usuario } from '../usuarios/usuario.entity';

describe('AuthService', () => {
  let service: AuthService;
  const usuarios = {
    findByUsername: jest.fn(),
    findByNombreExpedienteIp: jest.fn(),
    registrarFallo: jest.fn(),
    registrarAcceso: jest.fn(),
  };
  const jwt = { sign: jest.fn().mockReturnValue('token-falso') };

  const crearUsuario = (extra: Partial<Usuario> = {}) =>
    ({
      id_usuario: 1,
      nombre: 'Ana',
      rol: 'admin',
      password: bcrypt.hashSync('secreto123', 4),
      activo: true,
      bloqueado: false,
      intentos_fallidos: 0,
      ...extra,
    }) as Usuario;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsuariosService, useValue: usuarios },
        { provide: JwtService, useValue: jwt },
      ],
    }).compile();
    service = module.get(AuthService);
  });

  describe('loginAdmin', () => {
    it('devuelve token con credenciales correctas y registra el acceso', async () => {
      usuarios.findByUsername.mockResolvedValue(crearUsuario());
      const r = await service.loginAdmin('ana', 'secreto123');
      expect(r.accessToken).toBe('token-falso');
      expect(r.mensaje).toBe('Bienvenido admin Ana');
      expect(usuarios.registrarAcceso).toHaveBeenCalledWith(1);
    });

    it('rechaza a un usuario que no es admin', async () => {
      usuarios.findByUsername.mockResolvedValue(
        crearUsuario({ rol: 'tecnico' }),
      );
      await expect(service.loginAdmin('ana', 'secreto123')).rejects.toThrow(
        UnauthorizedException,
      );
      expect(jwt.sign).not.toHaveBeenCalled();
    });

    it('rechaza usuario inexistente sin contar intentos', async () => {
      usuarios.findByUsername.mockResolvedValue(null);
      await expect(service.loginAdmin('nadie', 'x')).rejects.toThrow(
        UnauthorizedException,
      );
      expect(usuarios.registrarFallo).not.toHaveBeenCalled();
    });

    it('con contraseña incorrecta registra el fallo', async () => {
      const user = crearUsuario();
      usuarios.findByUsername.mockResolvedValue(user);
      await expect(service.loginAdmin('ana', 'mala')).rejects.toThrow(
        UnauthorizedException,
      );
      expect(usuarios.registrarFallo).toHaveBeenCalledWith(user, 5);
    });

    it('rechaza cuentas bloqueadas aunque la contraseña sea correcta', async () => {
      usuarios.findByUsername.mockResolvedValue(
        crearUsuario({ bloqueado: true }),
      );
      await expect(service.loginAdmin('ana', 'secreto123')).rejects.toThrow(
        /bloqueada/,
      );
    });

    it('rechaza cuentas desactivadas', async () => {
      usuarios.findByUsername.mockResolvedValue(
        crearUsuario({ activo: false }),
      );
      await expect(service.loginAdmin('ana', 'secreto123')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('usa el mismo mensaje para usuario inexistente y contraseña incorrecta', async () => {
      usuarios.findByUsername.mockResolvedValueOnce(null);
      const a = await service.loginAdmin('x', 'y').catch((e: Error) => e);
      usuarios.findByUsername.mockResolvedValueOnce(crearUsuario());
      const b = await service.loginAdmin('ana', 'mala').catch((e: Error) => e);
      expect((a as Error).message).toBe((b as Error).message);
    });
  });

  describe('loginsupervisor', () => {
    it('rechaza a un admin que intenta entrar como supervisor', async () => {
      usuarios.findByUsername.mockResolvedValue(crearUsuario());
      await expect(
        service.loginsupervisor('ana', 'secreto123'),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('loginTecnico', () => {
    const tecnico = (extra: Partial<Usuario> = {}) =>
      crearUsuario({ rol: 'tecnico', expediente: 'E1', ...extra });

    it('permite entrar a un técnico con la contraseña correcta', async () => {
      usuarios.findByNombreExpedienteIp.mockResolvedValue(tecnico());
      const r = await service.loginTecnico('Luis', 'E1', 'secreto123');
      expect(r.accessToken).toBe('token-falso');
      expect(r.mensaje).toBe('Bienvenido técnico Ana (expediente E1)');
      expect(usuarios.registrarAcceso).toHaveBeenCalledWith(1);
    });

    it('rechaza una contraseña incorrecta y cuenta el intento', async () => {
      const user = tecnico();
      usuarios.findByNombreExpedienteIp.mockResolvedValue(user);
      await expect(service.loginTecnico('Luis', 'E1', 'mala')).rejects.toThrow(
        UnauthorizedException,
      );
      expect(usuarios.registrarFallo).toHaveBeenCalledWith(user, 5);
    });

    it('rechaza a un técnico que aún no tiene contraseña', async () => {
      usuarios.findByNombreExpedienteIp.mockResolvedValue(
        tecnico({ password: null as unknown as string }),
      );
      await expect(
        service.loginTecnico('Luis', 'E1', 'secreto123'),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('rechaza si no existe o no es técnico', async () => {
      usuarios.findByNombreExpedienteIp.mockResolvedValue(null);
      await expect(
        service.loginTecnico('x', 'y', 'secreto123'),
      ).rejects.toThrow(UnauthorizedException);
      usuarios.findByNombreExpedienteIp.mockResolvedValue(crearUsuario());
      await expect(
        service.loginTecnico('x', 'y', 'secreto123'),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('rechaza técnicos desactivados o bloqueados', async () => {
      usuarios.findByNombreExpedienteIp.mockResolvedValue(
        tecnico({ activo: false }),
      );
      await expect(
        service.loginTecnico('Luis', 'E1', 'secreto123'),
      ).rejects.toThrow(UnauthorizedException);
      usuarios.findByNombreExpedienteIp.mockResolvedValue(
        tecnico({ bloqueado: true }),
      );
      await expect(
        service.loginTecnico('Luis', 'E1', 'secreto123'),
      ).rejects.toThrow(/bloqueada/);
    });
  });
});
