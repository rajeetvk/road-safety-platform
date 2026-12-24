import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configureApp } from './app.setup.js';

const app = await NestFactory.create(AppModule);
const config = configureApp(app);
const port = config.get('API_PORT', { infer: true });

await app.startAllMicroservices();
await app.listen(port);
new Logger('Bootstrap').log(
  `API ready on http://localhost:${port} (docs at /docs, GraphQL at /graphql)`,
);
