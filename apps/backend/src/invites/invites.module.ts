import { Module } from '@nestjs/common';
import { InvitesController } from './invites.controller';
import { AuthModule } from '../auth/auth.module';
import { ConsuleeOnlyGuard } from '../../common/guards/consulee-only.guard';
import { InvitesService } from './invites.service';
import { OrganizationsModule } from '../organizations/organizations.module';

@Module({
  imports: [AuthModule, OrganizationsModule],
  controllers: [InvitesController],
  providers: [ConsuleeOnlyGuard, InvitesService],
})
export class InvitesModule {}
