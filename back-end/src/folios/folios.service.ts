import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Folio } from './folio.entity';
import { Repository, In } from 'typeorm';
import { OpcionMemoria } from '../opciones_memoria/opcion-memoria.entity';

@Injectable()
export class FoliosService {
  constructor(
    @InjectRepository(Folio)
    private folioRepo: Repository<Folio>,
    @InjectRepository(OpcionMemoria)
    private opcionMemoriaRepo: Repository<OpcionMemoria>,
  ) {}

  async create(data: Partial<Folio> & { opciones_memoria?: number[] }) {
    // Extraer opciones_memoria del objeto data
    const { opciones_memoria, ...datosParaFolio } = data;

    // Buscar las opciones
    const opciones =
      opciones_memoria && opciones_memoria.length > 0
        ? await this.opcionMemoriaRepo.find({
            where: {
              id: In(opciones_memoria),
              activo: true,
            },
          })
        : [];

    const nuevoFolio = this.folioRepo.create({
      ...datosParaFolio,
      opcionesMemoria: opciones,
      // NO incluir inicio_expediente aquí
    });

    const folioGuardado = await this.folioRepo.save(nuevoFolio);

    // Si hay opciones, actualizar campo_memoria
    if (opciones.length > 0) {
      const descripcionesMemoria = opciones
        .map((op) => op.descripcion)
        .join(', ');

      await this.folioRepo.update(folioGuardado.id_folio, {
        campo_memoria: descripcionesMemoria,
      });

      return this.folioRepo.findOne({
        where: { id_folio: folioGuardado.id_folio },
        relations: ['usuario', 'empresa', 'opcionesMemoria'],
      });
    }

    return folioGuardado;
  }

  async findAll(user: { id_usuario: number; rol: string }) {
    if (user.rol === 'supervisor') {
      // El supervisor puede ver todos los folios
      return this.folioRepo.find({ relations: ['usuario', 'empresa'] });
    }

    // Si es técnico, solo ve sus propios folios
    return this.folioRepo.find({
      where: { usuario: { id_usuario: user.id_usuario } },
      relations: ['usuario', 'empresa'],
    });
  }

  async findOne(id: number, user: { id_usuario: number; rol: string }) {
    const folio = await this.folioRepo.findOne({
      where: { id_folio: id },
      relations: ['usuario', 'empresa'],
    });

    if (!folio) {
      throw new Error('Folio no encontrado');
    }

    // Si es técnico y no es el dueño => error
    if (
      user.rol === 'tecnico' &&
      folio.usuario.id_usuario !== user.id_usuario
    ) {
      throw new UnauthorizedException('No puedes ver este folio');
    }

    return folio;
  }

  async update(
    id: number,
    userId: number,
    data: Partial<Folio> & { opciones_memoria?: number[] },
  ) {
    const folio = await this.folioRepo.findOne({
      where: { id_folio: id },
      relations: ['usuario', 'opcionesMemoria'],
    });

    if (!folio) {
      throw new Error('Folio no encontrado');
    }

    if (folio.usuario.id_usuario !== userId) {
      throw new UnauthorizedException('No puedes modificar este folio');
    }

    // Si se están actualizando las opciones de memoria
    if (data.opciones_memoria) {
      const opciones = await this.opcionMemoriaRepo.findByIds(
        data.opciones_memoria,
      );
      folio.opcionesMemoria = opciones;

      // Actualizar el campo_memoria con las descripciones concatenadas
      data.campo_memoria = opciones.map((op) => op.descripcion).join(', ');
    }

    // Actualizar el folio
    Object.assign(folio, data);
    await this.folioRepo.save(folio);

    return this.findOne(id, {
      id_usuario: folio.usuario.id_usuario,
      rol: 'tecnico',
    });
  }

  async remove(id: number, userId: number) {
    const folio = await this.folioRepo.findOne({
      where: { id_folio: id },
      relations: ['usuario'],
    });

    if (!folio || folio.usuario.id_usuario !== userId) {
      throw new UnauthorizedException('No puedes eliminar este folio');
    }
    return this.folioRepo.delete(id);
  }

  async getOpcionesMemoria() {
    return this.opcionMemoriaRepo.find({
      where: { activo: true },
      order: { descripcion: 'ASC' },
    });
  }
}
