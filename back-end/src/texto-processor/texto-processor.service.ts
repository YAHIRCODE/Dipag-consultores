// texto-processor.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { Usuario } from '../usuarios/usuario.entity';
import { Empresa } from '../empresas/empresa.entity';
import { CadenaTexto } from '../cadenas-texto/cadena-texto.entity';

export interface DatosExtraidos {
  expediente?: string;
  empresa?: string;
  nombreTecnico?: string;
  telefonoTecnico?: string;
  folio?: string;
  telefonoCliente?: string;
  centroTrabajo?: string;
  ubicacionDomicilio?: string;
  ubicacionTerminal?: string;
  ubicacionTecnico?: string;
  // Campos adicionales para mejor procesamiento
  empresaId?: number;
  usuarioId?: number;
  textoOriginal?: string;
  confianza?: number; // 0-100 indicando qué tan confiable es la extracción
}

export interface ResultadoProcesamiento {
  exito: boolean;
  datos: DatosExtraidos;
  advertencias: string[];
  sugerencias: string[];
}

@Injectable()
export class TextoProcessorService {
  private readonly logger = new Logger(TextoProcessorService.name);

  constructor(
    @InjectRepository(Usuario)
    private usuarioRepo: Repository<Usuario>,
    @InjectRepository(Empresa)
    private empresaRepo: Repository<Empresa>,
    @InjectRepository(CadenaTexto)
    private cadenaTextoRepo: Repository<CadenaTexto>,
  ) {}

