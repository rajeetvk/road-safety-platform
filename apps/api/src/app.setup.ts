import { type INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { type MicroserviceOptions, Transport } from '@nestjs/microservices';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import type { Env } from './config/env.js';
import { RealtimeAdapter } from './modules/realtime/realtime.adapter.js';

/** Settings shared by the real server (main.ts) and the end-to-end tests. */
export function configureApp(app: INestApplication): ConfigService<Env, true> {
  const config = app.get<ConfigService<Env, true>>(ConfigService);
  const isProduction = config.get('NODE_ENV', { infer: true }) === 'production';
  const origins = config.get('CORS_ORIGINS', { infer: true });

  // The GraphQL explorer loads scripts from a CDN, so CSP is production only.
  app.use(helmet(isProduction ? {} : { contentSecurityPolicy: false }));
  app.enableCors({ origin: origins });
  app.useWebSocketAdapter(new RealtimeAdapter(app, origins));
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  app.enableShutdownHooks();

  const broker: { url: string; username: string; password: string } = {
    url: config.get('MQTT_URL', { infer: true }),
    username: config.get('MQTT_USERNAME', { infer: true }),
    password: config.get('MQTT_PASSWORD', { infer: true }),
  };
  app.connectMicroservice<MicroserviceOptions>(
    { transport: Transport.MQTT, options: broker },
    { inheritAppConfig: true },
  );

  if (!isProduction) {
    const document = new DocumentBuilder()
      .setTitle('Road Safety Platform API')
      .setVersion('0.1.0')
      .addBearerAuth()
      .build();
    SwaggerModule.setup('docs', app, () => SwaggerModule.createDocument(app, document));
  }
  return config;
}
