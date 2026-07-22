import {
  ArgumentMetadata,
  BadRequestException,
  Injectable,
  PipeTransform,
} from '@nestjs/common';
import { z } from 'zod';

@Injectable()
export class ZodValidationPipe implements PipeTransform {
  constructor(private readonly schema: z.ZodType) {}

  transform(value: unknown, metadata: ArgumentMetadata) {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      const issues = result.error.issues.map((issue) => ({
        field: issue.path.length > 0 ? issue.path.join('.') : 'body',
        message: this.toHumanMessage(issue, metadata),
      }));

      throw new BadRequestException({
        message: 'Not valid request data',
        errors: issues,
      });
    }
    return result.data;
  }

  private toHumanMessage(
    issue: z.core.$ZodIssue,
    metadata: ArgumentMetadata,
  ): string {
    if (
      issue.code === 'invalid_type' &&
      issue.path.length === 0 &&
      metadata.type === 'body'
    ) {
      return 'Body mancante o non valido: invia un JSON valido nel corpo della richiesta.';
    }

    return issue.message;
  }
}