  /**
   * Procesa una cadena de texto y extrae información relevante
   */
  async procesarCadenaTexto(texto: string): Promise<ResultadoProcesamiento> {
    this.logger.log('Iniciando procesamiento de texto');

    const advertencias: string[] = [];
    const sugerencias: string[] = [];
    const datos: DatosExtraidos = {
      textoOriginal: texto,
      confianza: 0,
    };

    // Normalizar texto para mejor procesamiento
    const textoNormalizado = this.normalizarTexto(texto);

    // Patrones de expresiones regulares mejorados
    const patrones = {
      // Expedientes con diferentes formatos
      expediente: [
        /(?:expediente|exp\.?|expte\.?)[:\s]*([A-Z]{1,3}[-]?\d{4,6})/i,
        /\b(EXP\d{4,6})\b/i,
        /\b([A-Z]{2,3}\d{4,6})\b/,
      ],

      // Folios con múltiples formatos
      folio: [
        /(?:folio|fol\.?)[:\s]*([A-Z0-9-]+)/i,
        /\b(FOL[-]?\d{4}[-]?\d{3,4})\b/i,
        /\b(F\d{5,8})\b/i,
      ],

      // Teléfonos con validación
      telefono: /(?:tel[éefono]*\.?|cel[ular]*\.?)[:\s]*([\d\s\-().]+)/gi,
      // Empresa con mejor captura
      empresa: [
        /(?:empresa|compañía|company|cía\.?)[:\s]*([^,\n]{2,50})/i,
        /(?:cliente|negocio)[:\s]*([^,\n]{2,50})/i,
      ],

      // Centro de trabajo expandido
      centroTrabajo: [
        /(?:centro\s+de\s+trabajo|sucursal|oficina|sede|ubicación)[:\s]*([^,\n]{2,50})/i,
        /(?:plaza|tienda|local)[:\s]*([^,\n]{2,50})/i,
      ],

      // Nombre del técnico mejorado
      nombreTecnico: [
        /(?:técnico|tecnico|atendió|atiende|responsable)[:\s]*([A-Za-záéíóúñÑ\s]{3,50})(?:[,\n.]|$)/i,
        /(?:ing\.?|ingeniero)[:\s]*([A-Za-záéíóúñÑ\s]{3,50})(?:[,\n.]|$)/i,
      ],

      // Ubicaciones con más contexto
      ubicacionDomicilio: [
        /(?:domicilio|dirección|direccion|dir\.?)[:\s]*([^,\n]{5,100})/i,
        /(?:calle|avenida|av\.?)[:\s]*([^,\n]{5,100})/i,
      ],

      ubicacionTerminal: [
        /(?:terminal|equipo|dispositivo)[:\s]*(?:ubicado\s+en\s+)?([^,\n]{3,100})/i,
        /(?:caja|punto\s+de\s+venta|pdv)[:\s]*([^,\n]{3,100})/i,
      ],

      ubicacionTecnico: [
        /(?:técnico\s+en|ubicación\s+técnico|posición)[:\s]*([^,\n]{3,100})/i,
        /(?:zona|área|región)[:\s]*([^,\n]{3,100})/i,
      ],
    };

    // Extraer datos con patrones mejorados
    let confianzaTotal = 0;
    let camposEncontrados = 0;

    // Procesar expediente
    const expedienteEncontrado = this.buscarConPatrones(
      textoNormalizado,
      patrones.expediente,
    );
    if (expedienteEncontrado) {
      datos.expediente = expedienteEncontrado.toUpperCase();
      confianzaTotal += 15;
      camposEncontrados++;
    }

    // Procesar folio
    const folioEncontrado = this.buscarConPatrones(
      textoNormalizado,
      patrones.folio,
    );
    if (folioEncontrado) {
      datos.folio = folioEncontrado.toUpperCase();
      confianzaTotal += 15;
      camposEncontrados++;
    } else {
      advertencias.push('No se encontró un folio en el texto');
      sugerencias.push('Considere generar un folio automático');
    }

    // Procesar teléfonos
    const telefonos = this.extraerTelefonos(
      textoNormalizado,
      patrones.telefono,
    );
    if (telefonos.length > 0) {
      datos.telefonoCliente = telefonos[0];
      confianzaTotal += 10;
      camposEncontrados++;

      if (telefonos.length > 1) {
        datos.telefonoTecnico = telefonos[1];
        confianzaTotal += 5;
      }
    } else {
      advertencias.push('No se encontraron teléfonos válidos');
    }

    // Procesar empresa
    const empresaEncontrada = this.buscarConPatrones(
      textoNormalizado,
      patrones.empresa,
    );
    if (empresaEncontrada) {
      datos.empresa = this.limpiarTexto(empresaEncontrada);
      confianzaTotal += 10;
      camposEncontrados++;
    }

    // Procesar centro de trabajo
    const centroEncontrado = this.buscarConPatrones(
      textoNormalizado,
      patrones.centroTrabajo,
    );
    if (centroEncontrado) {
      datos.centroTrabajo = this.limpiarTexto(centroEncontrado);
      confianzaTotal += 10;
      camposEncontrados++;
    }

    // Procesar nombre del técnico
    const tecnicoEncontrado = this.buscarConPatrones(
      textoNormalizado,
      patrones.nombreTecnico,
    );
    if (tecnicoEncontrado) {
      datos.nombreTecnico = this.limpiarNombre(tecnicoEncontrado);
      confianzaTotal += 10;
      camposEncontrados++;
    }

    // Procesar ubicaciones
    const ubicacionDomicilio = this.buscarConPatrones(
      textoNormalizado,
      patrones.ubicacionDomicilio,
    );
    if (ubicacionDomicilio) {
      datos.ubicacionDomicilio = this.limpiarTexto(ubicacionDomicilio);
      confianzaTotal += 10;
      camposEncontrados++;
    }

    const ubicacionTerminal = this.buscarConPatrones(
      textoNormalizado,
      patrones.ubicacionTerminal,
    );
    if (ubicacionTerminal) {
      datos.ubicacionTerminal = this.limpiarTexto(ubicacionTerminal);
      confianzaTotal += 10;
      camposEncontrados++;
    }

    const ubicacionTecnico = this.buscarConPatrones(
      textoNormalizado,
      patrones.ubicacionTecnico,
    );
    if (ubicacionTecnico) {
      datos.ubicacionTecnico = this.limpiarTexto(ubicacionTecnico);
      confianzaTotal += 10;
      camposEncontrados++;
    }

    // Calcular confianza basada en campos encontrados
    datos.confianza = Math.min(confianzaTotal, 100);

    // Validar y enriquecer datos con la base de datos
    await this.validarYEnriquecerDatos(datos, advertencias, sugerencias);

    // Generar advertencias basadas en datos faltantes
    if (!datos.expediente && !datos.nombreTecnico) {
      advertencias.push('No se pudo identificar al técnico');
    }

    if (!datos.empresa) {
      advertencias.push('No se identificó la empresa');
    }

    if (camposEncontrados < 4) {
      advertencias.push('Se encontraron pocos datos en el texto');
      sugerencias.push('Revise el formato del texto ingresado');
    }

    this.logger.log(`Procesamiento completado. Confianza: ${datos.confianza}%`);

    return {
      exito: datos.confianza > 50,
      datos,
      advertencias,
      sugerencias,
    };
  }

