import { Controller, Get } from '@nestjs/common';
import { MsQualityService } from './ms-quality.service';

@Controller()
export class MsQualityController {
  constructor(private readonly msQualityService: MsQualityService) {}

  @Get()
  getHello(): string {
    return this.msQualityService.getHello();
  }
}
