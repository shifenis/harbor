import { applyDecorators, SetMetadata, UseGuards } from "@nestjs/common";
import { JwtGuard } from "../guards/jwt.guard";

export const Authenticated = () => {
  return applyDecorators(
    UseGuards(JwtGuard),
    SetMetadata('authenticated', true),
  );
}