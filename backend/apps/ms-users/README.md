# MS-USERS - PHARM USAC

Microservicio de gestión de usuarios, autenticación y auditoría del sistema PHARM-USAC.
Se comunica a través de NATS con el API Gateway y ms-notifications.
Base de datos propia en Neon (PostgreSQL).

---

## Responsabilidades

| Módulo | Perfil encargado | Descripción |
|--------|------------------|-------------|
| Auth | Usuarios del sistema | Login, validación de token, verificación de correo, contraseña inicial y recuperación de contraseña |
| Users | Administrador / Cliente / Usuario autenticado | Registro de empleados y clientes, perfil, listado, desactivación/reactivación |
| Roles | Administrador | Catálogo de roles del sistema |
| Tickets | Cliente / Service Desk / Administrador | Creación, asignación, comentarios, cambios de estado, cierre, historial y catálogos de incidencias |
| Logs | Administrador | Historial de actividad y trazabilidad por acción/usuario/fecha |

---

## Estructura del proyecto

```
apps/ms-users/
└── src/
		├── auth/
		│   ├── dto/
		│   ├── entities/
		│   │   └── verification-token.entity.ts
		│   ├── auth.controller.ts
		│   ├── auth.service.ts
		│   └── auth.module.ts
		├── users/
		│   ├── constants/
		│   │   └── user.constants.ts
		│   ├── dto/
		│   ├── entities/
		│   │   ├── user.entity.ts
		│   │   ├── role.entity.ts
		│   │   └── user-role.entity.ts
		│   ├── users.controller.ts
		│   ├── users.service.ts
		│   └── users.module.ts
		├── log/
		│   ├── dto/
		│   ├── entities/
		│   │   └── activity-log.entity.ts
		│   ├── logs.controller.ts
		│   ├── logs.service.ts
		│   └── logs.module.ts
		├── tickets/
		│   ├── constants/
		│   ├── dto/
		│   ├── entities/
		│   ├── tickets.controller.ts
		│   ├── tickets.service.ts
		│   └── tickets.module.ts
		├── notifications/
		│   ├── notifications.client.ts
		│   └── notifications.module.ts
		├── database/
		│   └── database.module.ts
		├── ms-users.module.ts
		└── main.ts
```

---

## Variables de entorno

El archivo `.env` va en la raíz del monorepo (`backend/.env`).

```env
# Base de datos ms-users
DATABASE_URL_USERS=postgresql://user:pass@ep-xxxx.us-east-2.aws.neon.tech/pharm_users?sslmode=require
DATABASE_SYNCHRONIZE_USERS=false

# Bus de eventos
NATS_SERVERS=nats://localhost:4222

# Seguridad JWT
JWT_SECRET=tu_jwt_secret_seguro

# Frontend (links enviados por correo)
FRONTEND_URL=http://localhost:5173

# TTL de tokens (milisegundos)
AUTH_EMAIL_VERIFICATION_TOKEN_TTL_MS=600000
AUTH_PASSWORD_SETUP_TOKEN_TTL_MS=1800000
AUTH_PASSWORD_RESET_TOKEN_TTL_MS=120000
```

Valores por defecto en código (si no defines env):
- `NATS_SERVERS`: `nats://localhost:4222`
- `JWT_SECRET`: `pharm-users-dev-secret`
- `FRONTEND_URL`: `http://localhost:5173`
- `AUTH_EMAIL_VERIFICATION_TOKEN_TTL_MS`: `600000` (10 min)
- `AUTH_PASSWORD_SETUP_TOKEN_TTL_MS`: `1800000` (30 min)
- `AUTH_PASSWORD_RESET_TOKEN_TTL_MS`: `120000` (2 min)

---

## Cómo correr el proyecto

### 1. Levantar NATS

```bash
docker run -d --name nats-server -p 4222:4222 -p 8222:8222 nats
```

| Puerto | Uso |
|--------|-----|
| 4222 | Clientes NATS |
| 8222 | Monitor web -> http://localhost:8222 |

### 2. Instalar dependencias

```bash
cd backend/
npm install
```

### 3. Ejecutar ms-users

```bash
# Desarrollo con hot-reload
npm run start:dev:ms-users

# Alternativa genérica Nest
nest start ms-users --watch

# Producción (compilar monorepo)
npm run build
node dist/apps/ms-users/main
```

### 4. Verificar inicio correcto

Al iniciar debe mostrarse:
```
[Nest] LOG [NestMicroservice] Nest microservice successfully started
```

