import { Injectable } from '@nestjs/common';
import nodemailer, { Transporter } from 'nodemailer';

@Injectable()
export class MailService {
  private readonly transporter: Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: {
        user: process.env.EMAIL,
        pass: process.env.PASS_APP,
      },
    });
  }

  async sendConfirmationEmail(to: string, username: string, token: string) {
    const domain = process.env.DOMAIN ?? 'localhost:30080';
    const confirmationUrl = `http://${domain}/api/auth/verify.email?token=${token}`;

    await this.transporter.sendMail({
      from: process.env.EMAIL,
      to,
      subject: 'Confirma tu cuenta',
      text: `Hola ${username}, confirma tu cuenta: ${confirmationUrl}`,
      html: `<p>Hola ${username},</p><p>Confirma tu cuenta:</p><a href="${confirmationUrl}">Confirmar cuenta</a>`,
    });
  }

  async sendPasswordSetupEmail(to: string, username: string, token: string) {
    const domain = process.env.DOMAIN ?? 'localhost:30080';
    const setupUrl = `http://${domain}/api/auth/set.initial.password?token=${token}`;

    await this.transporter.sendMail({
      from: process.env.EMAIL,
      to,
      subject: 'Define tu contraseña inicial',
      text: `Hola ${username}, define tu contraseña inicial: ${setupUrl}`,
      html: `<p>Hola ${username},</p><p>Define tu contraseña inicial:</p><a href="${setupUrl}">Definir contraseña</a>`,
    });
  }
}
