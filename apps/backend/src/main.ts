import { NestFactory } from '@nestjs/core';
import { backendEnv } from '@repo/env';
import { AppModule } from './app.module';
import { Logger } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  await app.listen(backendEnv.PORT);
}
console.log(backendEnv.PORT);
Logger.log(`Backend is running on port ${backendEnv.PORT}`);
bootstrap();
