const sendMailMock = jest.fn();

jest.mock('nodemailer', () => ({
  __esModule: true,
  default: {
    createTransport: jest.fn(() => ({
      sendMail: sendMailMock,
    })),
  },
  createTransport: jest.fn(() => ({
    sendMail: sendMailMock,
  })),
}));

import { Test, TestingModule } from '@nestjs/testing';
import { NotificationsController } from '../src/notifications.controller';
import { NotificationsService } from '../src/notifications.service';

/**
 * MS Notifications - Integración Controlador + Servicio (mock de SMTP)
 * Evalúa: envío de correo sin conectarse a SMTP real
 */
describe('NotificationsController integration', () => {
  let controller: NotificationsController;

  beforeEach(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      controllers: [NotificationsController],
      providers: [NotificationsService],
    }).compile();

    controller = moduleRef.get<NotificationsController>(NotificationsController);
    sendMailMock.mockReset();
    sendMailMock.mockResolvedValue({ messageId: 'abc-123' });
  });

  // Valida flujo controlador→servicio de envío de correo
  it('sendEmail sends mail through transporter and returns success payload', async () => {
    const result = await controller.sendEmail({
      to: 'qa@example.com',
      subject: 'Prueba integracion',
      text: 'Mensaje de prueba',
      html: '<p>Mensaje de prueba</p>',
    } as any);

    expect(sendMailMock).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'qa@example.com',
        subject: 'Prueba integracion',
      }),
    );
    expect(result).toEqual({
      statusCode: 200,
      message: 'Correo enviado exitosamente',
    });
  });
});
