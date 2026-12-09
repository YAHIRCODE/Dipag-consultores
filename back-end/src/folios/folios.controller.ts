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
import { CreateFolioDto } from './dto/create-folio.dto';
import { UpdateFolioDto } from './dto/update-folio.dto';
import { CrearDesdeTextoDto } from './dto/crear-desde-texto.dto';
import { ProcesarTextoDto } from '../texto-processor/dto/procesar-texto.dto';
import { Empresa } from '../empresas/empresa.entity';
import { Usuario } from '../usuarios/usuario.entity';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { PermisosGuard } from '../common/guards/permisos.guard';
import { RequierePermiso } from '../common/decorators/permiso.decorator';
import { TextoProcessorService } from '../texto-processor/texto-processor.service';

@Controller('folios')
export class FoliosController {
  constructor(
    private readonly foliosService: FoliosService,
    private readonly textoProcessorService: TextoProcessorService,
  ) {}

  // Opciones activas que el técnico tilda para generar el campo de memoria
  @UseGuards(AuthGuard('jwt'), RolesGuard, PermisosGuard)
  @Roles('admin', 'supervisor', 'tecnico')
  @RequierePermiso('captura')
  @Get('/opciones-memoria')
  getOpcionesMemoria() {
    return this.foliosService.getOpcionesMemoria();
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard, PermisosGuard)
  @Roles('tecnico')
  @RequierePermiso('captura')
  @Post('/crear_folio')
  create(
    @Body() data: CreateFolioDto,
    @Request() req: { user: { id_usuario: number } },
  ) {
    return this.foliosService.crearParaUsuario(data, req.user.id_usuario);
  }

  // Empresas y casillas que necesita el formulario de captura
  @UseGuards(AuthGuard('jwt'), RolesGuard, PermisosGuard)
  @Roles('admin', 'supervisor', 'tecnico')
  @RequierePermiso('captura')
  @Get('/catalogos')
  catalogos() {
    return this.foliosService.getCatalogos();
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard, PermisosGuard)
  @Roles('admin', 'supervisor', 'tecnico')
  @RequierePermiso('folios')
  @Get('/listar_folios')
  findAll(@Request() req: { user: { id_usuario: number; rol: string } }) {
    return this.foliosService.findAll(req.user); // req.user viene del JWT
  }

  // Panel "Mi trabajo": solo con los folios del técnico autenticado
  @UseGuards(AuthGuard('jwt'), RolesGuard, PermisosGuard)
  @Roles('tecnico')
  @RequierePermiso('folios')
  @Get('/mi-trabajo')
  miTrabajo(@Request() req: { user: { id_usuario: number } }) {
    return this.foliosService.miTrabajo(req.user.id_usuario);
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard, PermisosGuard)
  @Roles('admin', 'supervisor', 'tecnico')
  @RequierePermiso('folios')
  @Get('/listar/:id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @Request() req: { user: { id_usuario: number; rol: string } },
  ) {
    return this.foliosService.findDetalle(id, req.user);
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard, PermisosGuard)
  @Roles('tecnico')
  @RequierePermiso('folios')
  @Put('/actualizar/:id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() data: UpdateFolioDto,
    @Request() req: { user: { id_usuario: number } },
  ) {
    return this.foliosService.update(id, req.user.id_usuario, data);
  }

  @UseGuards(AuthGuard('jwt'), RolesGuard, PermisosGuard)
  @Roles('tecnico')
  @RequierePermiso('folios')
  @Delete('/borrar/:id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Request() req: { user: { id_usuario: number } },
  ) {
    return this.foliosService.remove(id, req.user.id_usuario);
  }

  @RequierePermiso('captura')
  @Post('/procesar-texto')
  @UseGuards(AuthGuard('jwt'), RolesGuard, PermisosGuard)
  @Roles('tecnico')
  async procesarTexto(@Body() body: ProcesarTextoDto) {
    const datosExtraidos = await this.textoProcessorService.procesarCadenaTexto(
      body.texto,
    );
    return {
      success: true,
      datos: datosExtraidos,
      mensaje: 'Verifique los datos extraídos antes de crear el folio',
    };
  }

  @RequierePermiso('captura')
  @Post('crear-desde-texto')
  @UseGuards(AuthGuard('jwt'), RolesGuard, PermisosGuard)
  @Roles('tecnico')
  async crearDesdeTexto(
    @Body() body: CrearDesdeTextoDto,
    @Request() req: { user: { id_usuario: number } },
  ) {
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

    // 3. Crear el folio con el mismo método que usa el resto de la API.
    // Si algo falla aquí, la excepción llega al filtro global de Nest (500 genérico, sin filtrar detalles internos).
    const folioCreado = await this.foliosService.create({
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
      usuario: { id_usuario: req.user.id_usuario } as Usuario,
      empresa: datosValidados.empresaId
        ? ({ id_empresa: datosValidados.empresaId } as Empresa)
        : undefined,
    });

    // 4. Vincular cadena con folio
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
  }
}
