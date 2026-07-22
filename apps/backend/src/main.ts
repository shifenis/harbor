import { NestFactory } from '@nestjs/core';
import { backendEnv } from '@repo/env';
import { AppModule } from './app.module';
import { Logger } from '@nestjs/common';
import { ObfuscatedLogger } from "../common/loggers/obfuscated-logger.service";

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: new ObfuscatedLogger(),
  });
  await app.listen(backendEnv.PORT);
}
console.log(backendEnv.PORT);
Logger.log(`Backend is running on port ${backendEnv.PORT}`);
bootstrap();
