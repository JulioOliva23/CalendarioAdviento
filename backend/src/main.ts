import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { formatMb, jsonBodyLimit, maxAudioSizeMb } from './common/evidence-limits';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

/**
 * Convierte FRONTEND_URL (lista separada por comas) en orígenes válidos.
 * Acepta valores sin esquema (p. ej. el `host` que inyecta Render) y quita la barra final.
 */
export function parseOrigins(raw: string): string[] {
  return raw
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean)
    .map((o) => (/^https?:\/\//.test(o) ? o : `https://${o}`));
}

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);

  // Las evidencias (foto/audio) viajan como data URL en JSON y se guardan en PostgreSQL.
  // El límite se calcula con MAX_AUDIO_SIZE_MB + margen por Base64.
  const bodyLimit = jsonBodyLimit();
  app.useBodyParser('json', { limit: bodyLimit });
  // Render termina TLS en su proxy.
  app.set('trust proxy', 1);

  const origins = parseOrigins(
    config.get<string>('FRONTEND_URL') ?? config.get<string>('CORS_ORIGIN') ?? 'http://localhost:5173',
  );

  app.setGlobalPrefix('api');
  app.enableCors({
    origin: origins,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'X-Simulated-Now', 'X-Admin-Key'],
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());
  app.enableShutdownHooks();

  const port = Number(process.env.PORT) || 3000;
  await app.listen(port, '0.0.0.0');
  Logger.log(`API escuchando en el puerto ${port} (/api)`, 'Bootstrap');
  Logger.log(`CORS permitido para: ${origins.join(', ')}`, 'Bootstrap');
  Logger.log(`Audio máx.: ${formatMb(maxAudioSizeMb())} · body JSON máx.: ${bodyLimit}`, 'Bootstrap');
  const adminKey = config.get<string>('ADMIN_KEY')?.trim() ?? '';
  if (adminKey.length < 8) {
    Logger.warn(
      'ADMIN_KEY no está configurada (o tiene menos de 8 caracteres): /api/admin desactivado',
      'Bootstrap',
    );
  }
}

void bootstrap();
