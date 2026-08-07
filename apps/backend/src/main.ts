import { NestFactory } from '@nestjs/core';
import { backendEnv } from '@repo/env/server';
import { AppModule } from './app.module';
import { Logger } from '@nestjs/common';
import { ObfuscatedLogger } from '../common/loggers/obfuscated-logger.service';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { apiReference } from '@scalar/nestjs-api-reference';
import { cleanupOpenApiDoc, ZodValidationPipe } from 'nestjs-zod';
import cookieParser from 'cookie-parser';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: new ObfuscatedLogger(),
  });

  app.use(cookieParser());
  app.useGlobalPipes(new ZodValidationPipe());
  app.setGlobalPrefix('api');

  const config = new DocumentBuilder()
    .setTitle('Harbor API')
    .setDescription('The Harbor API description')
    .setVersion('0.1')
    .addBearerAuth({
      type: 'http',
    })
    .build();

  const document = SwaggerModule.createDocument(app, config);
  const cleanedDocument = cleanupOpenApiDoc(document);

  app.use(
    '/docs',
    apiReference({
      content: cleanedDocument,
      authentication: {
        createAnySecurityScheme: true,
      },
    }),
  );

  await app.listen(backendEnv.PORT);
  Logger.log(`Backend is running on port ${backendEnv.PORT}`);
}
bootstrap();
