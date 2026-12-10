import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Configuracion } from '../configuracion/configuracion.entity';
import { OpcionMemoria } from '../opciones_memoria/opcion-memoria.entity';
import { Usuario } from '../usuarios/usuario.entity';
import { DemoRestauracionService } from './demo-restauracion.service';

@Module({
  imports: [TypeOrmModule.forFeature([Configuracion, OpcionMemoria, Usuario])],
  providers: [DemoRestauracionService],
})
export class DemoModule {}
