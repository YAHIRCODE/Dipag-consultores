import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { TextoProcessorService } from './texto-processor.service';
import { Usuario } from '../usuarios/usuario.entity';
import { Empresa } from '../empresas/empresa.entity';
import { CadenaTexto } from '../cadenas-texto/cadena-texto.entity';

describe('TextoProcessorService', () => {
  let service: TextoProcessorService;
  const usuarioRepo = { findOne: jest.fn() };
  const empresaRepo = { findOne: jest.fn(), find: jest.fn() };
  const cadenaTextoRepo = { save: jest.fn(), update: jest.fn() };

  beforeEach(async () => {
    jest.resetAllMocks();
    usuarioRepo.findOne.mockResolvedValue(null);
    empresaRepo.findOne.mockResolvedValue(null);
    empresaRepo.find.mockResolvedValue([]);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TextoProcessorService,
        { provide: getRepositoryToken(Usuario), useValue: usuarioRepo },
        { provide: getRepositoryToken(Empresa), useValue: empresaRepo },
        { provide: getRepositoryToken(CadenaTexto), useValue: cadenaTextoRepo },
      ],
    }).compile();

    service = module.get<TextoProcessorService>(TextoProcessorService);
  });

  describe('extraerCampos', () => {
    it('lee un campo por línea sin mezclar valores (cadena 2 de la BD)', () => {
      const texto = [
        'Expediente: TEC001',
        'Técnico: Juan Pérez',
        'Empresa: OXXO',
        'Folio: FOL-20250804-999',
        'Teléfono Cliente: 333-987-6543',
        'Centro de Trabajo: Sucursal Centro',
        'Domicilio: Av. Hidalgo 789',
        'Terminal: Caja Principal',
        'Ubicación Técnico: En área de cajas',
      ].join('\n');

      expect(service.extraerCampos(texto)).toEqual({
        expediente: 'TEC001',
        nombreTecnico: 'Juan Pérez',
        empresa: 'OXXO',
        folio: 'FOL-20250804-999',
        telefonoCliente: '3339876543',
        centroTrabajo: 'Sucursal Centro',
        ubicacionDomicilio: 'Av. Hidalgo 789',
        ubicacionTerminal: 'Caja Principal',
        ubicacionTecnico: 'En área de cajas',
      });
    });

    it('no deja que un campo absorba al siguiente', () => {
      const campos = service.extraerCampos(
        'Empresa: OXXO\nTécnico: Ana López\nTeléfono Técnico: 222 111 3344',
      );
      expect(campos.empresa).toBe('OXXO');
      expect(campos.nombreTecnico).toBe('Ana López');
      expect(campos.telefonoTecnico).toBe('2221113344');
    });

    it('lee varias etiquetas en una sola línea', () => {
      const campos = service.extraerCampos(
        'Folio: FOL-1, Empresa: DHL, Centro de trabajo: Sucursal Norte, Tel cliente: (33) 1234-5678',
      );
      expect(campos).toMatchObject({
        folio: 'FOL-1',
        empresa: 'DHL',
        centroTrabajo: 'Sucursal Norte',
        telefonoCliente: '3312345678',
      });
    });

    it('conserva las coordenadas completas', () => {
      const campos = service.extraerCampos(
        'Ubicación Técnico: 19.3182, -98.2375\nUbicación Terminal: 19.3190, -98.2401',
      );
      expect(campos.ubicacionTecnico).toBe('19.3182, -98.2375');
      expect(campos.ubicacionTerminal).toBe('19.3190, -98.2401');
    });

    it('distingue teléfono del técnico y del cliente', () => {
      const campos = service.extraerCampos(
        'Teléfono Técnico: 246 100 2000\nTeléfono Cliente: 246 300 4000',
      );
      expect(campos.telefonoTecnico).toBe('2461002000');
      expect(campos.telefonoCliente).toBe('2463004000');
    });

    it('acepta etiquetas sin acentos y con mayúsculas', () => {
      const campos = service.extraerCampos(
        'TECNICO: Luis Hernandez\nUBICACION DOMICILIO: Calle 5 #12',
      );
      expect(campos.nombreTecnico).toBe('Luis Hernandez');
      expect(campos.ubicacionDomicilio).toBe('Calle 5 #12');
    });

    it('deja un teléfono incompleto tal cual para que se revise', () => {
      expect(
        service.extraerCampos('Teléfono Cliente: 12345').telefonoCliente,
      ).toBe('12345');
    });

    it('usa patrones cuando el texto no trae etiquetas', () => {
      const campos = service.extraerCampos(
        'Se atendió el folio FOL-20250804-001 en sucursal Norte, tel 3331234567',
      );
      expect(campos.folio).toBe('FOL-20250804-001');
      expect(campos.telefonoCliente).toBe('3331234567');
    });
  });

  describe('procesarCadenaTexto', () => {
    it('procesa la cadena 1 de la BD y avisa que falta el folio', async () => {
      const resultado = await service.procesarCadenaTexto(
        'Expediente: TEC001\nTécnico: Juan Pérez\nEmpresa: OXXO\nTeléfono Cliente: 333-123-4567\nCentro de Trabajo: Sucursal Norte\nDomicilio: Av. López Mateos 1234',
      );

      expect(resultado.datos).toMatchObject({
        expediente: 'TEC001',
        empresa: 'OXXO',
        telefonoCliente: '3331234567',
        centroTrabajo: 'Sucursal Norte',
        ubicacionDomicilio: 'Av. López Mateos 1234',
      });
      expect(resultado.datos.confianza).toBe(60);
      expect(resultado.exito).toBe(true);
      expect(resultado.advertencias).toContain(
        'No se encontró un folio en el texto',
      );
    });

    it('avisa cuando un teléfono no tiene 10 dígitos', async () => {
      const resultado = await service.procesarCadenaTexto(
        'Folio: F1\nTeléfono Cliente: 12345',
      );
      expect(resultado.advertencias).toContain(
        'El teléfono "12345" no tiene 10 dígitos; revíselo antes de guardar',
      );
    });

    it('completa técnico y empresa desde la base de datos', async () => {
      usuarioRepo.findOne.mockResolvedValue({
        id_usuario: 3,
        nombre: 'Luis',
        telefono: '2461112233',
        empresa: { id_empresa: 2, nombre: 'cyberpuerta' },
      });

      const resultado = await service.procesarCadenaTexto(
        'Expediente: TEC123\nFolio: F1',
      );

      expect(resultado.datos).toMatchObject({
        usuarioId: 3,
        nombreTecnico: 'Luis',
        empresa: 'cyberpuerta',
        empresaId: 2,
      });
    });
  });
});
