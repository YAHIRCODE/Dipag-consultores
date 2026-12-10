import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { SinDemoGuard } from '../common/demo';
import { OpcionMemoria } from './opcion-memoria.entity';
import { ActualizarOpcionDto, CrearOpcionDto } from './dto';

// El admin define las casillas que forman el campo de memoria
@Controller('opciones-memoria')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles('admin')
export class OpcionesMemoriaController {
  constructor(
    @InjectRepository(OpcionMemoria)
    private repo: Repository<OpcionMemoria>,
  ) {}

  @Get()
  listar() {
    return this.repo.find({ order: { descripcion: 'ASC' } });
  }

  // En la demo pública no: el texto libre lo verían los demás visitantes
  @UseGuards(SinDemoGuard)
  @Post()
  crear(@Body() body: CrearOpcionDto) {
    return this.repo.save({ descripcion: body.descripcion.trim() });
  }

  @Patch(':id')
  async actualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: ActualizarOpcionDto,
  ) {
    if (Object.keys(body).length > 0) await this.repo.update(id, body);
    const opcion = await this.repo.findOneBy({ id });
    if (!opcion) throw new NotFoundException('Casilla no encontrada');
    return opcion;
  }
}
