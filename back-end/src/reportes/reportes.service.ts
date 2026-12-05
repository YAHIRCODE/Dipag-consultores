import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Reporte } from './reporte.entity';
import * as ExcelJS from 'exceljs';
import { Response } from 'express';
import { CreateReporteDto, UpdateReporteDto } from './dto/create-reporte.dto';
import { Parser } from 'json2csv';
import { Folio } from '../folios/folio.entity';
import PDFDocument from 'pdfkit';

// ANÁLISIS: Se define una paleta de colores corporativa para mantener la consistencia.
const CORPORATE_COLORS = {
  primary: '#2E86AB', // Azul corporativo principal
  secondary: '#F18F01', // Naranja para acentos
  text: '#333333', // Texto principal oscuro
  textLight: '#FFFFFF', // Texto claro para fondos oscuros
  backgroundLight: '#F8F9FA', // Fondo claro para filas de tabla
  pieColors: ['#2E86AB', '#A23B72', '#F18F01', '#C73E1D', '#593E2E', '#4CAF50'],
};

@Injectable()
export class ReportesService {
  constructor(
    @InjectRepository(Reporte)
    private reporteRepo: Repository<Reporte>,
    @InjectRepository(Folio)
    private folioRepo: Repository<Folio>,
  ) {}

  create(data: CreateReporteDto, idUsuario: number) {
    const { id_folio, ...resto } = data;
    const nuevoReporte = this.reporteRepo.create({
      ...resto,
      folio: { id_folio },
      usuario: { id_usuario: idUsuario },
    });
    return this.reporteRepo.save(nuevoReporte);
  }

  findAll() {
    return this.reporteRepo.find();
  }

  findOne(id: number) {
    return this.reporteRepo.findOne({ where: { id_reporte: id } });
  }

  async update(id: number, data: UpdateReporteDto) {
    if (Object.keys(data).length > 0) {
      await this.reporteRepo.update(id, data);
    }
    const reporte = await this.findOne(id);
    if (!reporte) throw new NotFoundException('Reporte no encontrado');
    return reporte;
  }

  remove(id: number) {
    return this.reporteRepo.delete(id);
  }

  async generateGeneralReport() {
    const folios = await this.folioRepo.find({
      relations: ['usuario', 'empresa', 'opcionesMemoria'],
      order: { fecha_creacion: 'DESC' },
    });

    return folios.map((f) => ({
      expediente: f.usuario?.expediente || 'N/A',
      tecnico: f.usuario?.nombre || 'Sin nombre',
      folio: f.folio_codigo || `FOL-${f.id_folio}`,
      empresa: f.empresa?.nombre || 'Sin empresa',
      centro_trabajo: f.centro_trabajo || 'Sin centro',
      // RECOMENDACIÓN: Se formatea la fecha aquí para asegurar consistencia.
      fecha_creacion: f.fecha_creacion
        ? new Date(f.fecha_creacion).toLocaleDateString('es-ES')
        : 'N/A',
      uso_app: f.uso_app ? 'Sí' : 'No',
      tipo_problema: f.tipo_problema || 'No especificado',
      campo_memoria:
        f.campo_memoria ||
        f.opcionesMemoria?.map((om) => om.descripcion).join(', ') ||
        'Sin opciones',
    }));
  }

