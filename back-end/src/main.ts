import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import * as helmet from 'helmet';
import rateLimit from 'express-rate-limit';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // Si hay un proxy/Nginx delante, indica cuántos; así el rate limit usa la IP real del cliente
  app.set('trust proxy', Number(process.env.TRUST_PROXY ?? 0));
  app.enableCors({
    origin: process.env.CORS_ORIGIN?.split(',') ?? ['http://localhost:5173'],
    credentials: true,
  });
  app.use(helmet.default());
  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: Number(process.env.RATE_LIMIT_MAX ?? 100),
    }),
  );
  // Límite mucho más estricto en los login para frenar la fuerza bruta
  app.use(
    [
      '/login-admin',
      '/login-supervisor',
      '/login-tecnico',
      '/login-demo',
      '/acceso-ip/registrar',
    ],
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 10,
      // Solo cuentan los intentos fallidos
      skipSuccessfulRequests: true,
      message: {
        statusCode: 429,
        message: 'Demasiados intentos, espera 15 minutos',
      },
    }),
  );

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const puerto = process.env.PORT ?? 3000;
  // Con HOST=127.0.0.1 solo se llega a la API a través del proxy
  if (process.env.HOST) await app.listen(puerto, process.env.HOST);
  else await app.listen(puerto);
}
void bootstrap();
