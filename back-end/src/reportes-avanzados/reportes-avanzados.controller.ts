import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { ReportesAvanzadosService } from './reportes-avanzados.service';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { PermisosGuard } from '../common/guards/permisos.guard';
import { RequierePermiso } from '../common/decorators/permiso.decorator';

@Controller('reportes-avanzados')
@UseGuards(AuthGuard('jwt'), RolesGuard, PermisosGuard)
@RequierePermiso('reportes_avanzados')
@Roles('supervisor', 'admin')
export class ReportesAvanzadosController {
  constructor(
    private readonly reportesAvanzadosService: ReportesAvanzadosService,
  ) {}

  @Get('por-centro-trabajo')
  async reportePorCentroTrabajo(): Promise<any> {
    return await this.reportesAvanzadosService.reportePorCentroTrabajo();
  }

  @Get('por-empresa/:centro')
  async reportePorEmpresa(@Param('centro') centro: string): Promise<any> {
    return await this.reportesAvanzadosService.reportePorEmpresa(centro);
  }

  @Get('por-tecnico/:empresaId')
  async reportePorTecnico(
    @Param('empresaId', ParseIntPipe) empresaId: number,
  ): Promise<any> {
    return await this.reportesAvanzadosService.reportePorTecnico(empresaId);
  }

  @Get('detalle-tecnico/:tecnicoId')
  async detallesFoliosPorTecnico(
    @Param('tecnicoId', ParseIntPipe) tecnicoId: number,
  ): Promise<any> {
    return await this.reportesAvanzadosService.detallesFoliosPorTecnico(
      tecnicoId,
    );
  }
}
