import { Test, TestingModule } from '@nestjs/testing';
import { NotificationsController } from './../src/notifications.controller';
import { NotificationsModule } from './../src/notifications.module';

describe('NotificationsController (e2e)', () => {
  let moduleFixture: TestingModule;

  beforeEach(async () => {
    moduleFixture = await Test.createTestingModule({
      imports: [NotificationsModule],
    }).compile();
  });

  it('should compile module and expose controller', () => {
    const controller = moduleFixture.get<NotificationsController>(
      NotificationsController,
    );
    expect(controller).toBeDefined();
  });
});
