import {
  BadRequestException,
  ConflictException,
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
import { CadenaTexto } from '../cadenas-texto/cadena-texto.entity';
import { ConfiguracionService } from '../configuracion/configuracion.service';
import { distanciaMetros } from '../common/geo';

@Injectable()
export class FoliosService {
  constructor(
    @InjectRepository(Folio)
    private folioRepo: Repository<Folio>,
    @InjectRepository(OpcionMemoria)
    private opcionMemoriaRepo: Repository<OpcionMemoria>,
    @InjectRepository(CadenaTexto)
    private cadenaRepo: Repository<CadenaTexto>,
    @InjectRepository(Empresa)
    private empresaRepo: Repository<Empresa>,
    private configuracionService: ConfiguracionService,
  ) {}

  /** Crea un folio a partir del DTO; el dueño siempre es el usuario autenticado. */
  async crearParaUsuario(dto: CreateFolioDto, idUsuario: number) {
    const { id_empresa, texto_original, ...resto } = dto;
    if (
      resto.folio_codigo &&
      (await this.folioRepo.existsBy({ folio_codigo: resto.folio_codigo }))
    ) {
      throw new ConflictException(`El folio ${resto.folio_codigo} ya existe`);
    }
    if (
      id_empresa !== undefined &&
      !(await this.empresaRepo.existsBy({ id_empresa, activo: true }))
    ) {
      throw new BadRequestException('La empresa indicada no existe o está inactiva');
    }
    const folio = await this.create({
      ...resto,
      usuario: { id_usuario: idUsuario } as Usuario,
      empresa:
        id_empresa !== undefined ? ({ id_empresa } as Empresa) : undefined,
    });
    if (texto_original) {
      await this.cadenaRepo.save({
        texto_original,
        procesado: true,
        folio: { id_folio: folio.id_folio },
      });
    }
    return folio;
  }

  /** Folio con sus casillas marcadas y la cadena de texto que lo originó. */
  async findDetalle(id: number, user: { id_usuario: number; rol: string }) {
    const folio = await this.findOne(id, user);
    const cadena = await this.cadenaRepo.findOne({
      where: { folio: { id_folio: id } },
    });
    return { ...folio, texto_original: cadena?.texto_original ?? null };
  }

  async getCatalogos() {
    const empresas = await this.empresaRepo.find({
      where: { activo: true },
      select: ['id_empresa', 'nombre'],
      order: { nombre: 'ASC' },
    });
    return { empresas, opciones: await this.getOpcionesMemoria() };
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

  /**
   * Resumen del trabajo de un técnico: cómo va hoy y qué le falta por terminar.
   * Los pendientes salen del más antiguo al más reciente y marcan los que quedaron
   * fuera de zona (misma regla que el reporte por técnico).
   */
  async miTrabajo(idUsuario: number) {
    const radio = await this.configuracionService.getRadioZona();
    const folios = await this.folioRepo.find({
      where: { usuario: { id_usuario: idUsuario } },
      relations: ['empresa'],
      order: { fecha_creacion: 'ASC' },
    });
    const inicioDia = new Date();
    inicioDia.setHours(0, 0, 0, 0);
    const pendientes = folios.filter((f) => f.status !== 'finalizado');
    const deHoy = folios.filter((f) => f.fecha_creacion >= inicioDia);

    return {
      radio_zona_metros: radio,
      hoy: {
        capturados: deHoy.length,
        // Se cuenta al cerrarlo, no al capturarlo
        finalizados: folios.filter(
          (f) => f.status === 'finalizado' && f.fecha_actualizacion >= inicioDia,
        ).length,
        pendientes: deHoy.filter((f) => f.status !== 'finalizado').length,
      },
      total: {
        proceso: folios.filter((f) => f.status === 'proceso').length,
        no_terminado: folios.filter((f) => f.status === 'no terminado').length,
        finalizado: folios.length - pendientes.length,
      },
      pendientes_total: pendientes.length,
      por_terminar: pendientes.slice(0, 20).map((f) => {
        const distancia = distanciaMetros(
          f.ubicacion_tecnico,
          f.ubicacion_domicilio,
        );
        return {
          id_folio: f.id_folio,
          folio_codigo: f.folio_codigo,
          centro_trabajo: f.centro_trabajo,
          tipo_problema: f.tipo_problema,
          status: f.status,
          fecha_creacion: f.fecha_creacion,
          empresa: f.empresa?.nombre ?? null,
          distancia_metros: distancia,
          fuera_de_zona: distancia === null ? null : distancia > radio,
        };
      }),
    };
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
    // La cadena original se conserva, solo se desliga del folio borrado
    await this.cadenaRepo
      .createQueryBuilder()
      .update()
      .set({ folio: () => 'NULL' })
      .where('id_folio = :id', { id })
      .execute();
    return this.folioRepo.delete(id);
  }

  async getOpcionesMemoria() {
    return this.opcionMemoriaRepo.find({
      where: { activo: true },
      order: { descripcion: 'ASC' },
    });
  }
}
