import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { EmpresasService } from './empresas.service';
import { CreateEmpresaDto } from './dto/create-empresa.dto';
import { UpdateEmpresaDto } from './dto/update-empresa.dto';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { SinDemoGuard } from '../common/demo';

@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles('admin')
@Controller('empresa')
export class EmpresasController {
  constructor(private readonly empresasService: EmpresasService) {}
  @UseGuards(SinDemoGuard)
  @Post('/create-empresa')
  create(@Body() data: CreateEmpresaDto) {
    return this.empresasService.create(data);
  }
  @Get('/listar')
  findAll() {
    return this.empresasService.findAll();
  }

  @Get('/busqueda/:id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.empresasService.findOne(id);
  }

  @UseGuards(SinDemoGuard)
  @Put('/actualizar/:id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() data: UpdateEmpresaDto,
  ) {
    return this.empresasService.update(id, data);
  }

  @UseGuards(SinDemoGuard)
  @Delete('/eliminar/:id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.empresasService.remove(id);
  }
}