  /**
   * Valida los datos extraídos contra la base de datos y enriquece la información
   */
  async validarYEnriquecerDatos(
    datos: DatosExtraidos,
    advertencias: string[],
    sugerencias: string[],
  ): Promise<void> {
    // Validar técnico por expediente
    if (datos.expediente) {
      const usuario = await this.usuarioRepo.findOne({
        where: { expediente: datos.expediente, rol: 'tecnico' },
        relations: ['empresa'],
      });

      if (usuario) {
        datos.usuarioId = usuario.id_usuario;
        datos.nombreTecnico = usuario.nombre;
        datos.telefonoTecnico = usuario.telefono || datos.telefonoTecnico;

        if (usuario.empresa && !datos.empresa) {
          datos.empresa = usuario.empresa.nombre;
          datos.empresaId = usuario.empresa.id_empresa;
        }

        datos.confianza = Math.min((datos.confianza || 0) + 20, 100);
      } else {
        advertencias.push(
          `No se encontró técnico con expediente: ${datos.expediente}`,
        );
        sugerencias.push('Verifique que el expediente sea correcto');
      }
    }

    // Validar empresa
    if (datos.empresa && !datos.empresaId) {
      // Buscar coincidencia exacta
      let empresa = await this.empresaRepo.findOne({
        where: { nombre: datos.empresa },
      });

      // Si no hay coincidencia exacta, buscar parcial
      if (!empresa) {
        const empresas = await this.empresaRepo.find({
          where: { nombre: Like(`%${datos.empresa}%`) },
        });

        if (empresas.length === 1) {
          empresa = empresas[0];
          sugerencias.push(`Se asumió la empresa: ${empresa.nombre}`);
        } else if (empresas.length > 1) {
          advertencias.push('Se encontraron múltiples empresas con ese nombre');
          sugerencias.push(
            `Empresas posibles: ${empresas.map((e) => e.nombre).join(', ')}`,
          );
        }
      }

      if (empresa) {
        datos.empresa = empresa.nombre;
        datos.empresaId = empresa.id_empresa;
        datos.confianza = Math.min((datos.confianza || 0) + 10, 100);
      } else {
        advertencias.push('La empresa no está registrada en el sistema');
      }
    }

    // Validar coherencia entre técnico y empresa
    if (datos.usuarioId && datos.empresaId) {
      const usuario = await this.usuarioRepo.findOne({
        where: { id_usuario: datos.usuarioId },
        relations: ['empresa'],
      });

      if (usuario?.empresa && usuario.empresa.id_empresa !== datos.empresaId) {
        advertencias.push('El técnico no pertenece a la empresa indicada');
      }
    }
  }

  /**
   * Valida y completa datos antes de crear un folio
   */
  validarDatosCompletos(datos: DatosExtraidos): DatosExtraidos {
    const datosValidados = { ...datos };

    // Si no tiene folio, generar uno
    if (!datosValidados.folio) {
      datosValidados.folio = this.generarCodigoFolio();
    }

    // Validar formato de teléfonos
    if (datosValidados.telefonoCliente) {
      datosValidados.telefonoCliente = this.formatearTelefono(
        datosValidados.telefonoCliente,
      );
    }

    if (datosValidados.telefonoTecnico) {
      datosValidados.telefonoTecnico = this.formatearTelefono(
        datosValidados.telefonoTecnico,
      );
    }

    // Completar centro de trabajo si no existe
    if (!datosValidados.centroTrabajo && datosValidados.empresa) {
      datosValidados.centroTrabajo = `Sede ${datosValidados.empresa}`;
    }

    return datosValidados;
  }

  /**
   * Genera un código de folio único
   */
  generarCodigoFolio(): string {
    const fecha = new Date();
    const año = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');
    const hora = String(fecha.getHours()).padStart(2, '0');
    const minuto = String(fecha.getMinutes()).padStart(2, '0');
    const random = Math.floor(Math.random() * 1000)
      .toString()
      .padStart(3, '0');

    return `FOL-${año}${mes}${dia}-${hora}${minuto}-${random}`;
  }

