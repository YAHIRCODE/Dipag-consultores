import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TextoProcessorService } from './texto-processor.service';
import { TextoProcessorController } from './texto-processor.controller';
import { Usuario } from '../usuarios/usuario.entity';
import { Empresa } from '../empresas/empresa.entity';
import { CadenaTexto } from '../cadenas-texto/cadena-texto.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Usuario, Empresa, CadenaTexto])],
  controllers: [TextoProcessorController],
  providers: [TextoProcessorService],
  exports: [TextoProcessorService], // Para usar en otros módulos
})
export class TextoProcessorModule {}
