import { Module } from '@nestjs/common';
import { MsProductionController } from './ms-production.controller';
import { MsProductionService } from './ms-production.service';

@Module({
  imports: [],
  controllers: [MsProductionController],
  providers: [MsProductionService],
})
export class MsProductionModule {}
