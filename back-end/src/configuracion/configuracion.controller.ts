import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { ConfiguracionService } from './configuracion.service';
import { UpdateLimiteFoliosDto } from './dto/update-limite-folios.dto';
import { UpdateRadioZonaDto } from './dto/update-radio-zona.dto';

@Controller('configuracion')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class ConfiguracionController {
  constructor(private readonly configuracionService: ConfiguracionService) {}

  // Cualquier usuario autenticado puede leerlo (el panel frontal lo necesita)
  @Get('limite-folios')
  @Roles('admin', 'supervisor', 'tecnico')
  async getLimiteFolios() {
    return { valor: await this.configuracionService.getLimiteFolios() };
  }

  // Solo el admin lo modifica desde el panel de administración
  @Put('limite-folios')
  @Roles('admin')
  async setLimiteFolios(@Body() body: UpdateLimiteFoliosDto) {
    return {
      valor: await this.configuracionService.setLimiteFolios(body.valor),
    };
  }

  @Get('radio-zona')
  @Roles('admin', 'supervisor', 'tecnico')
  async getRadioZona() {
    return { valor: await this.configuracionService.getRadioZona() };
  }

  @Put('radio-zona')
  @Roles('admin')
  async setRadioZona(@Body() body: UpdateRadioZonaDto) {
    return {
      valor: await this.configuracionService.setRadioZona(body.valor),
    };
  }
}
