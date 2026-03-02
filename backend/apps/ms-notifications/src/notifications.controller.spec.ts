import { Test, TestingModule } from '@nestjs/testing';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
import { SendEmailDto } from './dto/send-email.dto';

describe('NotificationsController', () => {
  let notificationsController: NotificationsController;
  let notificationsService: NotificationsService;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [NotificationsController],
      providers: [NotificationsService],
    }).compile();

    notificationsController = app.get<NotificationsController>(
      NotificationsController,
    );
    notificationsService = app.get<NotificationsService>(NotificationsService);
  });

  describe('sendEmail', () => {
    it('should delegate to service', async () => {
      const payload: SendEmailDto = {
        to: 'test@example.com',
        subject: 'Asunto de prueba',
        text: 'Texto de prueba',
        html: '<p>Texto de prueba</p>',
      };

      const sendEmailSpy = jest
        .spyOn(notificationsService, 'sendEmail')
        .mockResolvedValue({
          statusCode: 200,
        });

      const result = await notificationsController.sendEmail(payload);

      expect(sendEmailSpy).toHaveBeenCalledWith(payload);
      expect(result).toEqual({ statusCode: 200 });
    });
  });
});
