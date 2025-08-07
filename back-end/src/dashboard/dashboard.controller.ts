import {
  Controller,
  Get,
  Query,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';

@Controller('dashboard')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('folios-centro-trabajo')
  @Roles('supervisor', 'tecnico')
  getFoliosPorCentroTrabajo() {
    return this.dashboardService.getFoliosPorCentroTrabajo();
  }

  @Get('ultimos-folios')
  @Roles('supervisor', 'tecnico')
  getUltimosFolios(@Query('limite', ParseIntPipe) limite?: number) {
    return this.dashboardService.getUltimosFolios(limite || 10);
  }

  @Get('estadisticas')
  @Roles('supervisor')
  getEstadisticas() {
    return this.dashboardService.getEstadisticasGenerales();
  }

  @Get('top-tecnicos')
  @Roles('supervisor')
  getTopTecnicos(@Query('limite', ParseIntPipe) limite?: number) {
    return this.dashboardService.getTopTecnicos(limite || 5);
  }
}
