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

const CAMPOS_EXTRAIBLES = [
  'expediente',
  'empresa',
  'nombreTecnico',
  'telefonoTecnico',
  'folio',
  'telefonoCliente',
  'centroTrabajo',
  'ubicacionDomicilio',
  'ubicacionTerminal',
  'ubicacionTecnico',
] as const;

export type CampoExtraible = (typeof CAMPOS_EXTRAIBLES)[number];
export type CamposExtraidos = Partial<Record<CampoExtraible, string>>;

/**
 * Etiquetas aceptadas para cada campo, en minúsculas y sin acentos.
 */
const ETIQUETAS: Record<CampoExtraible, string[]> = {
  expediente: [
    'expediente',
    'expediente tecnico',
    'no expediente',
    'exp',
    'exp.',
    'expte',
    'expte.',
  ],
  nombreTecnico: ['tecnico', 'nombre tecnico', 'nombre del tecnico', 'nombre'],
  telefonoTecnico: [
    'telefono tecnico',
    'telefono del tecnico',
    'tel tecnico',
    'tel. tecnico',
    'celular tecnico',
    'cel tecnico',
  ],
  empresa: ['empresa', 'compania', 'company'],
  folio: ['folio', 'no folio', 'no. folio', 'numero de folio'],
  telefonoCliente: [
    'telefono cliente',
    'telefono del cliente',
    'tel cliente',
    'tel. cliente',
    'celular cliente',
    'cel cliente',
    'telefono',
    'tel',
    'tel.',
  ],
  centroTrabajo: ['centro de trabajo', 'centro trabajo', 'sucursal'],
  ubicacionDomicilio: [
    'ubicacion domicilio',
    'ubicacion del domicilio',
    'domicilio',
    'direccion',
  ],
  ubicacionTerminal: [
    'ubicacion terminal',
    'ubicacion de la terminal',
    'terminal',
  ],
  ubicacionTecnico: ['ubicacion tecnico', 'ubicacion del tecnico'],
};

const ALIAS_A_CAMPO = new Map<string, CampoExtraible>(
  (Object.entries(ETIQUETAS) as [CampoExtraible, string[]][]).flatMap(
    ([campo, alias]) =>
      alias.map((a) => [a, campo] as [string, CampoExtraible]),
  ),
);

