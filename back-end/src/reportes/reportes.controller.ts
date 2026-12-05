import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  Request,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ReportesService } from './reportes.service';
import { CreateReporteDto, UpdateReporteDto } from './dto/create-reporte.dto';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { PermisosGuard } from '../common/guards/permisos.guard';
import { RequierePermiso } from '../common/decorators/permiso.decorator';
import { Response } from 'express';

@UseGuards(AuthGuard('jwt'), RolesGuard, PermisosGuard)
@RequierePermiso('reportes')
@Roles('supervisor', 'admin') // Define roles that can access this controller
@Controller('reportes')
export class ReportesController {
  constructor(private readonly reportesService: ReportesService) {}

  @Post('create-reporte')
  create(
    @Body() data: CreateReporteDto,
    @Request() req: { user: { id_usuario: number } },
  ) {
    return this.reportesService.create(data, req.user.id_usuario);
  }
  @Get('/listas')
  findAll() {
    return this.reportesService.findAll();
  }

  @Get('/listar/:id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.reportesService.findOne(id);
  }

  @Put('/actualizar/:id')
  update(
    @Body() data: UpdateReporteDto,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.reportesService.update(id, data);
  }

  @Delete('/eliminar/:id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.reportesService.remove(id);
  }

  @Get('general')
  getGeneralReport() {
    return this.reportesService.generateGeneralReport();
  }

  @Get('exportar/excel')
  async exportExcel(
    @Res() res: Response,
    @Query('columnas') columnas?: string,
  ) {
    return this.reportesService.exportarExcel(
      res,
      columnas ? String(columnas).split(',') : undefined,
    );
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
