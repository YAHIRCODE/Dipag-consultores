import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Empresa } from './empresa.entity';
import { Repository } from 'typeorm';
import { CreateEmpresaDto } from './dto/create-empresa.dto';
import { UpdateEmpresaDto } from './dto/update-empresa.dto';

@Injectable()
export class EmpresasService {
  constructor(
    @InjectRepository(Empresa)
    private readonly empresaRepo: Repository<Empresa>,
  ) {}
  create(data: CreateEmpresaDto) {
    const nuevaEmpresa = this.empresaRepo.create(data);
    return this.empresaRepo.save(nuevaEmpresa);
  }
  findAll() {
    return this.empresaRepo.find();
  }
  findOne(id: number) {
    return this.empresaRepo.findOne({ where: { id_empresa: id } });
  }
  async update(id: number, data: UpdateEmpresaDto) {
    if (Object.keys(data).length > 0) {
      await this.empresaRepo.update(id, data);
    }
    const empresa = await this.findOne(id);
    if (!empresa) throw new NotFoundException('Empresa no encontrada');
    return empresa;
  }
  remove(id: number) {
    return this.empresaRepo.delete(id);
  }
}
