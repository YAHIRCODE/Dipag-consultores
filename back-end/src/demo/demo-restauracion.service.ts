import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnApplicationShutdown,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CUENTAS_DEMO, demoPublico } from '../common/demo';
import { Configuracion } from '../configuracion/configuracion.entity';
import { OpcionMemoria } from '../opciones_memoria/opcion-memoria.entity';
import { Usuario } from '../usuarios/usuario.entity';

/** Valores de los datos de demostración (scripts/seed-demo.js). */
const AJUSTES_DEMO = { limite_folios: '10', radio_zona_metros: '200' };

/**
 * Con la demo pública activa, regresa cada cierto tiempo lo que un visitante
 * puede cambiar: los ajustes de Configuración, las casillas ocultas y el estado
 * de las cuentas de prueba. Los folios capturados en la demo se quedan.
 */
@Injectable()
export class DemoRestauracionService
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly log = new Logger('Demo');
  private reloj?: NodeJS.Timeout;

  constructor(
    @InjectRepository(Configuracion)
    private readonly config: Repository<Configuracion>,
    @InjectRepository(OpcionMemoria)
    private readonly opciones: Repository<OpcionMemoria>,
    @InjectRepository(Usuario)
    private readonly usuarios: Repository<Usuario>,
  ) {}

  onApplicationBootstrap() {
    if (!demoPublico()) return;
    const minutos = Number(process.env.DEMO_RESTAURAR_MIN ?? 60);
    void this.restaurar();
    this.reloj = setInterval(() => void this.restaurar(), minutos * 60_000);
    this.reloj.unref();
    this.log.log(`Demo pública activa: se restaura cada ${minutos} min`);
  }

  onApplicationShutdown() {
    clearInterval(this.reloj);
  }

  async restaurar() {
    try {
      for (const [clave, valor] of Object.entries(AJUSTES_DEMO)) {
        await this.config.save({ clave, valor });
      }
      await this.opciones.update({ activo: false }, { activo: true });
      for (const where of Object.values(CUENTAS_DEMO)) {
        await this.usuarios.update(where, {
          activo: true,
          bloqueado: false,
          intentos_fallidos: 0,
          permisos: null,
        });
      }
    } catch (e) {
      this.log.error(`No se pudo restaurar la demo: ${(e as Error).message}`);
    }
  }
}
