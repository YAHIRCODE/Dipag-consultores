import type { Empresa, Folio, FolioStatus, Role, Ubicacion, Usuario, Zona } from '../types';

interface CentroSeed {
  nombre: string;
  zona: Zona;
  abbr: string;
  direccion: string;
  lat: number;
  lng: number;
  empresas: string[];
}

const CENTROS: CentroSeed[] = [
  { nombre: 'Planta Zapopan', zona: 'Guadalajara', abbr: 'GDL', direccion: 'Av. Vallarta 3200, Zapopan, Jal.', lat: 20.7214, lng: -103.3918, empresas: ['Industrias Rivera S.A. de C.V.', 'Comercializadora Delta', 'Alimentos La Sierra'] },
  { nombre: 'Bodega Tlaquepaque', zona: 'Guadalajara', abbr: 'GDL', direccion: 'Periférico Sur 7800, Tlaquepaque, Jal.', lat: 20.5998, lng: -103.3167, empresas: ['Logística del Pacífico', 'Industrias Rivera S.A. de C.V.'] },
  { nombre: 'Planta Tlajomulco', zona: 'Guadalajara', abbr: 'GDL', direccion: 'Camino Real a Colima 910, Tlajomulco, Jal.', lat: 20.4735, lng: -103.4471, empresas: ['Alimentos La Sierra', 'Logística del Pacífico'] },
  { nombre: 'Planta Apodaca', zona: 'Monterrey', abbr: 'MTY', direccion: 'Av. Industrial 455, Apodaca, N.L.', lat: 25.7818, lng: -100.1883, empresas: ['Plásticos del Norte', 'Aceros Monterrey'] },
  { nombre: 'Nave San Nicolás', zona: 'Monterrey', abbr: 'MTY', direccion: 'Carr. a Laredo km 12, Escobedo, N.L.', lat: 25.7967, lng: -100.318, empresas: ['Aceros Monterrey', 'Plásticos del Norte', 'Constructora Ibarra'] },
  { nombre: 'Planta Iztapalapa', zona: 'Ciudad de México', abbr: 'CDMX', direccion: 'Calz. Ermita Iztapalapa 2310, CDMX', lat: 19.3574, lng: -99.0925, empresas: ['Grupo Textil Anáhuac', 'Constructora Ibarra'] },
];

const PROBLEMAS = [
  'Falla en equipo de bombeo',
  'Daño en estructura de racks',
  'Corto circuito en tablero',
  'Inundación en bodega',
  'Incendio en almacén',
  'Robo de mercancía',
  'Daño por viento',
  'Falla eléctrica',
];

const TECNICOS: Record<Zona, { nombre: string; expediente: string }[]> = {
  Guadalajara: [
    { nombre: 'Mauricio Torres', expediente: 'TEC-0142' },
    { nombre: 'Daniela Ortiz', expediente: 'TEC-0098' },
  ],
  Monterrey: [
    { nombre: 'Jorge Prieto', expediente: 'TEC-0211' },
    { nombre: 'Luis Ramírez', expediente: 'TEC-0177' },
  ],
  'Ciudad de México': [{ nombre: 'Sofía Beltrán', expediente: 'TEC-0230' }],
};

