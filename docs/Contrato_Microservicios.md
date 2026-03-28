# Contratos de Microservicios en Postman

Esta guía resume cómo usar los contratos de Postman del proyecto de forma rápida.

---

## Índice rápido

- Objetivo
- Colección principal
- Variables necesarias
- Flujo rápido de uso
- Automatización incluida
- Convenciones del contrato
- Endpoints y tipos (resumen)
- Tipos de valores importantes

## Objetivo

Centralizar las pruebas HTTP del API Gateway en colecciones Postman con rutas organizadas por dominio:

- Autenticación
- Gestión de Usuarios
- Tickets
- Catálogo
- Inventario
- E-commerce / Carrito
- Control de Calidad
- Producción
- Planificación

---

## Colección principal

- Archivo: `docs/contratos_microservicios/Proyecto SA-B-8.postman_collection.json`
- Incluye endpoints de todos los microservicios expuestos por el API Gateway.

### Acceso rápido

| Recurso | Enlace |
|---|---|
| Colección local | `docs/contratos_microservicios/Proyecto SA-B-8.postman_collection.json` |
| Colección pública | [Abrir en Postman](https://www.postman.com/edmy209-1236395/workspace/proyecto-sa-b-8/collection/52713840-75235761-e230-4417-ad78-72ed7df6c3fb?action=share&creator=52713840) |

## Variables necesarias

La colección usa estas variables:

| Variable | Descripción | Ejemplo |
|---|---|---|
| `BASE_URL` | URL base del API Gateway | `http://localhost:3000/api` |
| `JWT_TOKEN` | Token para endpoints protegidos | (vacío al inicio) |

Valores sugeridos en local:

- `BASE_URL = http://localhost:3000/api`
- `JWT_TOKEN =` (vacío al inicio)

## Flujo rápido de uso

1. Importar la colección en Postman.
2. Configurar `BASE_URL`.
3. Ejecutar `POST Login` en carpeta **Autenticación**.
4. El script de tests guarda automáticamente el token en `JWT_TOKEN`.
5. Probar cualquier endpoint protegido (ya utiliza `Bearer {{JWT_TOKEN}}`).

## Automatización incluida

La request `POST Login` contiene un script de post-response que:

1. Valida que la respuesta sea 2xx.
2. Extrae el token desde posibles rutas del payload (`data.token`, `data.accessToken`, etc.).
3. Guarda el token en variables de colección y, si existe, en el environment activo.

---

## Endpoints y tipos (resumen)

### Autenticación

| Método | Endpoint | Tipo body / query |
|---|---|---|
| POST | /auth/login | AuthLoginDto |
| POST | /auth/verify-email | AuthVerifyEmailDto |
| POST | /auth/resend-verification | AuthResendVerificationDto |
| POST | /auth/resend-password-setup | AuthResendPasswordSetupDto |
| POST | /auth/forgot-password | AuthForgotPasswordDto |
| POST | /auth/reset-password | AuthResetPasswordDto |
| POST | /auth/set-initial-password | AuthSetInitialPasswordDto |
| GET | /auth/verify | Sin body (Bearer token) |

### Gestión de Usuarios

| Método | Endpoint | Tipo body / query |
|---|---|---|
| POST | /users/employees | UsersCreateEmployeeDto |
| POST | /users/clients | UsersCreateClientDto |
| GET | /users/profile | Sin body |
| PATCH | /users/profile | UsersUpdateProfileDto |
| GET | /users | UsersListUsersDto (query) |
| GET | /users/roles | Sin body |
| GET | /users/options | UsersListOptionsDto (query) |
| PATCH | /users/:id/deactivate | UsersDeactivateUserRequestDto |
| PATCH | /users/:id/reactivate | Sin body |
| GET | /users/logs | LogsListLogsDto (query) |

### Tickets

| Método | Endpoint | Tipo body / query |
|---|---|---|
| GET | /tickets/catalogs | Sin body |
| POST | /tickets | TicketsCreateDto |
| GET | /tickets/me | TicketsListMineDto (query) |
| GET | /tickets/admin | TicketsListAdminDto (query) |
| GET | /tickets/:id | Sin body |
| PATCH | /tickets/:id/assign | TicketsAssignDto |
| PATCH | /tickets/:id/status | TicketsChangeStatusDto |
| PATCH | /tickets/:id/close | TicketsCloseDto |
| POST | /tickets/:id/comments | TicketsAddCommentDto |
| GET | /tickets/:id/comments | Sin body |
| GET | /tickets/:id/history | Sin body |

### Catálogo público

| Método | Endpoint | Tipo body / query |
|---|---|---|
| GET | /catalogo | tipo, q (query) |
| GET | /catalogo/tipos | Sin body |

### Inventario y e-commerce

| Método | Endpoint | Tipo body / query |
|---|---|---|
| POST | /inventario/trasladar | TrasladarInventarioDto |
| GET | /inventario/lotes | Sin body |
| PATCH | /inventario/lotes/:id/trasladar | Sin body |
| POST | /inventario/:id/notificar | NotificarStockDto |
| GET | /inventario/stock | Sin body |
| GET | /inventario/stock/bajo | Sin body |
| POST | /inventario/pedidos | CreatePedidoGatewayDto |
| GET | /inventario/pedidos | Sin body |
| GET | /inventario/pedidos/:id | Sin body |
| PATCH | /inventario/pedidos/:id/enviar | Sin body |
| PATCH | /inventario/pedidos/:id/finalizar | Sin body |
| GET | /inventario/logs | InventoryLogsQueryDto (query) |
| GET | /inventario/ecommerce/carrito | Sin body |
| POST | /inventario/ecommerce/carrito/items | AddCarritoItemGatewayDto |
| PATCH | /inventario/ecommerce/carrito/items/:id | UpdateCarritoItemGatewayDto |
| DELETE | /inventario/ecommerce/carrito/items/:id | Sin body |
| DELETE | /inventario/ecommerce/carrito | Sin body |
| POST | /inventario/ecommerce/checkout | CheckoutCarritoGatewayDto |

### Control de Calidad

| Método | Endpoint | Tipo body / query |
|---|---|---|
| GET | /quality/batches | ListQualityBatchesQueryDto (query) |
| PATCH | /quality/batches/:id/assign | AssignQualityBatchDto |
| PATCH | /quality/batches/:id/analyze | AnalyzeQualityBatchDto |
| PATCH | /quality/batches/:id/release | ReleaseQualityBatchDto |
| GET | /quality/logs | ListQualityLogsQueryDto (query) |

### Producción

| Método | Endpoint | Tipo body / query |
|---|---|---|
| POST | /production/formulas | CreateFormulaDto |
| GET | /production/formulas | Sin body |
| GET | /production/formulas/active | Sin body |
| GET | /production/formulas/:id | Sin body |
| PATCH | /production/formulas/:id | UpdateFormulaDto |
| DELETE | /production/formulas/:id | Sin body |
| POST | /production/lotes | CreateLoteDto |
| GET | /production/lotes | Sin body |
| GET | /production/lotes/all | Sin body |
| GET | /production/lotes/:id | Sin body |
| PATCH | /production/lotes/:id | UpdateLoteBodyDto |
| PATCH | /production/lotes/:id/finalizar | FinalizarLoteDto |
| DELETE | /production/lotes/:id | Sin body |
| GET | /production/ordenes | Sin body |
| GET | /production/ordenes/disponibles-lote | Sin body |
| PATCH | /production/ordenes/iniciar | IniciarOrdenDto |
| PATCH | /production/ordenes/finalizar | FinalizarOrdenDto |
| GET | /production/logs | Sin body |
| GET | /production/logs/by-modulo | LogsByModuloDto (query) |

### Planificación

| Método | Endpoint | Tipo body / query |
|---|---|---|
| POST | /planning | CreatePlanningOrderDto |
| PATCH | /planning/:id/modificar | Sin body |
| PATCH | /planning/:id/guardar | UpdatePlanningOrderDto |
| PATCH | /planning/:id/enviar-produccion | Sin body |
| GET | /planning/caducadas | Sin body |
| POST | /planning/:id/generar-nueva | Sin body |
| PATCH | /planning/:id/eliminar | Sin body |
| GET | /planning/creadas | Sin body |
| GET | /planning/activas | Sin body |
| GET | /planning/en-produccion | Sin body |
| GET | /planning/:id | Sin body |
| GET | /planning/logs | PlanningLogsQueryDto (query) |

## Tipos de valores importantes

- Tickets.status: OPEN, IN_PROGRESS, RESOLVED, CLOSED.
- Tickets.priority: LOW, MEDIUM, HIGH.
- Quality.status: PENDING, ANALYZING, APPROVED, REJECTED, RELEASED.
- Quality.decision: APPROVED, REJECTED.


