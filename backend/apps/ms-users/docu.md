# Documentación: ms-users

## 1) Propósito del microservicio
`ms-users` centraliza la gestión de:
- Autenticación (`login`, validación de token, verificación de correo, recuperación/reset de contraseña).
- Usuarios (creación de empleados/clientes, perfil, actualización, listado).
- Ciclo de vida del usuario (desactivar/reactivar).
- Catálogo de roles.
- Auditoría de actividad (logs).

Está pensado para trabajar detrás del `api-gateway`, que expone HTTP y enruta por NATS.

---

## 2) Arquitectura (alto nivel)
- **API Gateway**: recibe HTTP, agrega `requestMeta` (`ipAddress`, `userAgent`), valida contexto de autenticación y envía mensajes NATS.
- **ms-users**: ejecuta reglas de negocio y persiste en PostgreSQL con TypeORM.
- **NATS**: transporte entre gateway y microservicio.

### Subdominios 
Se definieron estos subdominios para mantener responsabilidades claras y bajo acoplamiento:

- `users/`: núcleo funcional del dominio (altas, perfil, estado y roles).
- `auth/`: autenticación y ciclo de tokens sobre usuarios internos del sistema.
- `log/`: auditoría desacoplada para trazabilidad y soporte.
- `database/`: configuración de persistencia aislada del negocio.


`auth` se mantuvo dentro de `ms-users` porque depende directamente del agregado `User` (estado, rol, verificación de correo, contraseña y tokens). Esta decisión reduce complejidad operativa y evita llamadas entre microservicios para operaciones base como `login` y `validateToken`.

Además, en este proyecto **no se utiliza OAuth externo ni federación de identidad**; por lo tanto, no se requiere (por ahora) un microservicio independiente de identidad.



---

## 3) Configuración de base de datos
Archivo: `apps/ms-users/src/database/database.module.ts`

Configuración:
- `DATABASE_URL_USERS`: URL de conexión PostgreSQL.
- `DATABASE_SYNCHRONIZE_USERS`: `true/false` para `synchronize`.
- `autoLoadEntities: true`.

### ERD
![](../docs/imgs/pharm_users_db.png)
---

## 4) Reglas de negocio clave

### 4.1 Autenticación
- Solo usuarios `ACTIVE` pueden iniciar sesión.
- `validateToken` también rechaza usuarios inactivos o pendientes.
- El JWT incluye: `sub`, `username`, `email`, `rol`.

### 4.2 Perfil de usuario
- El perfil se obtiene por el usuario autenticado (resuelto desde token en gateway).
- `updateProfile` aplica reglas por tipo:
  - **Interno**: puede actualizar `email`, `phone`, `address`.
  - **Cliente**: puede actualizar `email`, `phone`, `address`, `nit`, `username`.

### 4.3 Desactivación / reactivación
- “Eliminar usuario” = **soft delete**: cambia a `INACTIVE`.
- Se registra:
  - `deactivated_at`
  - `deactivation_reason`
- Reactivar usuario:
  - solo permitido para rol `ADMIN`.
  - limpia campos de desactivación y cambia a `ACTIVE`.

### 4.4 Roles
- Existe endpoint para listar catálogo de roles (id, nombre, descripción, área, fecha).

### 4.5 Auditoría
- Operaciones relevantes registran log en `activity_logs`.
- Existe endpoint de consulta de logs con filtros y paginación.

---

## 5) Patrones NATS principales

### Auth
- `users.auth.login`
- `users.auth.verify.email`
- `users.auth.resend.verification`
- `users.auth.resend.password.setup`
- `users.auth.set.initial.password`
- `users.auth.validate.token`
- `users.auth.forgot.password`
- `users.auth.reset.password`

### Users
- `users.create.employee`
- `users.create.client`
- `users.get.profile`
- `users.update.profile`
- `users.list`
- `users.roles.list`
- `users.deactivate`
- `users.reactivate`

### Logs
- `users.log.activity`
- `users.log.list`

---

## 7) Uso rápido en local
Desde `backend/`:

```bash
npm install
npm run start:dev:ms-users
```

Se debe de tener:
- PostgreSQL disponible con `DATABASE_URL_USERS`.
- NATS disponible en `nats://localhost:4222`.

Para pruebas manuales, usar:
- `backend/pruebas.http`

---

## 7) Contrato de respuesta (convención)
La mayoría de operaciones retornan:

```json
{
  "statusCode": 200,
  "message": "...",
  "data": { }
}
```

Errores de negocio se retornan como `RpcException` y el gateway los transforma a HTTP con `statusCode` y `message`.