/** Generador pseudoaleatorio determinista para que los datos de ejemplo no cambien entre cargas. */
function rng(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const LADA: Record<Zona, string> = { Guadalajara: '33', Monterrey: '81', 'Ciudad de México': '55' };

export function buildMockFolios(now: Date = new Date()): Folio[] {
  const r = rng(7);
  const pick = <T,>(list: T[]): T => list[Math.floor(r() * list.length)];
  const out: Folio[] = [];

  for (let i = 0; i < 64; i++) {
    const c = pick(CENTROS);
    const empresa = pick(c.empresas);
    const t = pick(TECNICOS[c.zona]);
    const roll = r();
    const estado: FolioStatus = roll < 0.55 ? 'finalizado' : roll < 0.88 ? 'en_proceso' : 'fuera_de_zona';
    const minutos = i < 40 ? 6 + i * 11 : 840 + (i - 40) * 95;
    const folio = String(784700 - i * 5);
    const expediente = `2026-${c.abbr}-${String(480 - i).padStart(5, '0')}`;
    const problema = pick(PROBLEMAS);
    const tel = `${LADA[c.zona]} ${String(1000 + Math.floor(r() * 8999))} ${String(1000 + Math.floor(r() * 8999))}`;

    const domicilio: Ubicacion = { direccion: c.direccion, lat: c.lat + (r() - 0.5) * 0.004, lng: c.lng + (r() - 0.5) * 0.004 };
    const terminal: Ubicacion = { direccion: `Terminal de captura · ${c.zona}`, lat: c.lat + (r() - 0.5) * 0.012, lng: c.lng + (r() - 0.5) * 0.012 };
    const lejos = estado === 'fuera_de_zona';
    const desvio = lejos ? 0.12 : 0.006;
    const posicion: Ubicacion = { direccion: 'Posición GPS del técnico', lat: c.lat + (r() - 0.5) * desvio * 2, lng: c.lng + (r() - 0.5) * desvio * 2 };

    out.push({
      id: `f-${folio}`,
      folio,
      expediente,
      empresa,
      centroTrabajo: c.nombre,
      tecnico: t.nombre,
      zona: c.zona,
      estado,
      ubicacion: c.direccion,
      telefonos: [tel],
      creadoEn: new Date(now.getTime() - minutos * 60_000).toISOString(),
      ubicaciones: { domicilio, terminal, tecnico: posicion },
      textoOriginal: `Expediente: ${expediente}\nFolio: ${folio}\nEmpresa: ${empresa}\nCentro de trabajo: ${c.nombre}\nTel: ${tel}\nUbicación: ${c.direccion}\nReporte: ${problema}`,
      cadenaId: 9100 + i,
      tags: [problema, c.nombre],
    });
  }
  return out;
}

const EMPRESAS_SEED: Omit<Empresa, 'id'>[] = [
  { nombre: 'Industrias Rivera S.A. de C.V.', rfc: 'IRI100315KT2', contacto: 'Ing. Patricia Rivera', telefono: '33 1234 5678', activa: true },
  { nombre: 'Comercializadora Delta', rfc: 'CDE090722AB3', contacto: 'Lic. Héctor Navarro', telefono: '33 3611 9087', activa: true },
  { nombre: 'Logística del Pacífico', rfc: 'LPA120508HJ1', contacto: 'Mariana Solís', telefono: '33 4455 2211', activa: true },
  { nombre: 'Alimentos La Sierra', rfc: 'ALS080930QP9', contacto: 'Ramón Cuevas', telefono: '33 2205 7761', activa: true },
  { nombre: 'Aceros Monterrey', rfc: 'AMO050214LL4', contacto: 'Ing. Fernando Garza', telefono: '81 2290 4410', activa: true },
  { nombre: 'Plásticos del Norte', rfc: 'PNO110611RT8', contacto: 'Lucía Treviño', telefono: '81 8800 1234', activa: true },
  { nombre: 'Constructora Ibarra', rfc: 'CIB070125MN6', contacto: 'Arq. Raúl Ibarra', telefono: '55 4410 9923', activa: true },
  { nombre: 'Grupo Textil Anáhuac', rfc: 'GTA130819XZ5', contacto: 'Verónica Pineda', telefono: '55 7812 3340', activa: true },
  { nombre: 'Muebles Ramos', rfc: 'MRA020304CD7', contacto: 'Don Alfredo Ramos', telefono: '33 3123 4455', activa: false },
];

export function buildMockEmpresas(): Empresa[] {
  return EMPRESAS_SEED.map((e, i) => ({ ...e, id: `e-${i + 1}` }));
}

const USUARIOS_SEED: Omit<Usuario, 'id'>[] = [
  { nombre: 'Andrea Salas', expediente: 'ADM-0001', correo: 'andrea.salas@dipag.mx', rol: 'admin' as Role, zona: 'Guadalajara', activo: true },
  { nombre: 'Ricardo Núñez', expediente: 'SUP-0007', correo: 'ricardo.nunez@dipag.mx', rol: 'supervisor', zona: 'Guadalajara', activo: true },
  { nombre: 'Mauricio Torres', expediente: 'TEC-0142', correo: 'mauricio.torres@dipag.mx', rol: 'tecnico', zona: 'Guadalajara', activo: true },
  { nombre: 'Daniela Ortiz', expediente: 'TEC-0098', correo: 'daniela.ortiz@dipag.mx', rol: 'tecnico', zona: 'Guadalajara', activo: true },
  { nombre: 'Jorge Prieto', expediente: 'TEC-0211', correo: 'jorge.prieto@dipag.mx', rol: 'tecnico', zona: 'Monterrey', activo: true },
  { nombre: 'Luis Ramírez', expediente: 'TEC-0177', correo: 'luis.ramirez@dipag.mx', rol: 'tecnico', zona: 'Monterrey', activo: true },
  { nombre: 'Sofía Beltrán', expediente: 'TEC-0230', correo: 'sofia.beltran@dipag.mx', rol: 'tecnico', zona: 'Ciudad de México', activo: true },
  { nombre: 'Esteban Cruz', expediente: 'TEC-0119', correo: 'esteban.cruz@dipag.mx', rol: 'tecnico', zona: 'Guadalajara', activo: false },
];

export function buildMockUsuarios(): Usuario[] {
  return USUARIOS_SEED.map((u, i) => ({ ...u, id: `u-${i + 1}` }));
}
