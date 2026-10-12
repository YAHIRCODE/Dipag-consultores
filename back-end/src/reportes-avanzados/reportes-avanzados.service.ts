import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Folio } from '../folios/folio.entity';

interface ReporteCentroTrabajoRaw {
  centro_trabajo: string;
  total_empresas: string;
  total_tecnicos: string;
  total_folios: string;
  folios_finalizados: string;
}
interface ReporteEmpresaRaw {
  expediente_empresa: string;
  compania: string;
  total_dia: string;
  porcentaje_dia: string;
}

interface ReporteTecnicoRaw {
  expediente_tecnico: string;
  nombre_tecnico: string;
  folio: string;
  fecha: string;
  calificador: string;
}

interface ReporteFechaRaw {
  fecha: string;
  total_folios: string;
  tecnicos_activos: string;
  centros_atendidos: string;
}

interface DetalleFolioRaw {
  folio: string;
  zona: string;
  geo_cliente: string;
  geo_terminal: string;
  fecha: string;
  estado: string;
  empresa: string | null;
}

export interface DetalleFolioTecnico {
  folio: string;
  zona: string;
  geo_cliente: string;
  geo_terminal: string;
  fecha: string;
  estado: string;
  empresa: string;
}

@Injectable()
export class ReportesAvanzadosService {
  constructor(
    @InjectRepository(Folio)
    private folioRepo: Repository<Folio>,
  ) {}

  // NIVEL 1: Reporte por Centro de Trabajo

  async reportePorCentroTrabajo() {
    const result: ReporteCentroTrabajoRaw[] = await this.folioRepo
      .createQueryBuilder('f')
      .select('f.centro_trabajo', 'centro_trabajo')
      .addSelect('COUNT(DISTINCT f.id_empresa)', 'total_empresas')
      .addSelect('COUNT(DISTINCT f.id_usuario)', 'total_tecnicos')
      .addSelect('COUNT(*)', 'total_folios')
      .addSelect(
        "COUNT(CASE WHEN f.status = 'finalizado' THEN 1 END)",
        'folios_finalizados',
      )
      .groupBy('f.centro_trabajo')
      .getRawMany();

    return result.map((r) => ({
      centro_trabajo: r.centro_trabajo,
      total_empresas: parseInt(r.total_empresas),
      total_tecnicos: parseInt(r.total_tecnicos),
      total_folios: parseInt(r.total_folios),
      folios_finalizados: parseInt(r.folios_finalizados),
      porcentaje_completado:
        parseInt(r.total_folios) > 0
          ? (
              (parseInt(r.folios_finalizados) / parseInt(r.total_folios)) *
              100
            ).toFixed(2)
          : '0',
    }));
  }

  // NIVEL 2: Reporte por Empresa (filtrado por centro de trabajo)
  async reportePorEmpresa(centroTrabajo: string) {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    const result: ReporteEmpresaRaw[] = await this.folioRepo
      .createQueryBuilder('f')
      .leftJoin('f.empresa', 'e')
      .select('e.expediente', 'expediente_empresa')
      .addSelect('e.nombre', 'compania')
      .addSelect('COUNT(*)', 'total_dia')
      .addSelect(
        'COUNT(*) * 100.0 / (SELECT COUNT(*) FROM folios WHERE centro_trabajo = :centro AND DATE(fecha_creacion) = DATE(:hoy))',
        'porcentaje_dia',
      )
      .where('f.centro_trabajo = :centro', { centro: centroTrabajo })
      .andWhere('DATE(f.fecha_creacion) = DATE(:hoy)', { hoy })
      .groupBy('e.id_empresa')
      .setParameter('centro', centroTrabajo)
      .setParameter('hoy', hoy)
      .getRawMany();

    return result.map((r) => ({
      expediente: r.expediente_empresa || 'N/A',
      compania: r.compania || 'Sin nombre',
      porcentaje_del_dia: r.porcentaje_dia
        ? parseFloat(r.porcentaje_dia).toFixed(2) + '%'
        : '0%',
      total_del_dia: parseInt(r.total_dia) || 0,
    }));
  }

