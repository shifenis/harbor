import { Module } from "@nestjs/common";
import { InternalController } from "./internal.controller";
import { InternalAccessGuard } from "../common/guards/only-dev.guard";
import { AuthModule } from "../src/auth/auth.module";
import { InternalService } from "./internal.service";

@Module({
  imports: [AuthModule],
  controllers: [InternalController],
  providers: [InternalAccessGuard, InternalService],
})
export class InternalModule {}