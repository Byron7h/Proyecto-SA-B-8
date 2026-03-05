# Contrato - ms-users

## Resumen
- Transporte: NATS
- Tipo de contratos: `MessagePattern`
- Dominio: autenticación, usuarios, roles y logs de actividad.

## Patrones consumidos

### Auth
| Pattern | Payload esperado (resumen) |
|---|---|
| `users.auth.login` | `{ username, password }` |
| `users.auth.verify.email` | `{ token }` |
| `users.auth.resend.verification` | `{ email }` |
| `users.auth.resend.password.setup` | `{ email }` |
| `users.auth.forgot.password` | `{ email }` |
| `users.auth.reset.password` | `{ token, password }` |
| `users.auth.set.initial.password` | `{ token, password }` |
| `users.auth.validate.token` | `{ token }` |

### Users
| Pattern | Payload esperado (resumen) |
|---|---|
| `users.create.employee` | datos de empleado (nombre, email, rol, etc.) |
| `users.create.client` | datos de cliente |
| `users.get.profile` | `{ userId }` |
| `users.update.profile` | `{ userId, ...campos }` |
| `users.deactivate` | `{ userId, reason, performedByUserId, performedByRol }` |
| `users.reactivate` | `{ userId, performedByUserId, performedByRol }` |
| `users.list` | filtros opcionales |
| `users.roles.list` | `{}` |

### Logs
| Pattern | Payload esperado |
|---|---|
| `users.log.activity` | DTO de actividad interna |
| `users.log.list` | filtros de consulta |

## Integración saliente (dependencia)
`ms-users` envía solicitudes a `ms-notifications` con:
- `notifications.email.send`

Plantillas usadas por `ms-users`:
- `auth.confirm-email`
- `auth.password-setup`
- `auth.password-recovery`
- `auth.password-changed`

## Ejemplos de payload

### Login
```json
{
  "username": "admin",
  "password": "Admin123*"
}
```

### Validar token
```json
{
  "token": "<jwt>"
}
```

### Crear empleado (resumen)
```json
{
  "name": "María López",
  "email": "maria@empresa.com",
  "role": "SUPERVISOR_PRODUCCION"
}
```

## Respuesta estándar esperada
Normalmente responde con estructura estilo:
```json
{
  "statusCode": 200,
  "message": "...",
  "data": {}
}
```
