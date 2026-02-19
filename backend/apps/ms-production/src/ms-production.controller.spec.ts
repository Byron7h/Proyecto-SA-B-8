import { Test, TestingModule } from '@nestjs/testing';
import { MsProductionController } from './ms-production.controller';
import { MsProductionService } from './ms-production.service';

describe('MsProductionController', () => {
  let msProductionController: MsProductionController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [MsProductionController],
      providers: [MsProductionService],
    }).compile();

    msProductionController = app.get<MsProductionController>(MsProductionController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(msProductionController.getHello()).toBe('Hello World!');
    });
  });
});
