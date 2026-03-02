import { Inject, Injectable } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';

type MailPayload = {
  to: string;
  subject: string;
  text: string;
  html: string;
};

@Injectable()
export class NotificationsClient {
  constructor(
    @Inject('MS_NOTIFICATIONS_CLIENT') private readonly mailClient: ClientProxy,
  ) {}

  async sendConfirmationEmail(
    to: string,
    username: string,
    token: string,
  ): Promise<void> {
    const domain = process.env.DOMAIN ?? 'localhost:30080';
    const confirmationUrl = `http://${domain}/api/auth/verify.email?token=${token}`;

    await this.sendMail({
      to,
      subject: 'Confirma tu cuenta',
      text: `Hola ${username}, confirma tu cuenta: ${confirmationUrl}`,
      html: `<p>Hola ${username},</p><p>Confirma tu cuenta:</p><a href="${confirmationUrl}">Confirmar cuenta</a>`,
    });
  }

  async sendPasswordSetupEmail(
    to: string,
    username: string,
    token: string,
  ): Promise<void> {
    const domain = process.env.DOMAIN ?? 'localhost:30080';
    const setupUrl = `http://${domain}/api/auth/set.initial.password?token=${token}`;

    await this.sendMail({
      to,
      subject: 'Define tu contraseña inicial',
      text: `Hola ${username}, define tu contraseña inicial: ${setupUrl}`,
      html: `<p>Hola ${username},</p><p>Define tu contraseña inicial:</p><a href="${setupUrl}">Definir contraseña</a>`,
    });
  }

  async sendPasswordRecoveryEmail(
    to: string,
    username: string,
    token: string,
  ): Promise<void> {
    const domain = process.env.DOMAIN ?? 'localhost:30080';
    const recoveryUrl = `http://${domain}/api/auth/reset.password?token=${token}`;

    await this.sendMail({
      to,
      subject: 'Recuperación de contraseña',
      text: `Hola ${username}, restablece tu contraseña: ${recoveryUrl}`,
      html: `<p>Hola ${username},</p><p>Restablece tu contraseña:</p><a href="${recoveryUrl}">Restablecer contraseña</a>`,
    });
  }

  async sendPasswordChangedConfirmationEmail(
    to: string,
    username: string,
  ): Promise<void> {
    await this.sendMail({
      to,
      subject: 'Contraseña modificada',
      text: `Hola ${username}, tu contraseña ha sido modificada exitosamente.`,
      html: `<p>Hola ${username},</p><p>Tu contraseña ha sido modificada exitosamente.</p>`,
    });
  }

  private async sendMail(payload: MailPayload): Promise<void> {
    await firstValueFrom(
      this.mailClient.send('notifications.email.send', payload),
    );
  }
}
