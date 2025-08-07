import { Module } from '@nestjs/common';
import { FoliosController } from './folios.controller';
import { FoliosService } from './folios.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Folio } from './folio.entity';
import { OpcionMemoria } from '../opciones_memoria/opcion-memoria.entity';
import { TextoProcessorModule } from 'src/texto-processor/texto-processor.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Folio, OpcionMemoria]),
    TextoProcessorModule,
  ],
  controllers: [FoliosController],
  providers: [FoliosService],
  exports: [FoliosService],
})
export class FoliosModule {}