---

## Mensajes NATS - Contratos de API

Este microservicio no expone HTTP. Toda comunicación es vía NATS.
El API Gateway recibe HTTP del frontend y reenvía a `ms-users`.

---

### Auth

| Pattern | Tipo | Payload | Respuesta |
|---------|------|---------|-----------|
| `users.auth.login` | MessagePattern | `AuthLoginDto` | token + usuario |
| `users.auth.verify.email` | MessagePattern | `AuthVerifyEmailDto` | estado verificación + token setup |
| `users.auth.resend.verification` | MessagePattern | `AuthResendVerificationDto` | mensaje genérico |
| `users.auth.resend.password.setup` | MessagePattern | `AuthResendPasswordSetupDto` | mensaje genérico |
| `users.auth.forgot.password` | MessagePattern | `AuthForgotPasswordDto` | mensaje recuperación |
| `users.auth.reset.password` | MessagePattern | `AuthResetPasswordDto` | confirmación reset |
| `users.auth.set.initial.password` | MessagePattern | `AuthSetInitialPasswordDto` | cuenta activada |
| `users.auth.validate.token` | MessagePattern | `AuthValidateTokenDto` | token renovado + usuario |

**AuthLoginDto**
```typescript
{
	username: string;
	password: string; // mínimo 8
	requestMeta?: { ipAddress?: string; userAgent?: string };
}
```

**AuthResetPasswordDto**
```typescript
{
	token: string;
	newPassword: string;     // >= 8, mayúscula, minúscula, número y especial
	confirmPassword: string; // debe coincidir
	requestMeta?: { ipAddress?: string; userAgent?: string };
}
```

Reglas de negocio clave:
- Solo usuarios `ACTIVE` pueden hacer login y validar token.
- Verificación de correo genera token de configuración de contraseña inicial.
- Recuperación de contraseña usa JWT con propósito `PASSWORD_RESET` y expiración corta.
- Cada flujo marca tokens previos como usados para evitar reutilización.

---

### Users

| Pattern | Tipo | Payload | Respuesta |
|---------|------|---------|-----------|
| `users.create.employee` | MessagePattern | `UsersCreateEmployeeDto` | usuario creado |
| `users.create.client` | MessagePattern | `UsersCreateClientDto` | cliente creado |
| `users.get.profile` | MessagePattern | `UsersGetProfileDto` | perfil |
| `users.update.profile` | MessagePattern | `UsersUpdateProfileDto` | perfil actualizado |
| `users.deactivate` | MessagePattern | `UsersDeactivateUserDto` | usuario desactivado |
| `users.reactivate` | MessagePattern | `UsersReactivateUserDto` | usuario reactivado |
| `users.list` | MessagePattern | `UsersListUsersDto` | listado paginado |
| `users.roles.list` | MessagePattern | - | catálogo de roles |

**UsersCreateEmployeeDto**
```typescript
{
	firstName: string;
	lastName: string;
	dpi: string;
	email: string;
	phone: string;   // 8 dígitos
	address: string;
	roleId: number;
	requestMeta?: { ipAddress?: string; userAgent?: string };
}
```

**UsersCreateClientDto**
```typescript
{
	companyOrPersonName: string;
	nit: string;
	address: string;
	email: string;
	username: string;
	phone: string;   // 8 dígitos
	requestMeta?: { ipAddress?: string; userAgent?: string };
}
```

Reglas de negocio clave:
- Correo y username deben ser únicos.
- Empleado se crea `PENDING`, con username autogenerado y rol por `roleId`.
- Cliente se crea `PENDING` con rol `CLIENT`.
- Para usuarios internos, actualización de perfil solo permite correo/teléfono/dirección.
- `deactivate` aplica soft delete (`status=INACTIVE`, fecha y motivo).
- `reactivate` solo aplica si el usuario está `INACTIVE`.

---

### Logs

| Pattern | Tipo | Payload | Respuesta |
|---------|------|---------|-----------|
| `users.log.activity` | MessagePattern | `CreateLogDto` | `{ success: true }` |
| `users.log.list` | MessagePattern | `LogsListLogsDto` | listado paginado |

**LogsListLogsDto**
```typescript
{
	action?: string;
	domain?: string;      // ejemplo: 'TICKETS'
	fechaInicio?: string; // ISO o YYYY-MM-DD
	fechaFin?: string;    // ISO o YYYY-MM-DD
	userId?: number;
	page?: number;        // default 1
	limit?: number;       // default 20, max 100
}
```

