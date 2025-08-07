import { Module } from '@nestjs/common';
import { ReportesService } from './reportes.service';
import { ReportesController } from './reportes.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Reporte } from './reporte.entity';
import { JwtCustomModule } from '../jwt/jwt.module';
import { Folio } from '../folios/folio.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Reporte, Folio]), JwtCustomModule],
  providers: [ReportesService],
  controllers: [ReportesController],
})
export class ReportesModule {}
