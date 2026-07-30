import { meResponseSchema, signInEmailResponseSchema, signInEmailSchema } from "@repo/contracts";
import { createZodDto } from "nestjs-zod";

export class SignInEmailDto extends createZodDto(signInEmailSchema) {}
export class SignInEmailResponseDto extends createZodDto(signInEmailResponseSchema) {}
export class MeResponseDto extends createZodDto(meResponseSchema) {}