import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Empresa } from './empresa.entity';
import { Repository } from 'typeorm';

@Injectable()
export class EmpresasService {
  constructor(
    @InjectRepository(Empresa)
    private readonly empresaRepo: Repository<Empresa>,
  ) {}
  create(data: Partial<Empresa>) {
    const nuevaEmpresa = this.empresaRepo.create(data);
    return this.empresaRepo.save(nuevaEmpresa);
  }
  findAll() {
    return this.empresaRepo.find();
  }
  findOne(id: number) {
    return this.empresaRepo.findOne({ where: { id_empresa: id } });
  }
  update(id: number, data: Partial<Empresa>) {
    return this.empresaRepo.update(id, data).then(() => this.findOne(id));
  }
  remove(id: number) {
    return this.empresaRepo.delete(id);
  }
}
