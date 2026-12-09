import { Test, TestingModule } from '@nestjs/testing';
import { FoliosService } from './folios.service';

describe('FoliosService', () => {
  let service: FoliosService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [FoliosService],
    })
      .useMocker(() => ({}))
      .compile();

    service = module.get<FoliosService>(FoliosService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});

describe('FoliosService.miTrabajo', () => {
  const hoy = new Date();
  const ayer = new Date(hoy.getTime() - 36 * 3600 * 1000);
  const folio = (id: number, status: string, creado: Date, actualizado: Date, tecnico: string) => ({
    id_folio: id,
    folio_codigo: `F${id}`,
    centro_trabajo: 'Centro Tlaxcala',
    tipo_problema: 'Sin servicio',
    status,
    fecha_creacion: creado,
    fecha_actualizacion: actualizado,
    empresa: { nombre: 'Empresa de prueba' },
    ubicacion_domicilio: '19.31820, -98.23750',
    ubicacion_tecnico: tecnico,
  });

  const crear = (folios: unknown[]) => {
    const repo = { find: jest.fn().mockResolvedValue(folios) };
    const config = { getRadioZona: jest.fn().mockResolvedValue(200) };
    const servicio = new FoliosService(repo as never, {} as never, {} as never, {} as never, config as never);
    return { servicio, repo };
  };

  it('pide solo los folios del técnico', async () => {
    const { servicio, repo } = crear([]);
    await servicio.miTrabajo(7);
    expect(repo.find.mock.calls[0][0].where).toEqual({ usuario: { id_usuario: 7 } });
  });

  it('cuenta lo de hoy y lista lo pendiente, del más antiguo al más reciente', async () => {
    const cerca = '19.31830, -98.23760';
    const lejos = '19.32620, -98.23750';
    const r = await crear([
      folio(1, 'no terminado', ayer, ayer, cerca),
      folio(2, 'finalizado', ayer, hoy, cerca), // capturado ayer, cerrado hoy
      folio(3, 'proceso', hoy, hoy, lejos),
      folio(4, 'finalizado', hoy, hoy, cerca),
    ]).servicio.miTrabajo(7);

    expect(r.hoy).toEqual({ capturados: 2, finalizados: 2, pendientes: 1 });
    expect(r.total).toEqual({ proceso: 1, no_terminado: 1, finalizado: 2 });
    expect(r.pendientes_total).toBe(2);
    expect(r.por_terminar.map((f) => f.id_folio)).toEqual([1, 3]);
    expect(r.por_terminar.map((f) => f.fuera_de_zona)).toEqual([false, true]);
    expect(r.por_terminar[1].distancia_metros).toBeGreaterThan(200);
  });

  it('sin coordenadas no inventa la zona', async () => {
    const r = await crear([folio(1, 'proceso', hoy, hoy, 'En sitio')]).servicio.miTrabajo(7);
    expect(r.por_terminar[0]).toMatchObject({ distancia_metros: null, fuera_de_zona: null });
  });

  it('limita la lista a 20 pero informa el total', async () => {
    const muchos = Array.from({ length: 25 }, (_, i) => folio(i + 1, 'proceso', hoy, hoy, '19.31830, -98.23760'));
    const r = await crear(muchos).servicio.miTrabajo(7);
    expect(r.por_terminar).toHaveLength(20);
    expect(r.pendientes_total).toBe(25);
  });
});
