import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import { esVerdadero, origenesCors } from './config/entorno.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);
  const log = new Logger('Arranque');
  const produccion = config.get<string>('NODE_ENV') === 'production';

  // Detrás de nginx, Render, Railway, etc. la IP real del visitante viene en una
  // cabecera; sin esto el log de acceso guardaría la IP del proxy.
  if (esVerdadero(config.get<string>('TRUST_PROXY'), produccion)) {
    app.set('trust proxy', 1);
  }

  app.useBodyParser('json', { limit: '5mb' }); // las imágenes de materiales viajan en base64
  app.enableShutdownHooks(); // cierre ordenado cuando Docker o Kubernetes detienen el contenedor

  const origenes = origenesCors(config.get<string>('CORS_ORIGIN'));
  app.enableCors({ origin: origenes });
  if (produccion && origenes === true) {
    log.warn('CORS_ORIGIN no está definido: se aceptan peticiones desde cualquier origen.');
  }

  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  if (esVerdadero(config.get<string>('SWAGGER_ACTIVO'), true)) {
    const documento = new DocumentBuilder()
      .setTitle('EcoGest API')
      .setDescription(
        'API del sistema de gestión y valoración de una tienda de reciclaje. ' +
          'Para probar las rutas protegidas: inicia sesión en POST /auth/login, ' +
          'copia el access_token y pulsa "Authorize".',
      )
      .setVersion('1.0')
      .addBearerAuth()
      .build();
    SwaggerModule.setup('api', app, SwaggerModule.createDocument(app, documento));
  }

  const puerto = Number(config.get<string>('PORT') ?? 3000);
  await app.listen(puerto, '0.0.0.0');
  log.log(`EcoGest API lista en el puerto ${puerto} (documentación en /api)`);
}
bootstrap();