---

## Observabilidad Fase III (Persona 3)

Esta seccion resume los cambios aplicados para logging estructurado y metricas.

### 1. main.ts en modo hibrido (NATS + HTTP 9090)

- Se reemplazo el arranque exclusivo de microservicio por app HTTP + microservicio NATS.
- Se uso Winston como logger global.
- Se agregaron ValidationPipe y GlobalExceptionFilter globales.
- Se mantiene NATS sin romper contratos existentes.

### 2. Logger Winston separado

- Archivo nuevo: src/config/logger.config.ts
- Nivel: process.env.LOG_LEVEL || 'info'
- Console transport: timestamp + json (stdout JSON puro para Fluent Bit)
- File transport: formato legible local (logs/app.log)

### 3. Prometheus /metrics

- En src/ms-users.module.ts se agrego:

```ts
PrometheusModule.register({
	path: '/metrics',
	defaultMetrics: { enabled: true },
})
```

### 4. Excepciones personalizadas y filtro global

- src/exceptions/resource-not-found.exception.ts (404)
- src/exceptions/validation-failed.exception.ts (400)
- src/filters/global-exception.filter.ts

Reglas de log en el filtro:
- warn para 404 y 400
- error para 500
- debug para stack trace

### 5. Trazabilidad en handlers NATS

En controladores de auth, users, tickets y logs se agrego un wrapper comun que registra:
- info al recibir la solicitud
- info al completar exitosamente
- error + debug al fallar

### 6. Logs de operaciones en servicios

Se agregaron logs info en operaciones exitosas de:
- AuthService
- UsersService
- TicketsService
- LogsService

Tambien se cambiaron validaciones para usar excepciones personalizadas centralizadas por filtro global.

### 7. Verificacion local

1. Ejecutar:

```bash
npm run start:dev:ms-users
```

2. Confirmar logs JSON en consola.

3. Abrir:

```text
http://localhost:9090/metrics
```

4. Debe devolver metricas Prometheus.
```

---

### Tickets

| Pattern | Tipo | Payload | Respuesta |
|---------|------|---------|-----------|
| `tickets.catalogs` | MessagePattern | - | catálogo de tipos/incidentes activos |
| `tickets.create` | MessagePattern | `TicketsCreateDto` | ticket creado |
| `tickets.list.mine` | MessagePattern | `TicketsListMineDto` | listado paginado propio |
| `tickets.list.admin` | MessagePattern | `TicketsListAdminDto` | listado paginado global (ADMIN) |
| `tickets.get.one` | MessagePattern | `TicketsGetOneDto` | detalle de ticket |
| `tickets.assign` | MessagePattern | `TicketsAssignDto` | ticket asignado |
| `tickets.change.status` | MessagePattern | `TicketsChangeStatusDto` | ticket actualizado |
| `tickets.close` | MessagePattern | `TicketsCloseDto` | ticket cerrado |
| `tickets.add.comment` | MessagePattern | `TicketsAddCommentDto` | comentario creado |
| `tickets.list.comments` | MessagePattern | `TicketsListCommentsDto` | comentarios por ticket |
| `tickets.list.history` | MessagePattern | `TicketsListHistoryDto` | historial por ticket |

**TicketsCreateDto**
```typescript
{
	title: string;
	description: string;
	type: string;
	incident: string;
	currentUser: { id: number; rol: string };
	requestMeta?: { ipAddress?: string; userAgent?: string };
}
```

**TicketsChangeStatusDto**
```typescript
{
	ticketId: number;
	newStatus: 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
	comment: string;
	currentUser: { id: number; rol: string };
	requestMeta?: { ipAddress?: string; userAgent?: string };
}
```

Reglas de negocio clave:
- `ADMIN` y `SERVICE_DESK` no pueden crear tickets; los crea el cliente interno/externo autorizado.
- Al crear ticket: estado inicial `OPEN`, número `TKT-XXXXXX-YYYY`, prioridad derivada del incidente.
- Asignación solo por `ADMIN` y únicamente a usuarios con rol `SERVICE_DESK`; al asignar pasa a `IN_PROGRESS`.
- Transiciones permitidas: `OPEN -> IN_PROGRESS`, `IN_PROGRESS -> RESOLVED | CLOSED`, `RESOLVED -> CLOSED`.
- Un ticket `CLOSED` no acepta nuevos comentarios ni cambios de estado.
- Acceso de lectura: creador, responsable asignado o `ADMIN`.
- Se registran eventos en historial y auditoría (`activity_logs`) para operaciones de tickets.

---

### Integración con ms-notifications

`ms-users` envía correos vía:

| Pattern destino | Tipo | Uso |
|-----------------|------|-----|
| `notifications.email.send` | MessagePattern | Confirmación de correo, setup de contraseña, recuperación y confirmación de cambio |

Templates usados por `ms-users`:
- `auth.confirm-email`
- `auth.password-setup`
- `auth.password-recovery`
- `auth.password-changed`
- `tickets.assigned`
- `tickets.status-changed`
- `tickets.closed`
- `tickets.created-admin`
- `tickets.created-requester`


---

## Base de datos

Este microservicio usa su **propia base de datos PostgreSQL en Neon** (`pharm_users`).
Ningún otro microservicio debe acceder directamente a sus tablas.



Tablas principales:
- `users`
- `roles`
- `user_roles`
- `verification_tokens`
- `activity_logs`
- `ticket_incident_types`
- `ticket_incidents`
- `tickets`
- `ticket_comments`
- `ticket_history`

Roles sugeridos en `users.sql`:
- `ADMIN`
- `SUPERVISOR_PRODUCTION`
- `ASSISTANT_PRODUCTION`
- `SUPERVISOR_QC`
- `OPERATOR_QC`
- `CHIEF_PLANNING`
- `ASSISTANT_PLANNING`
- `SUPERVISOR_INVENTORY`
- `OPERATOR_INVENTORY`
- `SERVICE_DESK`
- `CLIENT`

![Erd](../../../docs/imgs/pharm_users_db.png)

```sql
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(100) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    dpi VARCHAR(20),
    nit VARCHAR(20),
    phone VARCHAR(20),
    address TEXT,
    user_type VARCHAR(20) NOT NULL, -- 'EMPLOYEE' | 'CLIENT'
    status VARCHAR(20) DEFAULT 'PENDING', -- 'PENDING' | 'ACTIVE' | 'INACTIVE'
    email_verified BOOLEAN DEFAULT false,
    deactivated_at TIMESTAMPTZ,
    deactivation_reason TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Roles
