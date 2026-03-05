# Contrato - ms-notifications

## Resumen
- Transporte: NATS
- Tipo de contratos: `MessagePattern`
- Dominio: envío de correo SMTP con plantillas.

## Patrón consumido
| Pattern | Payload |
|---|---|
| `notifications.email.send` | `SendEmailDto` |

## `SendEmailDto` (según código)
```json
{
  "to": "usuario@correo.com",
  "from": "noreply@empresa.com",
  "templateKey": "auth.confirm-email",
  "variables": {
    "username": "Juan",
    "actionUrl": "http://localhost:30080/api/auth/verify.email?token=..."
  },
  "subject": "Asunto opcional si no usa template",
  "text": "Texto opcional si no usa template",
  "html": "HTML opcional si no usa template"
}
```

## Reglas de validación importantes
- `to` es obligatorio y debe ser correo válido.
- Si **no** se envía `templateKey`, entonces `subject`, `text` y `html` son obligatorios.
- Si se envía `templateKey`, el servicio renderiza plantilla con `variables`.

## Template keys soportadas
- `auth.confirm-email`
- `auth.password-setup`
- `auth.password-recovery`
- `auth.password-changed`
- `inventory.low-stock`

## Respuesta
```json
{
  "statusCode": 200,
  "message": "Correo enviado exitosamente"
}
```
