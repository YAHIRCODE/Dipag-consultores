import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { ConfiguracionService } from './configuracion.service';
import { UpdateLimiteFoliosDto } from './dto/update-limite-folios.dto';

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
}
