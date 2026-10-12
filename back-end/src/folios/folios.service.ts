import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Folio } from './folio.entity';
import { Repository, In } from 'typeorm';
import { OpcionMemoria } from '../opciones_memoria/opcion-memoria.entity';
import { Usuario } from '../usuarios/usuario.entity';
import { Empresa } from '../empresas/empresa.entity';
import { CreateFolioDto } from './dto/create-folio.dto';
import { UpdateFolioDto } from './dto/update-folio.dto';

@Injectable()
export class FoliosService {
  constructor(
    @InjectRepository(Folio)
    private folioRepo: Repository<Folio>,
    @InjectRepository(OpcionMemoria)
    private opcionMemoriaRepo: Repository<OpcionMemoria>,
  ) {}

  /** Crea un folio a partir del DTO; el dueño siempre es el usuario autenticado. */
  crearParaUsuario(dto: CreateFolioDto, idUsuario: number) {
    const { id_empresa, ...resto } = dto;
    return this.create({
      ...resto,
      usuario: { id_usuario: idUsuario } as Usuario,
      empresa:
        id_empresa !== undefined ? ({ id_empresa } as Empresa) : undefined,
    });
  }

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

      return this.folioRepo.findOneOrFail({
        where: { id_folio: folioGuardado.id_folio },
        relations: ['usuario', 'empresa', 'opcionesMemoria'],
      });
    }

    return folioGuardado;
  }

  async findAll(user: { id_usuario: number; rol: string }) {
    if (user.rol !== 'tecnico') {
      // Admin y supervisor ven todos los folios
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
      throw new NotFoundException('Folio no encontrado');
    }

    // Si es técnico y no es el dueño => error
    if (
      user.rol === 'tecnico' &&
      folio.usuario.id_usuario !== user.id_usuario
    ) {
      throw new ForbiddenException('No puedes ver este folio');
    }

    return folio;
  }

  async update(id: number, userId: number, data: UpdateFolioDto) {
    const folio = await this.folioRepo.findOne({
      where: { id_folio: id },
      relations: ['usuario', 'opcionesMemoria'],
    });

    if (!folio) {
      throw new NotFoundException('Folio no encontrado');
    }

    if (folio.usuario.id_usuario !== userId) {
      throw new ForbiddenException('No puedes modificar este folio');
    }

    const { opciones_memoria, id_empresa, ...cambios } = data;

    // Si se están actualizando las opciones de memoria
    if (opciones_memoria) {
      const opciones = await this.opcionMemoriaRepo.find({
        where: { id: In(opciones_memoria), activo: true },
      });
      folio.opcionesMemoria = opciones;

      // Actualizar el campo_memoria con las descripciones concatenadas
      folio.campo_memoria = opciones.map((op) => op.descripcion).join(', ');
    }

    if (id_empresa !== undefined) {
      folio.empresa = { id_empresa } as Empresa;
    }

    // Solo se copian los campos permitidos por el DTO
    Object.assign(folio, cambios);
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
      throw new ForbiddenException('No puedes eliminar este folio');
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
