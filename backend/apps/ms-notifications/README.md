# MS-NOTIFICATIONS - PHARM USAC

Microservicio de notificaciones del sistema PHARM-USAC.
Recibe comandos por NATS para enviar correos transaccionales (autenticacion y alertas de inventario).

## Responsabilidad del elemento

- Consumir el patron NATS `notifications.email.send`.
- Resolver templates HTML por `templateKey`.
- Enviar correo SMTP con `nodemailer`.
- Adjuntar logo corporativo cuando esta disponible.

## Patron NATS soportado

- `notifications.email.send`

Payload esperado:

```ts
{
  to: string;
  from?: string;
  templateKey?: string;
  variables?: Record<string, string>;
  subject?: string; // requerido si no se usa templateKey
  text?: string;    // requerido si no se usa templateKey
  html?: string;    // requerido si no se usa templateKey
}
```

Templates activos en el servicio:

- `auth.confirm-email`
- `auth.password-setup`
- `auth.password-recovery`
- `auth.password-changed`
- `inventory.low-stock`

## Variables de entorno

Definir en `backend/.env`:

```env
NATS_SERVERS=nats://localhost:4222
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
EMAIL=tu-correo@gmail.com
PASS_APP=tu-app-password
COMPANY_NAME=PHARM-USAC
```

## Instrucciones de ejecucion

1. Levantar NATS:

```bash
docker run -d --name nats-server -p 4222:4222 -p 8222:8222 nats
```

2. Instalar dependencias del backend:

```bash
cd backend
npm install
```

3. Ejecutar microservicio en desarrollo:

```bash
npm run start:dev:ms-notifications
```

4. Verificar inicio correcto:

En consola debe mostrarse el inicio de Nest microservice sin errores de conexion SMTP/NATS.

## Ejecucion en modo compilado

```bash
cd backend
npm run build
node dist/apps/ms-notifications/main
```
