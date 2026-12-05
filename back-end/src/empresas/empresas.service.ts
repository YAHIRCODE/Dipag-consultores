import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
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
  private async exigirNombreLibre(nombre?: string, idPropio?: number) {
    if (!nombre) return;
    const otra = await this.empresaRepo.findOne({ where: { nombre } });
    if (otra && otra.id_empresa !== idPropio) {
      throw new ConflictException('Ya existe una empresa con ese nombre');
    }
  }

  async create(data: CreateEmpresaDto) {
    await this.exigirNombreLibre(data.nombre);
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
    if (data.nombre === null || data.expediente === null) {
      throw new BadRequestException('Nombre y expediente son obligatorios');
    }
    await this.exigirNombreLibre(data.nombre, id);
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
