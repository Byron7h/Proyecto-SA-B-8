import { Test, TestingModule } from '@nestjs/testing';
import { MsPlanningController } from './ms-planning.controller';
import { MsPlanningService } from './ms-planning.service';

describe('MsPlanningController', () => {
  let msPlanningController: MsPlanningController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [MsPlanningController],
      providers: [MsPlanningService],
    }).compile();

    msPlanningController = app.get<MsPlanningController>(MsPlanningController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(msPlanningController.getHello()).toBe('Hello World!');
    });
  });
});
