import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { UsuariosService } from '../usuarios/usuarios.service';
import { JwtService } from '@nestjs/jwt';

const tecnico = {
  id_usuario: 2,
  nombre: 'Tec',
  expediente: 'T-1',
  rol: 'tecnico',
  activo: true,
  bloqueado: false,
  ip: null as string | null,
};

function servicio(porNombre: object | null, porIp: object | null) {
  const usuarios = {
    findByNombreExpedienteIp: jest.fn().mockResolvedValue(porNombre),
    findByIp: jest.fn().mockResolvedValue(porIp),
    ligarIp: jest.fn(),
    registrarAcceso: jest.fn(),
  };
  const jwt = { sign: jest.fn().mockReturnValue('token') };
  return {
    usuarios,
    auth: new AuthService(
      usuarios as unknown as UsuariosService,
      jwt as unknown as JwtService,
    ),
  };
}

describe('acceso por IP', () => {
  it('liga el equipo la primera vez', async () => {
    const { auth, usuarios } = servicio(tecnico, null);
    const r = await auth.registrarEquipo('Tec', 'T-1', '10.0.0.5');
    expect(r.accessToken).toBe('token');
    expect(usuarios.ligarIp).toHaveBeenCalledWith(2, '10.0.0.5');
  });

  it('nunca registra a un administrador', async () => {
    const { auth, usuarios } = servicio({ ...tecnico, rol: 'admin' }, null);
    await expect(
      auth.registrarEquipo('Tec', 'T-1', '10.0.0.5'),
    ).rejects.toThrow(UnauthorizedException);
    expect(usuarios.ligarIp).not.toHaveBeenCalled();
  });

  it('rechaza a quien ya tiene otro equipo', async () => {
    const { auth } = servicio({ ...tecnico, ip: '10.0.0.9' }, null);
    await expect(
      auth.registrarEquipo('Tec', 'T-1', '10.0.0.5'),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('rechaza un equipo que ya es de otra persona', async () => {
    const { auth } = servicio(tecnico, { ...tecnico, id_usuario: 7 });
    await expect(
      auth.registrarEquipo('Tec', 'T-1', '10.0.0.5'),
    ).rejects.toThrow(ConflictException);
  });

  it('no entra desde un equipo sin registrar ni con la cuenta bloqueada', async () => {
    await expect(servicio(null, null).auth.accesoPorIp('x')).resolves.toEqual({
      registrado: false,
    });
    await expect(
      servicio(null, { ...tecnico, bloqueado: true }).auth.accesoPorIp('x'),
    ).rejects.toThrow(UnauthorizedException);
  });
});
