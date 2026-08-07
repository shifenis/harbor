import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DatabaseModule } from "./database/database.module";
import { OrganizationsModule } from "./organizations/organizations.module";
import { AuthModule } from "./auth/auth.module";
import { InternalModule } from "../internal/internal.module";
import { InvitesModule } from "./invites/invites.module";

@Module({
  imports: [
    AuthModule,
    InvitesModule,
    InternalModule,
    DatabaseModule,
    OrganizationsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
