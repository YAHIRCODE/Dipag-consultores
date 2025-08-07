import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ReportesService } from './reportes.service';
import { Reporte } from './reporte.entity';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { Request, Response } from 'express';

@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles('supervisor') // Define roles that can access this controller
@Controller('reportes')
export class ReportesController {
  reportesAvanzadosService: any;
  constructor(private readonly reportesService: ReportesService) {}

  @Post('create-reporte')
  create(@Body() data: Partial<Reporte>) {
    data.fecha_reporte = new Date();
    return this.reportesService.create(data);
  }
  @Get('/listas')
  findAll() {
    return this.reportesService.findAll();
  }

  @Get('/listar/:id')
  findOne(@Param('id') id: number) {
    return this.reportesService.findOne(id);
  }

  @Put('/actualizar/:id')
  update(@Body() data: Partial<Reporte>, @Param('id') id: number) {
    return this.reportesService.update(id, data);
  }

  @Delete('/eliminar/:id')
  remove(@Param('id') id: number) {
    return this.reportesService.remove(id);
  }

  @Get('general')
  @Roles('admin')
  getGeneralReport() {
    return this.reportesService.generateGeneralReport();
  }

  @Get('exportar/excel')
  async exportExcel(@Res() res: Response) {
    return this.reportesService.exportarExcel(res);
  }

  // reportes.controller.ts
  @Get('exportar-pdf')
  async exportarPDF(@Res() res: Response) {
    try {
      const pdfBuffer = await this.reportesService.exportarPDF();

      const filename = `reporte-${new Date().toISOString().split('T')[0]}.pdf`;

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${filename}"`,
      );
      res.setHeader('Content-Length', pdfBuffer.length.toString());

      res.end(pdfBuffer);
    } catch (error) {
      console.error('Error generando PDF:', error);
      res.status(500).json({ error: 'Error al generar el PDF' });
    }
  }

  @Get('exportar-csv')
  async exportarCSV(@Res() res: Response) {
    try {
      const csv = await this.reportesService.exportarCSV();

      const filename = `reporte-${new Date().toISOString().split('T')[0]}.csv`;

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${filename}"`,
      );

      // Esto inicia la descarga automáticamente
      res.send(csv);
    } catch {
      res.status(500).json({ error: 'Error al generar el CSV' });
    }
  }
}
