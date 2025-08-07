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
  Request,
} from '@nestjs/common';
import { FoliosService } from './folios.service';
import { Folio } from './folio.entity';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { TextoProcessorService } from '../texto-processor/texto-processor.service';

@Controller('folios')
export class FoliosController {
  constructor(
    private readonly foliosService: FoliosService,
    private readonly textoProcessorService: TextoProcessorService,
  ) {}

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('tecnico') // o solo 'tecnico' si prefieres
  @Post('/crear_folio')
  create(@Body() data: Partial<Folio>) {
    return this.foliosService.create(data);
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('admin', 'tecnico')
  @Get('/listar_folios')
  findAll(@Request() req: { user: { id_usuario: number; rol: string } }) {
    return this.foliosService.findAll(req.user); // req.user viene del JWT
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('supervisor', 'tecnico')
  @Get('/listar/:id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @Request() req: { user: { id_usuario: number; rol: string } },
  ) {
    return this.foliosService.findOne(id, req.user); // req.user
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('tecnico')
  @Put('/actualizar/:id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() data: Partial<Folio>,
    @Request() req: { user: { id_usuario: number } },
  ) {
    return this.foliosService.update(id, req.user.id_usuario, data);
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('tecnico')
  @Delete('/borrar/:id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Request() req: { user: { id_usuario: number } },
  ) {
    return this.foliosService.remove(id, req.user.id_usuario);
  }
  @Post('/procesar-texto')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('tecnico')
  async procesarTexto(@Body() body: { texto: string }) {
    const datosExtraidos = await this.textoProcessorService.procesarCadenaTexto(
      body.texto,
    );
    return {
      success: true,
      datos: datosExtraidos,
      mensaje: 'Verifique los datos extraídos antes de crear el folio',
    };
  }

  @Post('crear-desde-texto')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('tecnico')
  async crearDesdeTexto(
    @Body()
    body: {
      texto: string;
      opciones_memoria?: number[];
      tipo_problema: string;
    },
    @Request() req: { user: { id_usuario: number } },
  ) {
    try {
      // 1. Procesar y guardar cadena
      const { resultado, cadenaId } =
        await this.textoProcessorService.procesarYGuardarCadena(body.texto);

      if (!resultado.exito) {
        return {
          success: false,
          advertencias: resultado.advertencias,
          sugerencias: resultado.sugerencias,
        };
      }

      // 2. Validar datos
      const datosValidados = this.textoProcessorService.validarDatosCompletos(
        resultado.datos,
      );

      // 3. Crear folio usando el MISMO método create que ya funciona
      const nuevoFolio = {
        folio_codigo: datosValidados.folio,
        tipo_problema: body.tipo_problema || 'Procesado desde texto',
        telefono_cliente: datosValidados.telefonoCliente || '',
        centro_trabajo: datosValidados.centroTrabajo || '',
        ubicacion_domicilio: datosValidados.ubicacionDomicilio || '',
        ubicacion_terminal: datosValidados.ubicacionTerminal || '',
        ubicacion_tecnico: datosValidados.ubicacionTecnico || '',
        opciones_memoria: body.opciones_memoria || [],
        status: 'proceso',
        uso_app: false,
        usuario: { id_usuario: req.user.id_usuario } as any,
        empresa: datosValidados.empresaId
          ? ({ id_empresa: datosValidados.empresaId } as any)
          : null,
      } as Partial<Folio> & { opciones_memoria?: number[] }; // <-- AGREGAR ESTA LÍNEA

      const folioCreado = await this.foliosService.create(nuevoFolio);

      // 4. Verificar que se creó
      if (!folioCreado) {
        return {
          success: false,
          mensaje: 'Error al crear el folio',
        };
      }

      // 5. Vincular cadena con folio
      await this.textoProcessorService.vincularCadenaConFolio(
        cadenaId,
        folioCreado.id_folio,
      );

      return {
        success: true,
        folio: folioCreado,
        cadenaId: cadenaId,
        confianza: resultado.datos.confianza,
        mensaje: 'Folio creado exitosamente desde texto',
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        mensaje: 'Error al crear folio desde texto',
      };
    }
  }
}
