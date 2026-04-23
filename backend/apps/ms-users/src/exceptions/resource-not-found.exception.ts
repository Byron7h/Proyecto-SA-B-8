import { NotFoundException } from '@nestjs/common';

export class ResourceNotFoundException extends NotFoundException {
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
