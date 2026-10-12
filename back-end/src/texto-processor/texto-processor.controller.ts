import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { ProcesarTextoDto } from './dto/procesar-texto.dto';
import {
  TextoProcessorService,
  DatosExtraidos,
} from './texto-processor.service';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { PermisosGuard } from '../common/guards/permisos.guard';
import { RequierePermiso } from '../common/decorators/permiso.decorator';

@Controller('texto-processor')
@UseGuards(AuthGuard('jwt'), RolesGuard, PermisosGuard)
@RequierePermiso('captura')
export class TextoProcessorController {
  constructor(private readonly textoProcessorService: TextoProcessorService) {}

  @Post('procesar')
  @Roles('tecnico', 'supervisor')
  async procesarTexto(@Body() body: ProcesarTextoDto) {
    const resultado = await this.textoProcessorService.procesarCadenaTexto(
      body.texto,
    );
    return {
      success: resultado.exito,
      datos: resultado.datos,
      advertencias: resultado.advertencias,
      sugerencias: resultado.sugerencias,
      confianza: resultado.datos.confianza,
      mensaje: resultado.exito
        ? 'Texto procesado correctamente'
        : 'El texto se procesó con advertencias',
    };
  }

  @Post('validar-datos')
  @Roles('tecnico', 'supervisor')
  validarDatos(@Body() datos: DatosExtraidos) {
    const datosValidados =
      this.textoProcessorService.validarDatosCompletos(datos);
    return {
      success: true,
      datosValidados,
    };
  }
}
