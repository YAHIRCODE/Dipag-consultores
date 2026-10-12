import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Usuario } from './usuario.entity';
import { Empresa } from '../empresas/empresa.entity';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsuariosService {
  constructor(
    @InjectRepository(Usuario)
    private usuarioRepo: Repository<Usuario>,
  ) {}

  hashPassword(password: string) {
    return bcrypt.hash(password, 10);
  }

  async create(data: CreateUsuarioDto) {
    // El DTO trae id_empresa; la entidad espera la relación empresa
    const { id_empresa, ...resto } = data;
    const nuevo = this.usuarioRepo.create({
      ...resto,
      ...(id_empresa !== undefined && { empresa: { id_empresa } }),
    });
    nuevo.password = await this.hashPassword(data.password);
    const guardado = await this.usuarioRepo.save(nuevo);
    // Se vuelve a leer para no devolver el hash (password es select: false)
    return this.findOne(guardado.id_usuario);
  }

  // El login es el único lugar que necesita la contraseña, por eso se pide con addSelect
  async findByUsername(username: string) {
    if (!username) return null;
    return this.usuarioRepo
      .createQueryBuilder('usuario')
      .addSelect('usuario.password')
      .where('usuario.username = :username', { username })
      .getOne();
  }

  async findByExpedienteAndIp(
    expediente: string,
    ip: string,
    username: string,
  ) {
    return this.usuarioRepo.findOne({ where: { expediente, username } });
  }
  /** Suma un intento fallido y bloquea la cuenta si se alcanza el máximo. */
  async registrarFallo(user: Usuario, maxIntentos: number) {
    await this.usuarioRepo.increment(
      { id_usuario: user.id_usuario },
      'intentos_fallidos',
      1,
    );
    if (user.intentos_fallidos + 1 >= maxIntentos) {
      await this.usuarioRepo.update(user.id_usuario, { bloqueado: true });
    }
  }

  /** Login correcto: reinicia los intentos y guarda la fecha del último acceso. */
  async registrarAcceso(id: number) {
    await this.usuarioRepo.update(id, {
      intentos_fallidos: 0,
      ultimo_acceso: new Date(),
    });
  }

  async findByNombreExpedienteIp(nombre: string, expediente: string) {
    // TypeORM ignora las condiciones con undefined: sin esta guarda devolvería el primer usuario de la tabla
    if (!nombre || !expediente) return null;
    return this.usuarioRepo
      .createQueryBuilder('usuario')
      .addSelect('usuario.password')
      .where('usuario.nombre = :nombre', { nombre })
      .andWhere('usuario.expediente = :expediente', { expediente })
      .getOne();
  }
  async findAll() {
    return this.usuarioRepo.find();
  }
  async findOne(id: number) {
    return this.usuarioRepo.findOne({ where: { id_usuario: id } });
  }

  async update(id: number, data: UpdateUsuarioDto) {
    const { id_empresa, ...resto } = data;
    const cambios: Partial<Usuario> = {
      ...resto,
      ...(id_empresa !== undefined && { empresa: { id_empresa } as Empresa }),
    };
    if (cambios.password) {
      cambios.password = await this.hashPassword(cambios.password);
    }
    // Al desbloquear a mano, también se reinician los intentos fallidos
    if (data.bloqueado === false) {
      cambios.intentos_fallidos = 0;
    }
    await this.usuarioRepo.update(id, cambios);
    const actualizado = await this.findOne(id);
    if (!actualizado) {
      throw new NotFoundException('Usuario no encontrado');
    }
    return actualizado;
  }

  async remove(id: number) {
    return this.usuarioRepo.delete(id);
  }
}
