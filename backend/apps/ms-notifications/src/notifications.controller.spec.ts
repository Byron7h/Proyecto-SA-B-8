/**
 * Pruebas unitarias de NotificationsService (ms-notifications)
 *
 * 1. sendEmail — retorna { statusCode: 200 } cuando el transporter envía el correo.
 *    Escenario: envío estándar con asunto y cuerpo en texto plano + HTML.
 *
 * 2. sendEmail — propaga el error cuando el transporter SMTP falla.
 *    Escenario: servidor de correo caído o credenciales incorrectas.
 *
 * 3. sendEmail — el objeto que llega al transporter usa exactamente los campos del payload.
 *    Escenario: verificar que to y subject no son alterados cuando no se usa templateKey.
 */
import { Test, TestingModule } from '@nestjs/testing';
import { NotificationsService } from './notifications.service';
import { SendEmailDto } from './dto/send-email.dto';

// jest.mock es elevado (hoisted) al inicio del archivo por Jest.
// Las variables con prefijo 'mock' también son elevadas para estar disponibles dentro.
const mockSendMail = jest.fn();
jest.mock('nodemailer', () => ({
  createTransport: jest.fn(() => ({ sendMail: mockSendMail })),
}));

describe('NotificationsService', () => {
  let service: NotificationsService;

  beforeEach(async () => {
    mockSendMail.mockReset();

    const module: TestingModule = await Test.createTestingModule({
      providers: [NotificationsService],
    }).compile();

    service = module.get<NotificationsService>(NotificationsService);
  });

  it('sendEmail: retorna statusCode 200 cuando el transporter envía el correo exitosamente', async () => {
    mockSendMail.mockResolvedValue({ messageId: 'mock-id-123' });

    const payload: SendEmailDto = {
      to: 'usuario@empresa.com',
      subject: 'Bienvenido al sistema',
      text: 'Su cuenta ha sido creada correctamente.',
      html: '<p>Su cuenta ha sido creada correctamente.</p>',
    };

    const resultado = await service.sendEmail(payload);

    expect(mockSendMail).toHaveBeenCalledTimes(1);
    expect(resultado).toMatchObject({ statusCode: 200 });
  });

  it('sendEmail: propaga el error cuando el transporter SMTP rechaza la conexión', async () => {
    mockSendMail.mockRejectedValue(new Error('SMTP connection refused'));

    const payload: SendEmailDto = {
      to: 'usuario@empresa.com',
      subject: 'Asunto',
      text: 'Texto',
      html: '<p>Texto</p>',
    };

    await expect(service.sendEmail(payload)).rejects.toThrow(
      'SMTP connection refused',
    );
  });

  it('sendEmail: el objeto enviado al transporter refleja exactamente los campos del payload', async () => {
    mockSendMail.mockResolvedValue({ messageId: 'x' });

    const payload: SendEmailDto = {
      to: 'destino@empresa.com',
      subject: 'Alerta de stock bajo',
      text: 'El producto X bajó del umbral mínimo.',
      html: '<p>El producto X bajó del umbral mínimo.</p>',
    };

    await service.sendEmail(payload);

    const argEnviado = mockSendMail.mock.calls[0][0] as Record<string, unknown>;
    expect(argEnviado.to).toBe('destino@empresa.com');
    expect(argEnviado.subject).toBe('Alerta de stock bajo');
  });
});
