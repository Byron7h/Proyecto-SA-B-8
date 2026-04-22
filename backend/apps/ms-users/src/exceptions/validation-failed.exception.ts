import { BadRequestException } from '@nestjs/common';

export class ValidationFailedException extends BadRequestException {
  constructor(
    message: string,
    public readonly details?: unknown,
  ) {
    super({
      message,
      details,
    });
  }
}
