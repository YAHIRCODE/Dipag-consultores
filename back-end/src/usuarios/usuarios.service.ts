import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Usuario } from './usuario.entity';

@Injectable()
export class UsuariosService {
  constructor(
    @InjectRepository(Usuario)
    private usuarioRepo: Repository<Usuario>,
  ) {}

  async create(data: Partial<Usuario>) {
    const nuevo = this.usuarioRepo.create(data);
    return this.usuarioRepo.save(nuevo);
  }

  async findByUsername(username: string) {
    return this.usuarioRepo.findOne({ where: { username } });
  }

  async findByExpedienteAndIp(
    expediente: string,
    ip: string,
    username: string,
  ) {
    return this.usuarioRepo.findOne({ where: { expediente, username } });
  }
  async findByNombreExpedienteIp(nombre: string, expediente: string) {
    return this.usuarioRepo.findOne({ where: { nombre, expediente } });
  }
  async findAll() {
    return this.usuarioRepo.find();
  }
  async findOne(id: number) {
    return this.usuarioRepo.findOne({ where: { id_usuario: id } });
  }

  async update(id: number, data: Partial<Usuario>) {
    await this.usuarioRepo.update(id, data);
    return this.findOne(id);
  }

  async remove(id: number) {
    return this.usuarioRepo.delete(id);
  }
}
