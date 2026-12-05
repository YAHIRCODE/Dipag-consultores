import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  FindOptionsWhere,
  IsNull,
  MoreThanOrEqual,
  Repository,
} from 'typeorm';
import { Folio } from '../folios/folio.entity';
import { ConfiguracionService } from '../configuracion/configuracion.service';
import { calificar, distanciaMetros } from '../common/geo';

export type Periodo = 'hoy' | 'todo';

const porcentaje = (parte: number, total: number) =>
  total > 0 ? Number(((parte / total) * 100).toFixed(2)) : 0;

@Injectable()
export class ReportesAvanzadosService {
  constructor(
    @InjectRepository(Folio)
    private folioRepo: Repository<Folio>,
    private configuracionService: ConfiguracionService,
  ) {}

  private folios(periodo: Periodo, where: FindOptionsWhere<Folio> = {}) {
    const inicio = new Date();
    inicio.setHours(0, 0, 0, 0);
    return this.folioRepo.find({
      where: {
        ...where,
        ...(periodo === 'hoy' && { fecha_creacion: MoreThanOrEqual(inicio) }),
      },
      relations: ['usuario', 'empresa'],
      order: { fecha_creacion: 'DESC' },
    });
  }

  private agrupar<K>(folios: Folio[], clave: (f: Folio) => K) {
    const grupos = new Map<K, Folio[]>();
    for (const f of folios) {
      const k = clave(f);
      grupos.set(k, [...(grupos.get(k) ?? []), f]);
    }
    return [...grupos.entries()].sort((a, b) => b[1].length - a[1].length);
  }

  // id 0 representa a los folios sin empresa
  private deEmpresa(id: number): FindOptionsWhere<Folio> {
    return { empresa: id ? { id_empresa: id } : IsNull() };
  }

  // NIVEL 1: folios por centro de trabajo
  async reportePorCentroTrabajo(periodo: Periodo) {
    const folios = await this.folios(periodo);
    // MySQL no distingue mayúsculas al filtrar, así que al agrupar tampoco
    return this.agrupar(folios, (f) => f.centro_trabajo.toLowerCase()).map(
      ([, lista]) => ({
        centro_trabajo: lista[0].centro_trabajo,
        total_folios: lista.length,
        porcentaje: porcentaje(lista.length, folios.length),
      }),
    );
  }

  // NIVEL 2: compañías atendidas en un centro de trabajo
  async reportePorEmpresa(centro: string, periodo: Periodo) {
    const folios = await this.folios(periodo, { centro_trabajo: centro });
    return this.agrupar(folios, (f) => f.empresa?.id_empresa ?? 0).map(
      ([id_empresa, lista]) => ({
        id_empresa,
        expediente: lista[0].empresa?.expediente ?? 'N/A',
        compania: lista[0].empresa?.nombre ?? 'Sin empresa',
        porcentaje: porcentaje(lista.length, folios.length),
        total: lista.length,
      }),
    );
  }

  // NIVEL 3: técnicos de una compañía, con calificador por georreferencia
  async reportePorTecnico(
    empresaId: number,
    periodo: Periodo,
    centro?: string,
  ) {
    const radio = await this.configuracionService.getRadioZona();
    const folios = await this.folios(periodo, {
      ...this.deEmpresa(empresaId),
      ...(centro && { centro_trabajo: centro }),
    });
    return folios.map((f) => {
      const distancia = distanciaMetros(
        f.ubicacion_tecnico,
        f.ubicacion_domicilio,
      );
      return {
        id_folio: f.id_folio,
        id_usuario: f.usuario?.id_usuario,
        expediente: f.usuario?.expediente ?? 'N/A',
        nombre: f.usuario?.nombre ?? 'Sin nombre',
        folio: f.folio_codigo || `FOL-${f.id_folio}`,
        fecha: f.fecha_creacion,
        distancia_metros: distancia,
        calificador: calificar(distancia, radio),
      };
    });
  }

  // NIVEL 4: folios de un técnico con sus distancias
  async detallesFoliosPorTecnico(
    tecnicoId: number,
    periodo: Periodo,
    centro?: string,
    empresaId?: number,
  ) {
    const folios = await this.folios(periodo, {
      usuario: { id_usuario: tecnicoId },
      ...(centro && { centro_trabajo: centro }),
      ...(empresaId !== undefined && this.deEmpresa(empresaId)),
    });
    return folios.map((f) => ({
      id_folio: f.id_folio,
      folio: f.folio_codigo || `FOL-${f.id_folio}`,
      zona: f.centro_trabajo,
      geo_cliente: f.ubicacion_domicilio,
      geo_terminal: f.ubicacion_terminal,
      distancia_cliente_metros: distanciaMetros(
        f.ubicacion_tecnico,
        f.ubicacion_domicilio,
      ),
      distancia_terminal_metros: distanciaMetros(
        f.ubicacion_tecnico,
        f.ubicacion_terminal,
      ),
    }));
  }
}
