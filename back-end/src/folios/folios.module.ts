import { Module } from '@nestjs/common';
import { FoliosController } from './folios.controller';
import { FoliosService } from './folios.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Folio } from './folio.entity';
import { OpcionMemoria } from '../opciones_memoria/opcion-memoria.entity';
import { TextoProcessorModule } from '../texto-processor/texto-processor.module';
import { ConfiguracionModule } from '../configuracion/configuracion.module';

import { CadenaTexto } from '../cadenas-texto/cadena-texto.entity';
import { Empresa } from '../empresas/empresa.entity';
import { OpcionesMemoriaController } from '../opciones_memoria/opciones-memoria.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Folio, OpcionMemoria, CadenaTexto, Empresa]),
    TextoProcessorModule,
    ConfiguracionModule,
  ],
  controllers: [FoliosController, OpcionesMemoriaController],
  providers: [FoliosService],
  exports: [FoliosService],
})
export class FoliosModule {}
