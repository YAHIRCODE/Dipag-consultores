import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { UsuariosModule } from './usuarios/usuarios.module';
import { ReportesModule } from './reportes/reportes.module';
import { EmpresasModule } from './empresas/empresas.module';
import { FoliosModule } from './folios/folios.module';
import { ConfigModule, ConfigService } from '@nestjs/config';
import * as Joi from 'joi';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtCustomModule } from './jwt/jwt.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { ReportesAvanzadosModule } from './reportes-avanzados/reportes-avanzados.module';
import { TextoProcessorModule } from './texto-processor/texto-processor.module';
import { ConfiguracionModule } from './configuracion/configuracion.module';
import { DemoModule } from './demo/demo.module';

@Module({
  imports: [
    AuthModule,
    UsuariosModule,
    FoliosModule,
    EmpresasModule,
    ReportesModule,
    JwtCustomModule,
    // Si falta una variable obligatoria la app no arranca (en vez de usar valores por defecto inseguros)
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: Joi.object({
        PORT: Joi.number().default(3000),
        DB_HOST: Joi.string().required(),
        DB_PORT: Joi.number().default(3306),
        DB_USERNAME: Joi.string().required(),
        DB_PASSWORD: Joi.string().allow('').required(),
        DB_NAME: Joi.string().required(),
        JWT_SECRET: Joi.string().min(32).required(),
        JWT_EXPIRES_IN: Joi.string().default('1d'),
        CORS_ORIGIN: Joi.string().default('http://localhost:5173'),
        TRUST_PROXY: Joi.number().default(0),
        RATE_LIMIT_MAX: Joi.number().default(100),
        // 'Z' si el servidor MySQL guarda en UTC; 'local' si usa la hora del equipo
        // '1' activa el acceso por IP para técnico y supervisor
        ACCESO_POR_IP: Joi.string().valid('0', '1').default('0'),
        DB_TIMEZONE: Joi.string().default('local'),
        // '1' activa la demo pública: botones por rol sin contraseña y datos que se restauran
        DEMO_PUBLICO: Joi.string().valid('0', '1').default('0'),
        DEMO_RESTAURAR_MIN: Joi.number().integer().min(5).default(60),
      }),
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mysql',
        host: config.get<string>('DB_HOST'),
        port: config.get<number>('DB_PORT'),
        username: config.get<string>('DB_USERNAME'),
        password: config.get<string>('DB_PASSWORD'),
        database: config.get<string>('DB_NAME'),
        entities: [__dirname + '/**/*.entity{.ts,.js}'],
        timezone: config.get<string>('DB_TIMEZONE'),
        synchronize: false,
      }),
    }),
    DashboardModule,
    ReportesAvanzadosModule,
    TextoProcessorModule,
    ConfiguracionModule,
    DemoModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
