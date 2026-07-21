import { Global, Module } from "@nestjs/common";
import { databaseProvider } from './provider';

@Global()
@Module({
  providers: [databaseProvider],
  exports: [databaseProvider],
})
export class DatabaseModule {}