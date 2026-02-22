import { Test, TestingModule } from '@nestjs/testing';
import { MsQualityController } from './ms-quality.controller';
import { MsQualityService } from './ms-quality.service';

describe('MsQualityController', () => {
  let msQualityController: MsQualityController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [MsQualityController],
      providers: [MsQualityService],
    }).compile();

    msQualityController = app.get<MsQualityController>(MsQualityController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(msQualityController.getHello()).toBe('Hello World!');
    });
  });
});
