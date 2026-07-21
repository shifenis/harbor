import { Module } from "@nestjs/common";
import { InternalController } from "./internal.controller";
import { InternalAccessGuard } from "../common/guards/only-dev.guard";
import { AuthModule } from "../src/auth/auth.module";

@Module({
  imports: [AuthModule],
  controllers: [InternalController],
  providers: [InternalAccessGuard],
})
export class InternalModule {}