  // NIVEL 3: Reporte por Técnico (filtrado por empresa)
  async reportePorTecnico(empresaId: number) {
    const result: ReporteTecnicoRaw[] = await this.folioRepo
      .createQueryBuilder('f')
      .leftJoin('f.usuario', 'u')
      .select('u.expediente', 'expediente_tecnico')
      .addSelect('u.nombre', 'nombre_tecnico')
      .addSelect('f.folio_codigo', 'folio')
      .addSelect('f.fecha_creacion', 'fecha')
      .addSelect(
        `CASE 
        WHEN LENGTH(f.ubicacion_tecnico) > 10 
        THEN 'Técnico fuera de Zona, uso de app de geolocalización'
        ELSE 'Dentro de zona'
      END`,
        'calificador',
      )
      .where('f.id_empresa = :empresaId', { empresaId })
      .orderBy('f.fecha_creacion', 'DESC')
      .getRawMany();

    // Formatear el resultado antes de retornarlo
    return result.map((r) => ({
      expediente_tecnico: r.expediente_tecnico,
      nombre_tecnico: r.nombre_tecnico,
      folio: r.folio,
      fecha: r.fecha,
      calificador: r.calificador,
    }));
  }

  // Método reportePorFecha corregido
  async reportePorFecha(fechaInicio: Date, fechaFin: Date) {
    const result: ReporteFechaRaw[] = await this.folioRepo
      .createQueryBuilder('f')
      .leftJoin('f.usuario', 'u')
      .leftJoin('f.empresa', 'e')
      .select('DATE(f.fecha_creacion)', 'fecha')
      .addSelect('COUNT(*)', 'total_folios')
      .addSelect('COUNT(DISTINCT f.id_usuario)', 'tecnicos_activos')
      .addSelect('COUNT(DISTINCT f.centro_trabajo)', 'centros_atendidos')
      .where('f.fecha_creacion BETWEEN :inicio AND :fin', {
        inicio: fechaInicio,
        fin: fechaFin,
      })
      .groupBy('DATE(f.fecha_creacion)')
      .orderBy('fecha', 'ASC')
      .getRawMany();

    // Formatear el resultado
    return result.map((r) => ({
      fecha: r.fecha,
      total_folios: parseInt(r.total_folios),
      tecnicos_activos: parseInt(r.tecnicos_activos),
      centros_atendidos: parseInt(r.centros_atendidos),
    }));
  }

  // NIVEL 4: Folios atendidos por un técnico
  // La zona es el centro de trabajo; geo cliente y geo terminal son las ubicaciones
  // capturadas en el folio (la distancia contra la posición del técnico la calcula otro módulo).
  async detallesFoliosPorTecnico(
    tecnicoId: number,
  ): Promise<DetalleFolioTecnico[]> {
    const folios: DetalleFolioRaw[] = await this.folioRepo
      .createQueryBuilder('f')
      .leftJoin('f.empresa', 'e')
      .select('f.folio_codigo', 'folio')
      .addSelect('f.centro_trabajo', 'zona')
      .addSelect('f.ubicacion_domicilio', 'geo_cliente')
      .addSelect('f.ubicacion_terminal', 'geo_terminal')
      .addSelect('f.fecha_creacion', 'fecha')
      .addSelect('f.status', 'estado')
      .addSelect('e.nombre', 'empresa')
      .where('f.id_usuario = :tecnicoId', { tecnicoId })
      .orderBy('f.fecha_creacion', 'DESC')
      .getRawMany();

    return folios.map((f) => ({
      folio: f.folio,
      zona: f.zona,
      geo_cliente: f.geo_cliente,
      geo_terminal: f.geo_terminal,
      fecha: f.fecha,
      estado: f.estado,
      empresa: f.empresa ? f.empresa : 'Sin empresa',
    }));
  }
}
