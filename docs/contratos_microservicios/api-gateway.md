# Contrato - API Gateway

## Resumen
- Tipo: HTTP Gateway (NestJS)
- Base URL local: `http://localhost:3000`
- Prefijo global: `/api`
- Rol: exponer API REST y reenviar por NATS a microservicios internos.

## Autenticación
- Mecanismo: `Bearer JWT`
- Guard principal: validación de token por NATS con `users.auth.validate.token`.
- Autorización: guard de roles (`@Roles(...)`) en endpoints protegidos.

## Endpoints HTTP y patrón interno

### Auth (`/api/auth`)
| Método | Ruta | Patrón NATS reenviado |
|---|---|---|
| POST | `/login` | `users.auth.login` |
| POST | `/verify-email` | `users.auth.verify.email` |
| POST | `/resend-verification` | `users.auth.resend.verification` |
| POST | `/resend-password-setup` | `users.auth.resend.password.setup` |
| POST | `/forgot-password` | `users.auth.forgot.password` |
| POST | `/reset-password` | `users.auth.reset.password` |
| POST | `/set-initial-password` | `users.auth.set.initial.password` |
| GET | `/verify` | Solo validación local con guard |

### Users (`/api/users`)
| Método | Ruta | Patrón NATS reenviado |
|---|---|---|
| POST | `/employees` | `users.create.employee` |
| POST | `/clients` | `users.create.client` |
| GET | `/profile` | `users.get.profile` |
| PATCH | `/profile` | `users.update.profile` |
| GET | `/` | `users.list` |
| GET | `/roles` | `users.roles.list` |
| PATCH | `/:id/deactivate` | `users.deactivate` |
| PATCH | `/:id/reactivate` | `users.reactivate` |
| GET | `/logs` | `users.log.list` |

### Planning (`/api/planning`)
| Método | Ruta | Patrón NATS reenviado |
|---|---|---|
| POST | `/` | `planning.create` |
| PATCH | `/:id/modificar` | `planning.modificar` |
| PATCH | `/:id/guardar` | `planning.guardarModificacion` |
| PATCH | `/:id/enviar-produccion` | `planning.enviarProduccion` |
| GET | `/caducadas` | `planning.caducadas` |
| POST | `/:id/generar-nueva` | `planning.generarNueva` |
| PATCH | `/:id/eliminar` | `planning.eliminar` |
| GET | `/logs` | `planning.logs` |
| GET | `/creadas` | `planning.obtenerCreadas` |
| GET | `/activas` | `planning.obtenerActivas` |
| GET | `/en-produccion` | `planning.enProduccion` |
| GET | `/:id` | `planning.obtenerPorId` |

### Production (`/api/production`)
| Método | Ruta | Patrón NATS reenviado |
|---|---|---|
| POST | `/formulas` | `{ cmd: 'create_formula' }` |
| GET | `/formulas` | `{ cmd: 'get_all_formulas' }` |
| GET | `/formulas/active` | `{ cmd: 'get_active_formulas' }` |
| GET | `/formulas/:id` | `{ cmd: 'get_formula' }` |
| PATCH | `/formulas/:id` | `{ cmd: 'update_formula' }` |
| DELETE | `/formulas/:id` | `{ cmd: 'delete_formula' }` |
| POST | `/lotes` | `{ cmd: 'create_lote' }` |
| GET | `/lotes` | `{ cmd: 'get_visible_lotes' }` |
| GET | `/lotes/all` | `{ cmd: 'get_all_lotes' }` |
| GET | `/lotes/:id` | `{ cmd: 'get_lote' }` |
| PATCH | `/lotes/:id` | `{ cmd: 'update_lote' }` |
| PATCH | `/lotes/:id/finalizar` | `{ cmd: 'finalizar_lote' }` |
| DELETE | `/lotes/:id` | `{ cmd: 'delete_lote' }` |
| GET | `/ordenes` | `{ cmd: 'get_ordenes_produccion' }` |
| PATCH | `/ordenes/iniciar` | `{ cmd: 'iniciar_orden_produccion' }` |
| PATCH | `/ordenes/finalizar` | `{ cmd: 'finalizar_orden_produccion' }` |
| GET | `/logs` | `{ cmd: 'get_logs_produccion' }` |
| GET | `/logs/by-modulo` | `{ cmd: 'get_logs_by_modulo' }` |

## Ejemplo mínimo
```http
POST /api/auth/login
Content-Type: application/json

{
  "username": "admin",
  "password": "Admin123*"
}
```.