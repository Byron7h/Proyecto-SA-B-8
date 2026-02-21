import { Injectable } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private readonly transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL,
      pass: process.env.PASS_APP,
    },
  });

  async sendConfirmationEmail(
    to: string,
    username: string,
    token: string,
  ): Promise<void> {
    const domain = process.env.DOMAIN ?? 'localhost:30080';
    const confirmationUrl = `http://${domain}/api/auth/confirm?token=${token}`;

    await this.transporter.sendMail({
      from: process.env.EMAIL,
      to,
      subject: 'Confirma tu cuenta',
      text: `Hola ${username}, por favor confirma tu cuenta haciendo clic en el siguiente enlace: ${confirmationUrl}`,
      html: `<p>Hola ${username},</p><p>Por favor confirma tu cuenta haciendo clic en el siguiente enlace:</p><a href="${confirmationUrl}">Confirmar cuenta</a>`,
    });
  }
}
