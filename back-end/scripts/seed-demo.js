// Datos de demostración. Crea el esquema si la base está vacía y agrega, sin
// borrar nada, usuarios, empresas, casillas y folios con fecha de hoy.
// Uso: npm run build && node scripts/seed-demo.js
// Requiere DEMO_PASSWORD en .env (solo para bases de desarrollo o demo).
const path = require('path');
const root = path.resolve(__dirname, '..');
process.loadEnvFile(path.join(root, '.env'));
require('reflect-metadata');
const { DataSource, Like } = require('typeorm');
const bcrypt = require('bcrypt');

const password = process.env.DEMO_PASSWORD;
if (!password || password.length < 8) {
  console.error('Define DEMO_PASSWORD (8 caracteres o más) en back-end/.env');
  process.exit(1);
}

if (!['localhost', '127.0.0.1'].includes(process.env.DB_HOST)) {
  console.error('Los datos de demo solo se cargan en una base local (DB_HOST)');
  process.exit(1);
}

const nuevaFuente = () =>
  new DataSource({
    type: 'mysql',
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    username: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    timezone: process.env.DB_TIMEZONE || 'local',
    entities: [path.join(root, 'dist/**/*.entity.js')],
  });

async function conectar() {
  for (let i = 1; ; i++) {
    try {
      return await nuevaFuente().initialize();
    } catch (e) {
      if (i >= 60) throw e;
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
}

async function buscarOCrear(repo, where, datos) {
  return (await repo.findOne({ where })) ?? repo.save({ ...where, ...datos });
}

const CENTROS = [
  ['Centro Tlaxcala', 19.3182, -98.2375],
  ['Centro Apizaco', 19.4131, -98.1406],
  ['Centro Huamantla', 19.3136, -97.9225],
];
const PROBLEMAS = ['Sin servicio', 'Intermitencia', 'Cambio de equipo', 'Instalación'];
const OPCIONES = ['Cliente ausente', 'Cable dañado', 'Equipo reemplazado', 'Servicio restablecido', 'Requiere segunda visita'];

(async () => {
  const ds = await conectar();
  if (!(await ds.query('SHOW TABLES')).length) await ds.synchronize();
  const repo = (n) => ds.getRepository(n);
  const hash = await bcrypt.hash(password, 10);

  const empresas = [];
  for (const [nombre, expediente] of [['Empresa de prueba', 'EMP-001'], ['Redes del Altiplano', 'EMP-002'], ['Enlaces Tlaxcala', 'EMP-003']]) {
    empresas.push(await buscarOCrear(repo('Empresa'), { nombre }, { expediente }));
  }

  const usuario = (where, datos) =>
    buscarOCrear(repo('Usuario'), where, { password: hash, ...datos });
  await usuario({ username: 'admin' }, { nombre: 'Admin Demo', rol: 'admin' });
  const sup = await usuario({ username: 'supervisor' }, { nombre: 'Supervisor Demo', rol: 'supervisor' });
  // El supervisor registra su equipo con nombre y expediente
  if (!sup.expediente) await repo('Usuario').update(sup.id_usuario, { expediente: 'S-001' });
  const tecnicos = [];
  for (const [nombre, expediente, i] of [['Tecnico Demo', 'T-001', 0], ['Laura Méndez', 'T-002', 1], ['Carlos Rojas', 'T-003', 2]]) {
    tecnicos.push(await usuario({ expediente }, { nombre, rol: 'tecnico', empresa: empresas[i] }));
  }

  const opciones = [];
  for (const descripcion of OPCIONES) {
    opciones.push(await buscarOCrear(repo('OpcionMemoria'), { descripcion }, {}));
  }
  await buscarOCrear(repo('Configuracion'), { clave: 'limite_folios' }, { valor: '10' });
  await buscarOCrear(repo('Configuracion'), { clave: 'radio_zona_metros' }, { valor: '200' });

  const hoy = new Date();
  const dia = `${hoy.getFullYear()}${String(hoy.getMonth() + 1).padStart(2, '0')}${String(hoy.getDate()).padStart(2, '0')}`;
  const prefijo = `D${dia}-`;
  if (!(await repo('Folio').count({ where: { folio_codigo: Like(`${prefijo}%`) } }))) {
    for (let i = 0; i < 14; i++) {
      const [centro, lat, lng] = CENTROS[[0, 0, 1, 0, 1, 2, 0][i % 7]];
      // Uno de cada cuatro queda a unos 900 m: el calificador lo marca fuera de zona
      const desvio = i % 4 === 3 ? 0.008 : 0.0004;
      const marcadas = [opciones[i % opciones.length]];
      const folio = await repo('Folio').save({
        folio_codigo: `${prefijo}${String(i + 1).padStart(2, '0')}`,
        usuario: tecnicos[i % 3],
        empresa: empresas[(i * 2) % 3],
        centro_trabajo: centro,
        tipo_problema: PROBLEMAS[i % 4],
        status: ['proceso', 'finalizado', 'finalizado', 'no terminado'][i % 4],
        uso_app: i % 3 !== 0,
        telefono_cliente: `246000${String(1000 + i)}`,
        ubicacion_domicilio: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
        ubicacion_terminal: `${(lat + 0.0006).toFixed(5)}, ${(lng + 0.0005).toFixed(5)}`,
        ubicacion_tecnico: `${(lat + desvio).toFixed(5)}, ${lng.toFixed(5)}`,
        campo_memoria: marcadas.map((o) => o.descripcion).join(', '),
        opcionesMemoria: marcadas,
      });
      await repo('CadenaTexto').save({
        texto_original: `Folio: ${folio.folio_codigo}\nCentro de Trabajo: ${centro}\n(dato de demostración)`,
        procesado: true,
        folio,
      });
    }
    console.log('Folios de hoy creados: 14');
  } else {
    console.log('Ya había folios de demostración de hoy');
  }
  await ds.destroy();
  console.log('Usuarios: admin, supervisor y técnicos T-001, T-002, T-003');
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
