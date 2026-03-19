import { Inject, Injectable } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';

type MailPayload = {
  to: string;
  templateKey: string;
  variables: Record<string, string>;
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
    const frontendBaseUrl = process.env.FRONTEND_URL ?? 'http://localhost:5173';
    const confirmationUrl = `${frontendBaseUrl}/auth/verify-email?token=${encodeURIComponent(token)}`;

    await this.sendMail({
      to,
      templateKey: 'auth.confirm-email',
      variables: {
        username,
        actionUrl: confirmationUrl,
      },
    });
  }

  async sendPasswordSetupEmail(
    to: string,
    username: string,
    token: string,
  ): Promise<void> {
    const frontendBaseUrl = process.env.FRONTEND_URL ?? 'http://localhost:5173';
    const setupUrl = `${frontendBaseUrl}/auth/set-initial-password?token=${encodeURIComponent(token)}`;

    await this.sendMail({
      to,
      templateKey: 'auth.password-setup',
      variables: {
        username,
        actionUrl: setupUrl,
      },
    });
  }

  async sendPasswordRecoveryEmail(
    to: string,
    username: string,
    token: string,
  ): Promise<void> {
    const frontendBaseUrl = process.env.FRONTEND_URL ?? 'http://localhost:5173';
    const recoveryUrl = `${frontendBaseUrl}/auth/reset-password?token=${encodeURIComponent(token)}`;

    await this.sendMail({
      to,
      templateKey: 'auth.password-recovery',
      variables: {
        username,
        actionUrl: recoveryUrl,
      },
    });
  }

  async sendPasswordChangedConfirmationEmail(
    to: string,
    username: string,
  ): Promise<void> {
    await this.sendMail({
      to,
      templateKey: 'auth.password-changed',
      variables: {
        username,
      },
    });
  }

  private async sendMail(payload: MailPayload): Promise<void> {
    await firstValueFrom(
      this.mailClient.emit('notifications.email.send', payload),
    );
  }
}
