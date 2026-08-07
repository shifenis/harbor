import {
  createInviteSchema,
  registerInviteSchema,
  signInEmailResponseSchema,
  validateInviteSchema,
} from "@repo/contracts";
import { createZodDto } from "nestjs-zod";

export class InviteDto extends createZodDto(createInviteSchema) {}
export class ValidateInviteDto extends createZodDto(validateInviteSchema) {}
export class RegisterInviteDto extends createZodDto(registerInviteSchema) {}
export class RegisterInviteResponseDto extends createZodDto(
  signInEmailResponseSchema,
) {}