  /**
   * Busca un patrón en el texto usando múltiples expresiones regulares
   */
  private buscarConPatrones(
    texto: string,
    patrones: RegExp | RegExp[],
  ): string | null {
    const listaPatrones = Array.isArray(patrones) ? patrones : [patrones];

    for (const patron of listaPatrones) {
      const match = texto.match(patron);
      if (match && match[1]) {
        return match[1].trim();
      }
    }

    return null;
  }

  /**
   * Extrae y valida números de teléfono
   */
  private extraerTelefonos(texto: string, patron: RegExp): string[] {
    const telefonos: string[] = [];
    const matches = Array.from(texto.matchAll(patron));

    for (const match of matches) {
      const telefonoLimpio = this.limpiarTelefono(match[1]);
      if (this.validarTelefono(telefonoLimpio)) {
        telefonos.push(telefonoLimpio);
      }
    }

    // Eliminar duplicados
    return [...new Set(telefonos)];
  }

  /**
   * Limpia un número de teléfono
   */
  private limpiarTelefono(telefono: string): string {
    return telefono.replace(/\D/g, '').slice(-10);
  }

  /**
   * Valida que un teléfono tenga 10 dígitos
   */
  private validarTelefono(telefono: string): boolean {
    return /^\d{10}$/.test(telefono);
  }

  /**
   * Formatea un teléfono para visualización
   */
  private formatearTelefono(telefono: string): string {
    const limpio = this.limpiarTelefono(telefono);
    if (limpio.length === 10) {
      return `${limpio.slice(0, 3)}-${limpio.slice(3, 6)}-${limpio.slice(6)}`;
    }
    return limpio;
  }

  /**
   * Normaliza el texto para mejor procesamiento
   */
  private normalizarTexto(texto: string): string {
    return texto
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '') // Remover acentos
      .replace(/\s+/g, ' ') // Normalizar espacios
      .trim();
  }

  /**
   * Limpia texto general
   */
  private limpiarTexto(texto: string): string {
    return texto
      .trim()
      .replace(/\s+/g, ' ')
      .replace(/[^\w\s\-.,áéíóúñÑ]/gi, '')
      .substring(0, 100); // Limitar longitud
  }

  /**
   * Limpia y formatea nombres propios
   */
  private limpiarNombre(nombre: string): string {
    return nombre
      .trim()
      .replace(/\s+/g, ' ')
      .replace(/[^\w\s\-áéíóúñÑ]/gi, '')
      .split(' ')
      .map(
        (palabra) =>
          palabra.charAt(0).toUpperCase() + palabra.slice(1).toLowerCase(),
      )
      .join(' ')
      .substring(0, 50);
  }

  /**
   * Obtiene sugerencias basadas en el texto para mejorar la extracción
   */
  obtenerSugerenciasFormato(): Promise<string[]> {
    return Promise.resolve([
      'Formato recomendado:',
      'Expediente: ABC123',
      'Técnico: Juan Pérez',
      'Empresa: Nombre de la Empresa',
      'Folio: FOL-20250804-001',
      'Teléfono Cliente: 3331234567',
      'Centro de Trabajo: Sucursal Norte',
      'Domicilio: Calle Principal #123',
      'Terminal: Caja 01',
      'Ubicación Técnico: En sitio',
    ]);
  }
  async procesarYGuardarCadena(texto: string): Promise<{
    resultado: ResultadoProcesamiento;
    cadenaId: number;
  }> {
    // Guardar cadena original
    const cadena = await this.cadenaTextoRepo.save({
      texto_original: texto,
      procesado: false,
    });

    // Procesar el texto
    const resultado = await this.procesarCadenaTexto(texto);

    // Marcar como procesado
    await this.cadenaTextoRepo.update(cadena.id_cadena, {
      procesado: true,
    });

    return {
      resultado,
      cadenaId: cadena.id_cadena,
    };
  }

  /**
   * Vincula la cadena con el folio creado
   */
  async vincularCadenaConFolio(
    cadenaId: number,
    folioId: number,
  ): Promise<void> {
    await this.cadenaTextoRepo.update(cadenaId, {
      folio: { id_folio: folioId },
    });
  }
}
