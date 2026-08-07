import { applyDecorators, SetMetadata, UseGuards } from "@nestjs/common";
import { ConsuleeOnlyGuard } from "../guards/consulee-only.guard";
import { JwtGuard } from "../../src/auth/guards/jwt.guard";

export const ConsuleeOnly = () => {
  return applyDecorators(
    UseGuards(JwtGuard, ConsuleeOnlyGuard),
    SetMetadata('userType', 'consulee'),
  );
}