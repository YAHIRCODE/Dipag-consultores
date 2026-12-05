import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThanOrEqual } from 'typeorm';
import { Folio } from '../folios/folio.entity';
import { ConfiguracionService } from '../configuracion/configuracion.service';

// Interfaces para tipado
export interface FoliosPorCentroRaw {
  centro: string;
  total: string;
  porcentaje: string;
}

export interface FoliosPorCentroResponse {
  labels: string[];
  data: number[];
  porcentajes: string[];
}

export interface EstadisticasGenerales {
  totalFolios: number;
  foliosHoy: number;
  foliosProceso: number;
  foliosFinalizados: number;
  porcentajeCompletado: string;
}

export interface TopTecnicoRaw {
  nombre: string;
  expediente: string;
  totalFolios: string;
  finalizados: string;
}

export interface TopTecnicoResponse {
  nombre: string;
  expediente: string;
  totalFolios: number;
  finalizados: number;
  porcentajeEficiencia: string;
}

@Injectable()
export class DashboardService {
  private readonly logger = new Logger(DashboardService.name);

  constructor(
    @InjectRepository(Folio)
    private folioRepo: Repository<Folio>,
    private configuracionService: ConfiguracionService,
  ) {}

  // Datos para gráfico de pastel - Folios por centro de trabajo
  async getFoliosPorCentroTrabajo(): Promise<FoliosPorCentroResponse> {
    try {
      const result: FoliosPorCentroRaw[] = await this.folioRepo
        .createQueryBuilder('folio')
        .select('folio.centro_trabajo', 'centro')
        .addSelect('COUNT(*)', 'total')
        .addSelect(
          'COUNT(*) * 100.0 / (SELECT COUNT(*) FROM folios)',
          'porcentaje',
        )
        .groupBy('folio.centro_trabajo')
        .getRawMany();

      return {
        labels: result.map((r) => r.centro),
        data: result.map((r) => parseInt(r.total)),
        porcentajes: result.map((r) => parseFloat(r.porcentaje).toFixed(2)),
      };
    } catch (error) {
      this.logger.error('Error en getFoliosPorCentroTrabajo', error);
      return { labels: [], data: [], porcentajes: [] };
    }
  }

  // Últimos X folios del día
  async getUltimosFolios(limite?: number): Promise<Folio[]> {
    try {
      const cantidad =
        limite ?? (await this.configuracionService.getLimiteFolios());
      const hoy = new Date();
      hoy.setHours(0, 0, 0, 0);

      const folios = await this.folioRepo.find({
        where: {
          fecha_creacion: MoreThanOrEqual(hoy),
        },
        order: { fecha_creacion: 'DESC' },
        take: Math.min(Math.max(cantidad, 1), 100),
        relations: ['usuario', 'empresa'],
      });
      // No se exponen datos de la cuenta ni teléfonos de clientes en el panel
      return folios.map((f) => ({
        id_folio: f.id_folio,
        folio_codigo: f.folio_codigo,
        centro_trabajo: f.centro_trabajo,
        tipo_problema: f.tipo_problema,
        status: f.status,
        fecha_creacion: f.fecha_creacion,
        usuario: f.usuario && {
          nombre: f.usuario.nombre,
          expediente: f.usuario.expediente,
        },
        empresa: f.empresa && { nombre: f.empresa.nombre },
      })) as Folio[];
    } catch (error) {
      this.logger.error('Error en getUltimosFolios', error);
      return [];
    }
  }

  // Estadísticas generales
  async getEstadisticasGenerales(): Promise<EstadisticasGenerales> {
    try {
      const hoy = new Date();
      hoy.setHours(0, 0, 0, 0);

      const [totalFolios, foliosHoy, foliosProceso, foliosFinalizados] =
        await Promise.all([
          this.folioRepo.count(),
          this.folioRepo.count({
            where: {
              fecha_creacion: MoreThanOrEqual(hoy),
            },
          }),
          this.folioRepo.count({ where: { status: 'proceso' } }),
          this.folioRepo.count({ where: { status: 'finalizado' } }),
        ]);

      return {
        totalFolios,
        foliosHoy,
        foliosProceso,
        foliosFinalizados,
        porcentajeCompletado:
          totalFolios > 0
            ? ((foliosFinalizados / totalFolios) * 100).toFixed(2)
            : '0',
      };
    } catch (error) {
      this.logger.error('Error en getEstadisticasGenerales', error);
      return {
        totalFolios: 0,
        foliosHoy: 0,
        foliosProceso: 0,
        foliosFinalizados: 0,
        porcentajeCompletado: '0',
      };
    }
  }

  // Top técnicos por productividad
  async getTopTecnicos(limite: number = 5): Promise<TopTecnicoResponse[]> {
    try {
      const result: TopTecnicoRaw[] = await this.folioRepo
        .createQueryBuilder('folio')
        .leftJoin('folio.usuario', 'usuario')
        .select('usuario.nombre', 'nombre')
        .addSelect('usuario.expediente', 'expediente')
        .addSelect('COUNT(*)', 'totalFolios')
        .addSelect(
          "SUM(CASE WHEN folio.status = 'finalizado' THEN 1 ELSE 0 END)",
          'finalizados',
        )
        .groupBy('usuario.id_usuario')
        .orderBy('totalFolios', 'DESC')
        .limit(limite)
        .getRawMany();

      return result.map((tecnico) => ({
        nombre: tecnico.nombre,
        expediente: tecnico.expediente,
        totalFolios: parseInt(tecnico.totalFolios),
        finalizados: parseInt(tecnico.finalizados),
        porcentajeEficiencia: (
          (parseInt(tecnico.finalizados) / parseInt(tecnico.totalFolios)) *
          100
        ).toFixed(2),
      }));
    } catch (error) {
      this.logger.error('Error en getTopTecnicos', error);
      return [];
    }
  }
}
