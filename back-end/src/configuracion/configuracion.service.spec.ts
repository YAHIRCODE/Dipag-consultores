import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ParseIntPipe } from '@nestjs/common';
import { ValidationPipe } from '@nestjs/common';
import { Configuracion } from './configuracion.entity';
import {
  ConfiguracionService,
  LIMITE_FOLIOS_POR_DEFECTO,
} from './configuracion.service';
import { UpdateLimiteFoliosDto } from './dto/update-limite-folios.dto';

describe('ConfiguracionService', () => {
  let service: ConfiguracionService;
  const repo = { findOne: jest.fn(), save: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        ConfiguracionService,
        { provide: getRepositoryToken(Configuracion), useValue: repo },
      ],
    }).compile();
    service = module.get(ConfiguracionService);
  });

  it('devuelve el límite guardado', async () => {
    repo.findOne.mockResolvedValue({ clave: 'limite_folios', valor: '25' });
    await expect(service.getLimiteFolios()).resolves.toBe(25);
  });

  it('usa el valor por defecto si no hay fila o el valor es inválido', async () => {
    repo.findOne.mockResolvedValue(null);
    await expect(service.getLimiteFolios()).resolves.toBe(
      LIMITE_FOLIOS_POR_DEFECTO,
    );
    repo.findOne.mockResolvedValue({ valor: 'abc' });
    await expect(service.getLimiteFolios()).resolves.toBe(
      LIMITE_FOLIOS_POR_DEFECTO,
    );
  });

  it('guarda el límite como texto', async () => {
    await service.setLimiteFolios(30);
    expect(repo.save).toHaveBeenCalledWith({
      clave: 'limite_folios',
      valor: '30',
    });
  });

  describe('validación', () => {
    const pipe = new ValidationPipe({ whitelist: true, transform: true });
    const validar = (valor: unknown) =>
      pipe.transform(
        { valor },
        { type: 'body', metatype: UpdateLimiteFoliosDto },
      );

    it('acepta un entero entre 1 y 100', async () => {
      await expect(validar(15)).resolves.toBeDefined();
    });
    it.each([0, 101, 5.5, 'diez', null])('rechaza %p', async (v) => {
      await expect(validar(v)).rejects.toThrow();
    });
  });

  it('ParseIntPipe opcional deja pasar undefined (sin ?limite=)', async () => {
    const pipe = new ParseIntPipe({ optional: true });
    await expect(
      pipe.transform(undefined as unknown as string, {
        type: 'query',
        data: 'limite',
      }),
    ).resolves.toBeUndefined();
    await expect(
      pipe.transform('7', { type: 'query', data: 'limite' }),
    ).resolves.toBe(7);
    await expect(
      pipe.transform('x', { type: 'query', data: 'limite' }),
    ).rejects.toThrow();
  });
});
