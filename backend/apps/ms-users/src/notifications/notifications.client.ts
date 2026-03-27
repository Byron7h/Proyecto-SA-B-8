import { Inject, Injectable } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';

type MailPayload = {
  to: string;
  templateKey: string;
  variables: Record<string, string>;
};

type TicketAssignedMail = {
  to: string;
  username: string;
  ticketNumber: string;
  status: string;
  title: string;
};

type TicketStatusChangedMail = {
  to: string;
  username: string;
  ticketNumber: string;
  oldStatus: string;
  newStatus: string;
  title: string;
};

type TicketClosedMail = {
  to: string;
  username: string;
  ticketNumber: string;
  title: string;
};

type TicketCreatedAdminMail = {
  to: string;
  username: string;
  ticketNumber: string;
  title: string;
  creatorName: string;
  priority: string;
};

type TicketCreatedRequesterMail = {
  to: string;
  username: string;
  ticketNumber: string;
  title: string;
  priority: string;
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

  async sendTicketAssignedEmail(payload: TicketAssignedMail): Promise<void> {
    await this.sendMail({
      to: payload.to,
      templateKey: 'tickets.assigned',
      variables: {
        username: payload.username,
        ticketNumber: payload.ticketNumber,
        status: payload.status,
        title: payload.title,
      },
    });
  }

  async sendTicketStatusChangedEmail(
    payload: TicketStatusChangedMail,
  ): Promise<void> {
    await this.sendMail({
      to: payload.to,
      templateKey: 'tickets.status-changed',
      variables: {
        username: payload.username,
        ticketNumber: payload.ticketNumber,
        oldStatus: payload.oldStatus,
        newStatus: payload.newStatus,
        title: payload.title,
      },
    });
  }

  async sendTicketClosedEmail(payload: TicketClosedMail): Promise<void> {
    await this.sendMail({
      to: payload.to,
      templateKey: 'tickets.closed',
      variables: {
        username: payload.username,
        ticketNumber: payload.ticketNumber,
        title: payload.title,
      },
    });
  }

  async sendTicketCreatedAdminEmail(
    payload: TicketCreatedAdminMail,
  ): Promise<void> {
    await this.sendMail({
      to: payload.to,
      templateKey: 'tickets.created-admin',
      variables: {
        username: payload.username,
        ticketNumber: payload.ticketNumber,
        title: payload.title,
        creatorName: payload.creatorName,
        priority: payload.priority,
      },
    });
  }

  async sendTicketCreatedRequesterEmail(
    payload: TicketCreatedRequesterMail,
  ): Promise<void> {
    await this.sendMail({
      to: payload.to,
      templateKey: 'tickets.created-requester',
      variables: {
        username: payload.username,
        ticketNumber: payload.ticketNumber,
        title: payload.title,
        priority: payload.priority,
      },
    });
  }

  private async sendMail(payload: MailPayload): Promise<void> {
    await firstValueFrom(
      this.mailClient.emit('notifications.email.send', payload),
    );
  }
}