  async exportarExcel(response: Response, columnas?: string[]) {
    const data = await this.generateGeneralReport();
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Reporte General');

    // RECOMENDACIÓN: Columnas actualizadas y consistentes con otros formatos.
    const definiciones = [
      { header: 'Expediente', key: 'expediente', width: 15 },
      { header: 'Técnico', key: 'tecnico', width: 25 },
      { header: 'Folio', key: 'folio', width: 15 },
      { header: 'Empresa', key: 'empresa', width: 25 },
      { header: 'Centro de Trabajo', key: 'centro_trabajo', width: 25 },
      // CORRECCIÓN: La clave ahora es 'fecha_creacion' para coincidir con los datos generados.
      { header: 'Fecha de Creación', key: 'fecha_creacion', width: 20 },
      { header: 'Uso de App', key: 'uso_app', width: 12 },
      { header: 'Tipo de Problema', key: 'tipo_problema', width: 30 },
      { header: 'Campo de Memoria', key: 'campo_memoria', width: 40 },
    ];
    // Se asignan una sola vez: reasignarlas deja cabeceras de la asignación anterior
    const elegidas = definiciones.filter((c) => columnas?.includes(c.key));
    worksheet.columns = elegidas.length ? elegidas : definiciones;

    worksheet.addRows(data);
    const headerRow = worksheet.getRow(1);

    // ESTILO MEJORADO: Usando la paleta de colores corporativa.
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: CORPORATE_COLORS.primary.replace('#', '') },
    };
    headerRow.font = {
      bold: true,
      color: { argb: CORPORATE_COLORS.textLight.replace('#', '') },
    };
    headerRow.alignment = {
      vertical: 'middle',
      horizontal: 'center',
    };
    headerRow.height = 25;

    // MEJORA FUNCIONAL: Se agrega auto-filtro a la tabla.
    worksheet.autoFilter = {
      from: 'A1',
      to: { row: 1, column: worksheet.columns.length },
    };

    worksheet.eachRow({ includeEmpty: true }, (row) => {
      row.eachCell({ includeEmpty: true }, (cell) => {
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' },
        };
      });
    });

    response.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    response.setHeader(
      'Content-Disposition',
      'attachment; filename=Reporte_General.xlsx',
    );

    await workbook.xlsx.write(response);
    response.end();
  }

  async exportarPDF(): Promise<Buffer> {
    const reportes = await this.generateGeneralReport();

    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({
        size: 'A4',
        layout: 'portrait',
        margin: 40,
      });
      const buffers: Buffer[] = [];

      doc.on('data', (chunk: Buffer) => buffers.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(buffers)));
      doc.on('error', reject);

      // --- Helper para dibujar cabecera y pie de página ---
      const drawHeaderAndFooter = (pageDoc: PDFKit.PDFDocument) => {
        // Cabecera
        pageDoc
          .rect(0, 0, pageDoc.page.width, 70)
          .fill(CORPORATE_COLORS.primary);
        pageDoc
          .fillColor(CORPORATE_COLORS.textLight)
          .fontSize(20)
          .font('Helvetica-Bold')
          .text('REPORTE GENERAL DE FOLIOS', 0, 30, { align: 'center' });

        // Pie de página
        const footerY = pageDoc.page.height - 50;
        pageDoc
          .rect(0, footerY, pageDoc.page.width, 50)
          .fill(CORPORATE_COLORS.primary);
        pageDoc
          .fillColor(CORPORATE_COLORS.textLight)
          .fontSize(9)
          .font('Helvetica')
          .text(
            '© 2025 - Sistema de Reportes | Documento Confidencial',
            40,
            footerY + 20,
          );
      };

      drawHeaderAndFooter(doc);
      doc.y = 90;

      // --- ANÁLISIS Y ESTADÍSTICAS ---
      const empresas: { [key: string]: number } = {};
      const tecnicos: { [key: string]: number } = {};
      const tiposProblema: { [key: string]: number } = {};

      reportes.forEach((r) => {
        //  VALIDACIÓN: Verificar que los valores no sean undefined/null
        const empresa = r.empresa || 'Sin empresa';
        const tecnico = r.tecnico || 'Sin técnico';
        const problema = r.tipo_problema || 'Sin problema';

        empresas[empresa] = (empresas[empresa] || 0) + 1;
        tecnicos[tecnico] = (tecnicos[tecnico] || 0) + 1;
        tiposProblema[problema] = (tiposProblema[problema] || 0) + 1;
      });

      //  VALIDACIÓN: Verificar que tenemos datos
      if (reportes.length === 0) {
        doc.fontSize(16).text('No hay datos para mostrar', { align: 'center' });
        doc.end();
        return;
      }

      // --- RESUMEN EJECUTIVO ---
      doc
        .font('Helvetica-Bold')
        .fillColor(CORPORATE_COLORS.primary)
        .fontSize(16)
        .text('Resumen Ejecutivo', { underline: true });
      doc.moveDown(1);
      doc
        .fontSize(11)
        .font('Helvetica')
        .fillColor(CORPORATE_COLORS.text)
        .text(`Total de Folios Analizados: ${reportes.length}`, { indent: 20 })
        .text(`Número de Empresas Atendidas: ${Object.keys(empresas).length}`, {
          indent: 20,
        })
        .text(`Técnicos Involucrados: ${Object.keys(tecnicos).length}`, {
          indent: 20,
        })
        .text(
          `Diversidad de Problemas Reportados: ${Object.keys(tiposProblema).length}`,
          { indent: 20 },
        );
      doc.moveDown(2);

      // --- GRÁFICOS Y ANÁLISIS VISUAL ---
      const drawBarChart = (
        title: string,
        data: [string, number][],
        x: number,
        y: number,
      ) => {
        doc
          .font('Helvetica-Bold')
          .fillColor(CORPORATE_COLORS.primary)
          .fontSize(12)
          .text(title, x, y);
        doc.moveDown(0.5);
        let barY = doc.y;
        const maxVal = Math.max(...data.map((d) => d[1]));
        const barWidth = 150;

        data.forEach(([label, value], index) => {
          //  VALIDACIÓN: Verificar que value sea un número válido
          const safeValue = isNaN(value) ? 0 : value;
          const width = maxVal > 0 ? (safeValue / maxVal) * barWidth : 0;

          doc
            .font('Helvetica')
            .fontSize(9)
            .fillColor(CORPORATE_COLORS.text)
            .text(label || 'Sin nombre', x, barY, { width: 90 });
          if (width > 0) {
            doc
              .rect(x + 95, barY - 2, width, 12)
              .fill(
                CORPORATE_COLORS.pieColors[
                  index % CORPORATE_COLORS.pieColors.length
                ],
              );
          }

          doc
            .fillColor(CORPORATE_COLORS.textLight)
            .font('Helvetica-Bold')
            .text(safeValue.toString(), x + 98, barY, {
              width: Math.max(width, 20),
            });
          barY += 20;
        });
        doc.y = barY;
      };

      const topEmpresas = Object.entries(empresas)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);
      const topTecnicos = Object.entries(tecnicos)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3);
      const topProblemas = Object.entries(tiposProblema)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3);

      //  VALIDACIÓN: Solo dibujar si hay datos
      if (topTecnicos.length > 0) {
        drawBarChart('Top 3 Técnicos más Activos', topTecnicos, doc.x, doc.y);
      }
      if (topProblemas.length > 0) {
        drawBarChart(
          'Top 3 Problemas Frecuentes',
          topProblemas,
          doc.x + 300,
          doc.y - (topTecnicos.length * 20 + 25),
        );
      }
      doc.y += 20;

      // --- Gráfico de Pastel CORREGIDO ---
      if (topEmpresas.length > 0) {
        doc
          .font('Helvetica-Bold')
          .fillColor(CORPORATE_COLORS.primary)
          .fontSize(14)
          .text('Distribución de Folios por Empresa', { underline: true });
        doc.moveDown(1);

        const pieX = 120;
        const pieY = doc.y + 100;
        const radius = 80;
        let currentAngle = 0;

        //  VALIDACIÓN: Verificar que tenemos datos válidos para el pastel
        const totalReportes = reportes.length;
        if (totalReportes > 0) {
          topEmpresas.forEach(([, count], index) => {
            // VALIDACIÓN: Verificar que count es un número válido
            const safeCount = isNaN(count) ? 0 : count;
            const sliceAngle = (safeCount / totalReportes) * 360;

            // VALIDACIÓN: Solo dibujar si el ángulo es válido
            if (sliceAngle > 0 && !isNaN(sliceAngle)) {
              const color =
                CORPORATE_COLORS.pieColors[
                  index % CORPORATE_COLORS.pieColors.length
                ];

              const startAngleDeg = currentAngle;
              const endAngleDeg = currentAngle + sliceAngle;

              const startRadians = (startAngleDeg * Math.PI) / 180;
              const endRadians = (endAngleDeg * Math.PI) / 180;

              //  VALIDACIÓN: Verificar que los radianes son válidos
              if (!isNaN(startRadians) && !isNaN(endRadians)) {
                doc.save();
                doc.moveTo(pieX, pieY);

                const startX = pieX + radius * Math.cos(startRadians);
                const startY = pieY + radius * Math.sin(startRadians);

                //  VALIDACIÓN: Verificar coordenadas antes de dibujar
                if (!isNaN(startX) && !isNaN(startY)) {
                  doc.lineTo(startX, startY);

                  // Aproximar el arco con pequeños segmentos
                  const steps = 20;
                  for (let i = 1; i <= steps; i++) {
                    const angle =
                      startRadians + ((endRadians - startRadians) * i) / steps;
                    const x = pieX + radius * Math.cos(angle);
                    const y = pieY + radius * Math.sin(angle);
                    //  VALIDACIÓN: Solo dibujar si las coordenadas son válidas
                    if (!isNaN(x) && !isNaN(y)) {
                      doc.lineTo(x, y);
                    }
                  }

                  doc.lineTo(pieX, pieY);
                  doc.closePath().fill(color);
                }
                doc.restore();
              }
              currentAngle += sliceAngle;
            }
          });
        }

        // Dibujar leyenda del pastel
        let legendY = doc.y + 40;
        const legendX = pieX + radius + 40;
        topEmpresas.forEach(([empresa, count], index) => {
          const safeCount = isNaN(count) ? 0 : count;
          const percentage =
            totalReportes > 0
              ? ((safeCount / totalReportes) * 100).toFixed(1)
              : '0.0';
          const color = CORPORATE_COLORS.pieColors[index];
          doc.rect(legendX, legendY, 12, 12).fill(color);
          doc
            .fillColor(CORPORATE_COLORS.text)
            .font('Helvetica')
            .fontSize(10)
            .text(
              `${empresa || 'Sin nombre'}: ${safeCount} (${percentage}%)`,
              legendX + 20,
              legendY + 2,
            );
          legendY += 20;
        });
        doc.y = pieY + radius + 20;
      }

      // --- TABLA DE DATOS DETALLADA ---
      doc.addPage();
      drawHeaderAndFooter(doc);
      doc.y = 90;
      doc
        .font('Helvetica-Bold')
        .fillColor(CORPORATE_COLORS.primary)
        .fontSize(16)
        .text('Detalle Completo de Registros', { underline: true });
      doc.moveDown(1);

      const tableTop = doc.y;
      const headers = [
        'Folio',
        'Técnico',
        'Empresa',
        'Problema',
        'Fecha',
        'Uso App',
      ];
      const columnWidths = [80, 100, 100, 130, 70, 50];

      // Dibujar cabecera de la tabla
      let xPos = doc.x;
      doc
        .rect(doc.x, tableTop - 5, doc.page.width - 80, 25)
        .fill(CORPORATE_COLORS.primary);
      doc
        .fillColor(CORPORATE_COLORS.textLight)
        .font('Helvetica-Bold')
        .fontSize(10);
      headers.forEach((header, i) => {
        doc.text(header, xPos, tableTop, {
          width: columnWidths[i],
          align: 'center',
        });
        xPos += columnWidths[i];
      });
      doc.y = tableTop + 20;

      // Dibujar filas de la tabla
      reportes.forEach((reporte, i) => {
        if (doc.y > doc.page.height - 80) {
          doc.addPage();
          drawHeaderAndFooter(doc);
          doc.y = 90;
        }

        const rowY = doc.y;
        const row = [
          reporte.folio || 'N/A',
          reporte.tecnico || 'Sin técnico',
          reporte.empresa || 'Sin empresa',
          reporte.tipo_problema || 'Sin problema',
          reporte.fecha_creacion || 'Sin fecha',
          reporte.uso_app || 'N/A',
        ];

        doc
          .rect(doc.x, rowY - 4, doc.page.width - 80, 20)
          .fill(
            i % 2 === 0
              ? CORPORATE_COLORS.backgroundLight
              : CORPORATE_COLORS.textLight,
          )
          .stroke();

        let currentX = doc.x;
        doc.fillColor(CORPORATE_COLORS.text).font('Helvetica').fontSize(9);
        row.forEach((cell, cellIndex) => {
          doc.text(cell.toString(), currentX + 5, rowY, {
            width: columnWidths[cellIndex] - 10,
            align: 'left',
          });
          currentX += columnWidths[cellIndex];
        });
        doc.y = rowY + 16;
      });

      doc.end();
    });
  }

  async exportarCSV() {
    const reportes = await this.generateGeneralReport();

    // CORRECCIÓN: Se actualiza el nombre del campo 'fecha' a 'fecha_creacion'.
    const parser = new Parser({
      // RECOMENDACIÓN: Se renombran las cabeceras para ser más claras.
      header: true,
      fields: [
        { label: 'Expediente', value: 'expediente' },
        { label: 'Tecnico', value: 'tecnico' },
        { label: 'Folio', value: 'folio' },
        { label: 'Empresa', value: 'empresa' },
        { label: 'Centro de Trabajo', value: 'centro_trabajo' },
        { label: 'Fecha de Creacion', value: 'fecha_creacion' },
        { label: 'Uso de App', value: 'uso_app' },
        { label: 'Tipo de Problema', value: 'tipo_problema' },
        { label: 'Detalle Memoria', value: 'campo_memoria' },
      ],
    });

    const csv = parser.parse(reportes);
    return csv;
  }
}
