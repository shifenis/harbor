import { Body, Controller, Delete, Param, Put, Res } from '@nestjs/common';
import type { Response } from 'express';
import { z } from 'zod';
import { InternalDevRoute } from '../common/decorators/dev-only.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { signUpEmailSchema } from '../src/auth/auth.type';
import { InternalService } from './internal.service';

const createUserSchema = signUpEmailSchema.and(
  z.object({
    password: z
      .string()
      .min(8, 'La password deve essere di almeno 8 caratteri')
      .regex(/[A-Z]/, 'La password deve contenere almeno una lettera maiuscola')
      .regex(/[0-9]/, 'La password deve contenere almeno un numero')
      .regex(/[^A-Za-z0-9]/, 'La password deve contenere almeno un simbolo'),
  }),
);

const deleteUserSchema = z.object({
  userId: z.string().min(1),
});

type CreateUserRequest = z.infer<typeof createUserSchema>;
@InternalDevRoute()
@Controller('internal')
export class InternalController {
  constructor(private readonly internalService: InternalService) {}

  @Put('new-user')
  async newUser(
    @Body(new ZodValidationPipe(createUserSchema)) body: CreateUserRequest,
    @Res() res: Response,
  ) {
    const user = await this.internalService.createUser(body);
    return res.status(201).json(user);
  }

  @Delete('delete-user/:id')
  async deleteUser(
    @Res() res: Response,
    @Param('id') userId: string,
  ) {
    const user = await this.internalService.deleteUser(userId);
    return res.status(200).json({
      message: 'User deleted successfully',
      user,
    });
  }
}