CREATE TABLE roles (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL, -- 'ADMIN', 'SUPERVISOR_PROD', etc.
    description TEXT,
    area VARCHAR(50), -- 'TI', 'PRODUCTION', 'QUALITY', 'PLANNING', 'INVENTORY'
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Relación Usuario-Rol 
CREATE TABLE user_roles (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    role_id INTEGER REFERENCES roles(id) ON DELETE CASCADE,
    assigned_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, role_id)
);

-- Tokens de verificación/recuperación
CREATE TABLE verification_tokens (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    token VARCHAR(255) UNIQUE NOT NULL,
    type VARCHAR(20) NOT NULL, -- 'EMAIL_VERIFICATION' | 'PASSWORD_RESET'
    expires_at TIMESTAMPTZ NOT NULL,
    used BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Logs de actividad
CREATE TABLE activity_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    entity VARCHAR(50), -- 'USER', 'ORDER', 'BATCH', etc.
    entity_id VARCHAR(50),
    details JSONB,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Índices
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_status ON users(status);
CREATE INDEX idx_activity_logs_user_id ON activity_logs(user_id);
CREATE INDEX idx_activity_logs_created_at ON activity_logs(created_at);


INSERT INTO roles (name, description, area)
VALUES
  ('ADMIN', 'Administrador TI', 'Seguridad'),
  ('SUPERVISOR_PRODUCTION', 'Supervisor de Producción', 'Producción'),
  ('ASSISTANT_PRODUCTION', 'Asistente de Planta', 'Producción'),
  ('SUPERVISOR_QC', 'Supervisor de QC', 'Calidad'),
  ('OPERATOR_QC', 'Operador de QC', 'Calidad'),
  ('CHIEF_PLANNING', 'Jefe de Planificación', 'Planificación'),
  ('ASSISTANT_PLANNING', 'Asistente de Planificación', 'Planificación'),
  ('SUPERVISOR_INVENTORY', 'Supervisor de Inventario', 'Inventario'),
  ('OPERATOR_INVENTORY', 'Operador de Inventario', 'Inventario'),
	('SERVICE_DESK', 'Mesa de servicio de tickets', 'Soporte'),
  ('CLIENT', 'Cliente Externo', 'E-commerce')
ON CONFLICT (name) DO UPDATE
SET
  description = EXCLUDED.description,
  area = EXCLUDED.area;
```
