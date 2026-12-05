import {
  Controller,
  DefaultValuePipe,
  Get,
  Param,
  ParseEnumPipe,
  ParseIntPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ReportesAvanzadosService,
  type Periodo,
} from './reportes-avanzados.service';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { PermisosGuard } from '../common/guards/permisos.guard';
import { RequierePermiso } from '../common/decorators/permiso.decorator';

// ?periodo=hoy (por defecto) o ?periodo=todo
const PERIODO = [
  new DefaultValuePipe('hoy'),
  new ParseEnumPipe({ hoy: 'hoy', todo: 'todo' }),
];

@Controller('reportes-avanzados')
@UseGuards(AuthGuard('jwt'), RolesGuard, PermisosGuard)
@RequierePermiso('reportes_avanzados')
@Roles('supervisor', 'admin')
export class ReportesAvanzadosController {
  constructor(
    private readonly reportesAvanzadosService: ReportesAvanzadosService,
  ) {}

  @Get('por-centro-trabajo')
  porCentro(@Query('periodo', ...PERIODO) periodo: Periodo) {
    return this.reportesAvanzadosService.reportePorCentroTrabajo(periodo);
  }

  @Get('por-empresa/:centro')
  porEmpresa(
    @Param('centro') centro: string,
    @Query('periodo', ...PERIODO) periodo: Periodo,
  ) {
    return this.reportesAvanzadosService.reportePorEmpresa(centro, periodo);
  }

  @Get('por-tecnico/:empresaId')
  porTecnico(
    @Param('empresaId', ParseIntPipe) empresaId: number,
    @Query('periodo', ...PERIODO) periodo: Periodo,
    @Query('centro') centro?: string,
  ) {
    return this.reportesAvanzadosService.reportePorTecnico(
      empresaId,
      periodo,
      centro,
    );
  }

  @Get('detalle-tecnico/:tecnicoId')
  detalleTecnico(
    @Param('tecnicoId', ParseIntPipe) tecnicoId: number,
    @Query('periodo', ...PERIODO) periodo: Periodo,
    @Query('centro') centro?: string,
    @Query('empresa', new ParseIntPipe({ optional: true })) empresa?: number,
  ) {
    return this.reportesAvanzadosService.detallesFoliosPorTecnico(
      tecnicoId,
      periodo,
      centro,
      empresa,
    );
  }
}
