import { Controller, Get, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { PERMISOS, PERMISOS_POR_ROL } from '../common/permisos';

@Controller('permisos')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles('admin')
export class PermisosController {
  // Para que el panel de administración dibuje las casillas y muestre los valores por defecto de cada rol
  @Get()
  catalogo() {
    return { permisos: PERMISOS, porRol: PERMISOS_POR_ROL };
  }
}
