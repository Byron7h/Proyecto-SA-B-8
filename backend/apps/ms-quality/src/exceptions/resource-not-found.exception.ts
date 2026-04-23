import { NotFoundException } from '@nestjs/common';

export class ResourceNotFoundException extends NotFoundException {
  constructor(
    public readonly resourceName: string,
    public readonly fieldName: string,
    public readonly fieldValue: string | number,
  ) {
    super(`${resourceName} no encontrado con ${fieldName}: ${fieldValue}`);
  }
}
