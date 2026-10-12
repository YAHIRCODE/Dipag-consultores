import {
  Controller,
  Get,
  Query,
  UseGuards,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { PermisosGuard } from '../common/guards/permisos.guard';
import { RequierePermiso } from '../common/decorators/permiso.decorator';

@Controller('dashboard')
@UseGuards(AuthGuard('jwt'), RolesGuard, PermisosGuard)
@RequierePermiso('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('folios-centro-trabajo')
  @Roles('admin', 'supervisor', 'tecnico')
  getFoliosPorCentroTrabajo() {
    return this.dashboardService.getFoliosPorCentroTrabajo();
  }

  // Sin ?limite= usa el número X configurado por el admin
  @Get('ultimos-folios')
  @Roles('admin', 'supervisor', 'tecnico')
  getUltimosFolios(
    @Query('limite', new ParseIntPipe({ optional: true })) limite?: number,
  ) {
    return this.dashboardService.getUltimosFolios(limite);
  }

  @Get('estadisticas')
  @Roles('admin', 'supervisor')
  getEstadisticas() {
    return this.dashboardService.getEstadisticasGenerales();
  }

  @Get('top-tecnicos')
  @Roles('admin', 'supervisor')
  getTopTecnicos(
    @Query('limite', new DefaultValuePipe(5), ParseIntPipe) limite: number,
  ) {
    return this.dashboardService.getTopTecnicos(limite);
  }
}
