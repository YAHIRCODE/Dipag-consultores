import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { UsuariosModule } from './usuarios/usuarios.module';
import { ReportesModule } from './reportes/reportes.module';
import { EmpresasModule } from './empresas/empresas.module';
import { FoliosModule } from './folios/folios.module';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtCustomModule } from './jwt/jwt.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { ReportesAvanzadosModule } from './reportes-avanzados/reportes-avanzados.module';
import { TextoProcessorModule } from './texto-processor/texto-processor.module';
import { CadenaTexto } from './cadenas-texto/cadena-texto.entity';

@Module({
  imports: [
    AuthModule,
    UsuariosModule,
    FoliosModule,
    EmpresasModule,
    ReportesModule,
    JwtCustomModule,
    CadenaTexto,
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRoot({
      type: 'mysql',
      host: process.env.DB_HOST,
      port: parseInt(process.env.DB_PORT ?? '3306'),
      username: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      entities: [__dirname + '/**/*.entity{.ts,.js}'],
      synchronize: false, // Set to false in production
    }),
    DashboardModule,
    ReportesAvanzadosModule,
    TextoProcessorModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
