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
  private readonly templatesDir = join(__dirname, 'templates');
  private readonly logoPath = join(__dirname, 'assets', 'images', 'logo.svg');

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

  async sendEmail(payload: SendEmailDto): Promise<void> {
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
      'inventory.low-stock': {
        file: 'inventory/low-stock.html',
        title: 'Alerta de bajo stock',
        subject: `Bajo stock: ${variables.nombreProducto ?? 'Producto'}`,
        text: `Alerta de bajo stock\n\nProducto: ${variables.nombreProducto ?? ''}\nTipo: ${variables.tipoProducto ?? ''}\nLote: ${variables.numeroLote ?? ''}\nStock actual: ${variables.cantidadActual ?? ''} ${variables.unidad ?? ''}\nVencimiento: ${variables.fechaVencimiento ?? ''}\n\nSe recomienda reabastecer este producto lo antes posible.`,
      },
      'tickets.assigned': {
        file: 'tickets/assigned.html',
        title: 'Nuevo ticket asignado',
        subject: `Ticket asignado: ${variables.ticketNumber ?? ''}`,
        text: `Hola ${variables.username ?? ''},\n\nSe te asigno el ticket ${variables.ticketNumber ?? ''}.\nTitulo: ${variables.title ?? ''}\nEstado: ${variables.status ?? ''}.`,
      },
      'tickets.status-changed': {
        file: 'tickets/status-changed.html',
        title: 'Actualizacion de ticket',
        subject: `Estado actualizado: ${variables.ticketNumber ?? ''}`,
        text: `Hola ${variables.username ?? ''},\n\nEl ticket ${variables.ticketNumber ?? ''} cambio de estado de ${variables.oldStatus ?? ''} a ${variables.newStatus ?? ''}.\nTitulo: ${variables.title ?? ''}.`,
      },
      'tickets.closed': {
        file: 'tickets/closed.html',
        title: 'Ticket cerrado',
        subject: `Ticket cerrado: ${variables.ticketNumber ?? ''}`,
        text: `Hola ${variables.username ?? ''},\n\nEl ticket ${variables.ticketNumber ?? ''} fue cerrado.\nTitulo: ${variables.title ?? ''}.`,
      },
      'tickets.created-admin': {
        file: 'tickets/created-admin.html',
        title: 'Nuevo ticket creado',
        subject: `Nuevo ticket: ${variables.ticketNumber ?? ''}`,
        text: `Hola ${variables.username ?? ''},\n\nSe creo un nuevo ticket ${variables.ticketNumber ?? ''}.\nTitulo: ${variables.title ?? ''}\nCreado por: ${variables.creatorName ?? ''}\nPrioridad: ${variables.priority ?? ''}.`,
      },
      'tickets.created-requester': {
        file: 'tickets/created-requester.html',
        title: 'Tu ticket fue creado',
        subject: `Ticket creado: ${variables.ticketNumber ?? ''}`,
        text: `Hola ${variables.username ?? ''},\n\nTu ticket ${variables.ticketNumber ?? ''} fue creado correctamente.\nTitulo: ${variables.title ?? ''}\nPrioridad: ${variables.priority ?? ''}.`,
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
