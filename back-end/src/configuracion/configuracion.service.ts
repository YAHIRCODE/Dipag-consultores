import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Configuracion } from './configuracion.entity';

export const CLAVE_LIMITE_FOLIOS = 'limite_folios';
export const LIMITE_FOLIOS_POR_DEFECTO = 10;

@Injectable()
export class ConfiguracionService {
  constructor(
    @InjectRepository(Configuracion)
    private configRepo: Repository<Configuracion>,
  ) {}

  /** Número X de folios que muestra el panel. Si no está configurado, usa el valor por defecto. */
  async getLimiteFolios(): Promise<number> {
    const fila = await this.configRepo.findOne({
      where: { clave: CLAVE_LIMITE_FOLIOS },
    });
    const valor = Number(fila?.valor);
    return Number.isInteger(valor) && valor > 0
      ? valor
      : LIMITE_FOLIOS_POR_DEFECTO;
  }

  async setLimiteFolios(valor: number): Promise<number> {
    // save() inserta la fila si no existe y la actualiza si ya existe
    await this.configRepo.save({
      clave: CLAVE_LIMITE_FOLIOS,
      valor: String(valor),
    });
    return valor;
  }
}
