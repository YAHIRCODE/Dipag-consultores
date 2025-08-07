import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReportesAvanzadosService } from './reportes-avanzados.service';
import { ReportesAvanzadosController } from './reportes-avanzados.controller';
import { Folio } from '../folios/folio.entity';
import { JwtCustomModule } from '../jwt/jwt.module'; // Si usas JWT

@Module({
  imports: [
    TypeOrmModule.forFeature([Folio]),
    JwtCustomModule, // Si necesitas autenticación
  ],
  controllers: [ReportesAvanzadosController],
  providers: [ReportesAvanzadosService],
  exports: [ReportesAvanzadosService], // Por si otro módulo lo necesita
})
export class ReportesAvanzadosModule {}
