import { Controller, Get } from '@nestjs/common';
import { MsProductionService } from './ms-production.service';

@Controller()
export class MsProductionController {
  constructor(private readonly msProductionService: MsProductionService) {}

  @Get()
  getHello(): string {
    return this.msProductionService.getHello();
  }
}
