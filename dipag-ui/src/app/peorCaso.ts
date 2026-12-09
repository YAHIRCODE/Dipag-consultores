/**
 * Datos de peor caso para revisar la interfaz (break-ui). Solo se carga en desarrollo,
 * con `?data=peor`, `?data=uno` o `?data=vacio` en la URL (ver api.ts y SelectorDatos.tsx).
 * Cambia las respuestas reales de la API, no los componentes: así se prueba lo que de verdad se pinta.
 */

// Valores plausibles, no relleno: nombres compuestos reales, centros y compañías con razón social larga
const NOMBRES = ['María Guadalupe Hernández-Ortiz Montes de Oca III', 'Jo', 'Aleksandra Wiśniewska-Kowalczyk'];
const EMPRESAS = ['Telecomunicaciones y Servicios Integrales del Altiplano, S.A. de C.V.', 'Ñu', 'Grupo Corporativo de Redes del Centro'];
const CENTROS = ['Centro de Atención Regional Tlaxcala–Apizaco Zona Norte', 'Centro Huamantla', 'Centro de Operación Calpulalpan y Sierra'];
const FOLIOS = ['D20261205-000123-REPROGRAMADO', 'F1', 'D20261205-04'];
const PROBLEMAS = ['Intermitencia en el servicio después de cambio de equipo por garantía', 'Sin servicio', 'Instalación'];

/** Llaves de texto y la lista de valores que le tocan a cada una. */
const TEXTOS: Record<string, string[]> = {
  nombre: NOMBRES,
  tecnico: NOMBRES,
  compania: EMPRESAS,
  empresa: EMPRESAS,
  centro_trabajo: CENTROS,
  zona: CENTROS,
  folio: FOLIOS,
  folio_codigo: FOLIOS,
  tipo_problema: PROBLEMAS,
  descripcion: ['Se reemplazó el módem y se reconfiguró la red inalámbrica del cliente', 'Otro', 'Cliente ausente'],
  contacto_principal: ['Bartholomew Fitzgerald-Hernández', '—', 'Lic. Ana'],
};

function cambiar(valor: unknown, llave: string, i: number): unknown {
  if (Array.isArray(valor)) return valor.map((v, j) => cambiar(v, llave, j));
  if (valor && typeof valor === 'object') {
    return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, cambiar(v, llave === 'empresa' && k === 'nombre' ? 'compania' : k, i)]));
  }
  const lista = TEXTOS[llave];
  if (typeof valor === 'string' && lista) return lista[i % lista.length];
  // Números grandes donde hay conteos: separadores de miles
  if (typeof valor === 'number' && /^(total|total_folios)$/.test(llave)) return i === 0 ? 1284 : valor;
  return valor;
}

export function aplicarEscenario(escenario: string, ruta: string, datos: unknown): unknown {
  // El perfil y la configuración no se tocan: sin ellos no se puede navegar
  if (/^\/(perfil|permisos|configuracion)/.test(ruta)) return datos;
  const centros = ruta.startsWith('/dashboard/folios-centro-trabajo');

  if (escenario === 'vacio') {
    if (centros) return { labels: [], data: [] };
    return Array.isArray(datos) ? [] : datos;
  }
  if (escenario === 'uno') {
    if (centros) {
      const d = datos as { labels: string[]; data: number[] };
      return { labels: d.labels.slice(0, 1), data: [1] };
    }
    return Array.isArray(datos) ? datos.slice(0, 1) : datos;
  }
  if (escenario === 'peor') {
    // En los reportes por niveles el nombre del centro es la llave del siguiente nivel: se deja real
    if (ruta.startsWith('/reportes-avanzados')) return datos;
    if (centros) {
      // Ocho centros: el pastel debe agrupar en "Otros"
      return { labels: [...CENTROS, 'Centro Tlaxco', 'Centro Zacatelco', 'Centro Chiautempan', 'Centro Tetla', 'Centro Nanacamilpa'], data: [1284, 3, 1, 640, 2, 1, 75, 9] };
    }
    return cambiar(datos, '', 0);
  }
  return datos;
}
