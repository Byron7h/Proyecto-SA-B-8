import { Injectable } from '@nestjs/common';
import nodemailer, { Transporter } from 'nodemailer';
import { SendEmailDto } from './dto/send-email.dto';

@Injectable()
export class NotificationsService {
  private readonly transporter: Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST ?? 'smtp.gmail.com',
      port: Number(process.env.SMTP_PORT ?? 465),
      secure: (process.env.SMTP_SECURE ?? 'true') === 'true',
      auth: {
        user: process.env.EMAIL,
        pass: process.env.PASS_APP,
      },
    });
  }

  async sendEmail(payload: SendEmailDto): Promise<Record<string, unknown>> {
    await this.transporter.sendMail({
      from: payload.from ?? process.env.EMAIL,
      to: payload.to,
      subject: payload.subject,
      text: payload.text,
      html: payload.html,
    });

    return {
      statusCode: 200,
      message: 'Correo enviado exitosamente',
    };
  }
}
