import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Request,
  UseGuards,
} from '@nestjs/common';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';
import { UsuariosService } from './usuarios.service';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { SinDemoGuard } from '../common/demo';

@Controller('usuario')
export class UsuarioController {
  constructor(private readonly usuariosService: UsuariosService) {}

  @UseGuards(AuthGuard('jwt'), RolesGuard, SinDemoGuard)
  @Roles('admin')
  @Post()
  create(@Body() data: CreateUsuarioDto) {
    return this.usuariosService.create(data);
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('admin')
  @Get()
  findAll(): any {
    return this.usuariosService.findAll();
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('admin', 'tecnico', 'supervisor')
  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @Request() req: { user: { id_usuario: number; rol: string } },
  ) {
    // Solo el admin puede consultar a otros usuarios; los demás, únicamente el suyo
    if (req.user.rol !== 'admin' && req.user.id_usuario !== id) {
      throw new ForbiddenException('No puedes ver este usuario');
    }
    return this.usuariosService.findOne(id);
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard, SinDemoGuard)
  @Roles('admin')
  @Put(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() data: UpdateUsuarioDto,
  ) {
    return this.usuariosService.update(id, data);
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard, SinDemoGuard)
  @Roles('admin')
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.usuariosService.remove(id);
  }
}
