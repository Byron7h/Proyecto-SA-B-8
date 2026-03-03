import { Injectable } from '@nestjs/common';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import nodemailer, { Transporter } from 'nodemailer';
import { SendEmailDto } from './dto/send-email.dto';

type RenderedTemplate = {
  subject: string;
  text: string;
  html: string;
};

@Injectable()
export class NotificationsService {
  private readonly transporter: Transporter;
  private readonly templatesDir = this.resolveExistingPath([
    join(__dirname, 'templates'),
    join(__dirname, 'src', 'templates'),
    join(process.cwd(), 'apps', 'ms-notifications', 'src', 'templates'),
  ]);
  private readonly logoPath = this.resolveExistingPath([
    join(__dirname, 'assets', 'images', 'logo.svg'),
    join(__dirname, 'src', 'assets', 'images', 'logo.svg'),
    join(
      process.cwd(),
      'apps',
      'ms-notifications',
      'src',
      'assets',
      'images',
      'logo.svg',
    ),
  ]);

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
    const rendered = payload.templateKey
      ? this.renderTemplate(payload.templateKey, payload.variables ?? {})
      : {
          subject: payload.subject,
          text: payload.text,
          html: payload.html,
        };

    await this.transporter.sendMail({
      from: payload.from ?? process.env.EMAIL,
      to: payload.to,
      subject: rendered.subject,
      text: rendered.text,
      html: rendered.html,
      attachments: this.getLogoAttachment(),
    });

    return {
      statusCode: 200,
      message: 'Correo enviado exitosamente',
    };
  }

  private renderTemplate(
    templateKey: string,
    variables: Record<string, string>,
  ): RenderedTemplate {
    const templateMap: Record<
      string,
      { file: string; subject: string; text: string; title: string }
    > = {
      'auth.confirm-email': {
        file: 'auth/confirm-email.html',
        title: 'Confirma tu cuenta',
        subject: 'Confirma tu cuenta',
        text: `Hola ${variables.username ?? ''},\n\nGracias por registrarte en ${process.env.COMPANY_NAME ?? 'Pharm USAC'}.\n\nConfirma tu cuenta aquí:\n${variables.actionUrl ?? ''}\n\nSi no solicitaste esta acción, ignora este mensaje.`,
      },
      'auth.password-setup': {
        file: 'auth/password-setup.html',
        title: 'Define tu contraseña inicial',
        subject: 'Define tu contraseña inicial',
        text: `Hola ${variables.username ?? ''},\n\nTu cuenta ya fue verificada.\nDefine tu contraseña inicial aquí:\n${variables.actionUrl ?? ''}\n\nEste enlace expira en pocos minutos por seguridad.`,
      },
      'auth.password-recovery': {
        file: 'auth/password-recovery.html',
        title: 'Recuperación de contraseña',
        subject: 'Recuperación de contraseña',
        text: `Hola ${variables.username ?? ''},\n\nRecibimos una solicitud para restablecer tu contraseña.\nContinúa aquí:\n${variables.actionUrl ?? ''}\n\nSi no hiciste esta solicitud, ignora este correo.`,
      },
      'auth.password-changed': {
        file: 'auth/password-changed.html',
        title: 'Contraseña modificada',
        subject: 'Contraseña modificada',
        text: `Hola ${variables.username ?? ''},\n\nTu contraseña fue modificada exitosamente.\nSi no reconoces este cambio, comunícate con soporte de inmediato.`,
      },
    };

    const template = templateMap[templateKey];
    if (!template) {
      throw new Error(`Template no soportada: ${templateKey}`);
    }

    const baseLayout = this.readTemplateFile('layouts/base.html');
    const content = this.replaceTokens(
      this.readTemplateFile(template.file),
      variables,
    );

    const html = this.replaceTokens(baseLayout, {
      ...variables,
      title: template.title,
      content,
      companyName: process.env.COMPANY_NAME ?? 'Pharm USAC',
    });

    return {
      subject: template.subject,
      text: template.text,
      html,
    };
  }

  private replaceTokens(
    source: string,
    variables: Record<string, string>,
  ): string {
    return source.replace(/{{\s*([a-zA-Z0-9_]+)\s*}}/g, (_, token: string) => {
      return variables[token] ?? '';
    });
  }

  private readTemplateFile(relativePath: string): string {
    const fullPath = join(this.templatesDir, relativePath);
    return readFileSync(fullPath, 'utf-8');
  }

  private resolveExistingPath(paths: string[]): string {
    for (const path of paths) {
      if (existsSync(path)) {
        return path;
      }
    }

    return paths[0];
  }

  private getLogoAttachment(): Array<{
    filename: string;
    path: string;
    cid: string;
  }> {
    if (!existsSync(this.logoPath)) {
      return [];
    }

    return [
      {
        filename: 'logo.svg',
        path: this.logoPath,
        cid: 'company-logo',
      },
    ];
  }
}
