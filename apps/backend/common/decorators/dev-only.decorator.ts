import { applyDecorators, SetMetadata, UseGuards } from "@nestjs/common";
import { InternalAccessGuard } from "../guards/only-dev.guard";

export const DEV_ONLY_KEY = 'dev-only';
export function InternalDevRoute() {
  return applyDecorators(
    SetMetadata(DEV_ONLY_KEY, true),
    UseGuards(InternalAccessGuard),
  );
}