// La alternativa más larga va primero, para que "telefono tecnico" gane a
// "telefono" y "ubicacion tecnico" gane a "tecnico".
const PATRON_ETIQUETAS = new RegExp(
  '(^|[^a-z0-9])(' +
    [...ALIAS_A_CAMPO.keys()]
      .sort((a, b) => b.length - a.length)
      .map((a) =>
        a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+'),
      )
      .join('|') +
    ')\\s*:',
  'g',
);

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
   * Procesa una cadena de texto y extrae información relevante.
   *
   * Primero lee el formato "Etiqueta: valor" (una o varias etiquetas por
   * línea). Solo si el texto no trae ninguna etiqueta conocida se intenta
   * extraer con patrones sobre texto libre.
   */
  async procesarCadenaTexto(texto: string): Promise<ResultadoProcesamiento> {
    this.logger.log('Iniciando procesamiento de texto');

    const advertencias: string[] = [];
    const sugerencias: string[] = [];
    const datos: DatosExtraidos = {
      textoOriginal: texto,
      confianza: 0,
      ...this.extraerCampos(texto),
    };

    if (!datos.folio) {
      advertencias.push('No se encontró un folio en el texto');
      sugerencias.push('Considere generar un folio automático');
    }

    if (!datos.telefonoCliente && !datos.telefonoTecnico) {
      advertencias.push('No se encontraron teléfonos válidos');
    }
    for (const campo of ['telefonoCliente', 'telefonoTecnico'] as const) {
      const telefono = datos[campo];
      if (telefono && !this.validarTelefono(telefono)) {
        advertencias.push(
          `El teléfono "${telefono}" no tiene 10 dígitos; revíselo antes de guardar`,
        );
      }
    }

    const camposEncontrados = CAMPOS_EXTRAIBLES.filter((c) => datos[c]).length;
    datos.confianza = Math.round(
      (camposEncontrados / CAMPOS_EXTRAIBLES.length) * 100,
    );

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
   * Extrae los campos de la cadena sin consultar la base de datos.
   * Los teléfonos válidos se devuelven como 10 dígitos.
   */
  extraerCampos(texto: string): CamposExtraidos {
    const crudos = this.extraerPorEtiquetas(texto);
    const fuente =
      Object.keys(crudos).length > 0 ? crudos : this.extraerConPatrones(texto);

    const campos: CamposExtraidos = {};
    for (const campo of CAMPOS_EXTRAIBLES) {
      const valor = fuente[campo] ? this.limpiarValor(fuente[campo]) : '';
      if (!valor) continue;

      switch (campo) {
        case 'expediente':
        case 'folio':
          campos[campo] = valor.toUpperCase();
          break;
        case 'telefonoCliente':
        case 'telefonoTecnico': {
          const limpio = this.limpiarTelefono(valor);
          campos[campo] = this.validarTelefono(limpio) ? limpio : valor;
          break;
        }
        case 'nombreTecnico':
          campos[campo] = this.limpiarNombre(valor);
          break;
        default:
          campos[campo] = valor;
      }
    }
    return campos;
  }

  /**
   * Lee el formato "Etiqueta: valor". Cada valor termina donde empieza la
   * siguiente etiqueta o en el salto de línea, lo que ocurra primero, así
   * que funciona con una etiqueta por línea o con varias en la misma línea.
   */
  private extraerPorEtiquetas(texto: string): CamposExtraidos {
    // Misma longitud que el original: las posiciones sirven para ambos.
    const plano = this.quitarAcentosMismaLongitud(texto).toLowerCase();

    const encontrados: {
      campo: CampoExtraible;
      inicioEtiqueta: number;
      inicioValor: number;
    }[] = [];
    let match: RegExpExecArray | null;
    PATRON_ETIQUETAS.lastIndex = 0;
    while ((match = PATRON_ETIQUETAS.exec(plano)) !== null) {
      const alias = match[2].replace(/\s+/g, ' ');
      const campo = ALIAS_A_CAMPO.get(alias);
      if (!campo) continue;
      encontrados.push({
        campo,
        inicioEtiqueta: match.index + match[1].length,
        inicioValor: match.index + match[0].length,
      });
    }

    const resultado: CamposExtraidos = {};
    encontrados.forEach((actual, i) => {
      const fin =
        i + 1 < encontrados.length
          ? encontrados[i + 1].inicioEtiqueta
          : texto.length;
      const valor = texto.slice(actual.inicioValor, fin).split(/\r?\n/)[0];
      // Si una etiqueta se repite, se queda la primera que traiga valor.
      if (!resultado[actual.campo] && this.limpiarValor(valor)) {
        resultado[actual.campo] = valor;
      }
    });
    return resultado;
  }

  /**
   * Respaldo para texto libre sin etiquetas.
   */
  private extraerConPatrones(texto: string): CamposExtraidos {
    const textoNormalizado = this.normalizarTexto(texto);
    const resultado: CamposExtraidos = {};

    const patrones: Partial<Record<CampoExtraible, RegExp[]>> = {
      expediente: [
        /(?:expediente|exp\.?|expte\.?)[:\s]*([A-Z]{1,3}[-]?\d{3,6})/i,
        /\b(EXP\d{4,6})\b/i,
      ],
      folio: [
        /(?:folio|fol\.?)[:\s]*([A-Z0-9-]+)/i,
        /\b(FOL[-]?\d{4}[-]?\d{3,4})\b/i,
      ],
      empresa: [/(?:empresa|compania|company|cia\.?)[:\s]*([^,\n]{2,50})/i],
      centroTrabajo: [
        /(?:centro\s+de\s+trabajo|sucursal|oficina|sede)[:\s]*([^,\n]{2,50})/i,
      ],
      nombreTecnico: [
        /(?:tecnico|atendio|atiende|responsable)[:\s]*([A-Za-z\s]{3,50})(?:[,\n.]|$)/i,
      ],
      ubicacionDomicilio: [
        /(?:domicilio|direccion|dir\.?)[:\s]*([^\n]{5,100})/i,
      ],
      ubicacionTerminal: [/(?:terminal|equipo)[:\s]*([^\n]{3,100})/i],
    };

    for (const campo of Object.keys(patrones) as CampoExtraible[]) {
      const valor = this.buscarConPatrones(textoNormalizado, patrones[campo]!);
      if (valor) resultado[campo] = valor;
    }

    const telefonos = this.extraerTelefonos(
      textoNormalizado,
      /(?:tel[efono]*\.?|cel[ular]*\.?)[^\d\n]{0,20}([\d\s\-().]{10,})/gi,
    );
    if (telefonos[0]) resultado.telefonoCliente = telefonos[0];
    if (telefonos[1]) resultado.telefonoTecnico = telefonos[1];

    return resultado;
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
      .replace(/[ \t]+/g, ' ') // Normalizar espacios sin perder los saltos de l\u00ednea
      .trim();
  }

  /**
   * Quita acentos car\u00e1cter por car\u00e1cter sin cambiar la longitud del texto,
   * para que las posiciones encontradas sirvan tambi\u00e9n en el original.
   */
  private quitarAcentosMismaLongitud(texto: string): string {
    return texto
      .split('')
      .map((c) => c.normalize('NFD').charAt(0))
      .join('');
  }

  /**
   * Limpia un valor extra\u00eddo sin quitarle caracteres \u00fatiles como "#" o "-".
   */
  private limpiarValor(valor: string): string {
    return valor
      .replace(/\s+/g, ' ')
      .replace(/^[\s,;|:]+|[\s,;|]+$/g, '')
      .substring(0, 255);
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
