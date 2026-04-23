# MS-QUALITY - PHARM USAC

Microservicio de Control de Calidad del sistema PHARM-USAC.
Se comunica a traves de NATS con MS-Production, MS-Inventory y API Gateway.
Base de datos propia en PostgreSQL (esquema aislado de Quality).

---

## Responsabilidades

| Modulo   | Perfil encargado            | Descripcion                                                         |
|----------|-----------------------------|---------------------------------------------------------------------|
| Sampling | Supervisor de Calidad       | Recibir lotes desde Produccion, listar lotes y asignar operador     |
| Analysis | Operador / Supervisor QC    | Registrar analisis (APPROVED/REJECTED) y liberar lotes aprobados    |
| Logs     | Administrador / Supervisor  | Consultar historial de auditoria de acciones de Quality             |

---

## Estructura del proyecto

```text
apps/ms-quality/
└── src/
		├── analysis/
		│   ├── dto/
		│   │   ├── analyze-batch.dto.ts
		│   │   └── release-batch.dto.ts
		│   ├── analysis.controller.ts
		│   └── analysis.service.ts
		├── sampling/
		│   ├── dto/
		│   │   ├── assign-batch.dto.ts
		│   │   ├── list-batches.dto.ts
		│   │   └── notify-batch.dto.ts
		│   ├── sampling.controller.ts
		│   └── sampling.service.ts
		├── log/
		│   ├── dto/
		│   │   ├── create-quality-log.dto.ts
		│   │   └── list-quality-logs.dto.ts
		│   ├── logs.controller.ts
		│   └── logs.service.ts
		├── entities/
		│   ├── batch-reference.entity.ts
		│   ├── quality-analysis.entity.ts
		│   └── quality-activity-log.entity.ts
		├── constants/
		│   └── quality-status.constants.ts
		├── database/
		│   └── database.module.ts
		├── app.module.ts
		└── main.ts
```

---

## Variables de entorno

El archivo `.env` va en la raiz del monorepo (`backend/.env`), no dentro de `apps/ms-quality/`.

```env
DATABASE_URL_QUALITY=postgresql://pharmusac:pharmusac123@localhost:5433/pharm_quality_db
DATABASE_SYNCHRONIZE_QUALITY=false
NATS_SERVERS=nats://localhost:4222
NODE_ENV=development
```

---

## Como correr el proyecto

### 1. Levantar NATS

```bash
docker run -d --name nats-server -p 4222:4222 -p 8222:8222 nats
```

| Puerto | Uso                                  |
|--------|--------------------------------------|
| 4222   | Clientes: conexion de microservicios |
| 8222   | Monitor web: http://localhost:8222   |

### 2. Instalar dependencias

```bash
cd backend/
npm install
```

### 3. Correr el microservicio

```bash
# Desarrollo con hot-reload
npm run start:dev:ms-quality

# Build
npm run build ms-quality
```

### 4. Verificar que inicio correctamente

En consola debe verse un mensaje equivalente a:

```text
[Nest] LOG [NestMicroservice] Nest microservice successfully started
```

---

## Mensajes NATS - Contratos de API

Este microservicio no expone HTTP directo.
Toda comunicacion es via NATS con `@MessagePattern(...)`.

---

### Sampling

| Pattern                  | Tipo           | Payload         | Respuesta |
|--------------------------|----------------|-----------------|-----------|
| quality.batches.notify   | MessagePattern | NotifyBatchDto  | { statusCode, message, data } |
| quality.batches.list     | MessagePattern | ListBatchesDto  | { statusCode, message, data } |
| quality.batches.assign   | MessagePattern | AssignBatchDto  | { statusCode, message, data } |

**NotifyBatchDto**
```typescript
{
	batchId: number;
	batchNumber: string;
	productName?: string;
	performedBy?: number;
}
```

**AssignBatchDto**
```typescript
{
	batchReferenceId: number;
	operatorId: number;
	performedBy: number;
	comment?: string;
}
```

Reglas de negocio:
- `notify` es idempotente: si el lote ya existe no lo duplica.
- `assign` solo permite lotes en estado `PENDING`.
- Al asignar, el estado cambia a `ANALYZING`.

---

### Analysis

| Pattern                   | Tipo           | Payload          | Respuesta |
|---------------------------|----------------|------------------|-----------|
| quality.batches.analyze   | MessagePattern | AnalyzeBatchDto  | { statusCode, message, data } |
| quality.batches.release   | MessagePattern | ReleaseBatchDto  | { statusCode, message, data } |

**AnalyzeBatchDto**
```typescript
{
	batchReferenceId: number;
	analystId: number;
	decision: 'APPROVED' | 'REJECTED';
	analysisType?: string;
	results?: Record<string, unknown>;
	comments?: string;
}
```

**ReleaseBatchDto**
```typescript
{
	batchReferenceId: number;
	performedBy: number;
	comment?: string;
}
```

Reglas de negocio:
- `analyze` solo se permite si el lote esta en `ANALYZING`.
- Si `decision = REJECTED`, se emite evento a Produccion.
- `release` solo se permite si el lote esta en `APPROVED`.
- Al liberar, el estado pasa a `RELEASED` y se registra `releasedAt`.

---

### Logs

| Pattern             | Tipo           | Payload             | Respuesta |
|---------------------|----------------|---------------------|-----------|
| quality.logs.list   | MessagePattern | ListQualityLogsDto  | { statusCode, message, data } |

**ListQualityLogsDto**
```typescript
{
	batchReferenceId?: number;
	performedBy?: number;
	action?: string;
	status?: 'PENDING' | 'ANALYZING' | 'APPROVED' | 'REJECTED' | 'RELEASED';
	page?: number;
	limit?: number; // max 200
}
```

Reglas de negocio:
- Retorna logs con paginacion y filtros opcionales.
- El orden por defecto es por `createdAt` descendente.

---

## Eventos emitidos por MS-Quality

### Rechazo hacia Produccion

```typescript
// Subject: production.batches.reject.receive
{
	batchId: number;
	batchNumber: string;
	reason: string;
}
```

### Liberacion hacia Inventario

```typescript
// Subject: inventory.batches.receive
{
	batchId: number;
	batchNumber: string;
	productName: string | null;
}
```

---

## Entidades de Base de Datos

### batch_references

| Campo         | Tipo         | Descripcion                                          |
|---------------|--------------|------------------------------------------------------|
| id            | SERIAL PK    | Identificador interno                                |
| batch_id      | INTEGER      | ID de lote de Produccion (UNIQUE)                   |
| batch_number  | VARCHAR(50)  | Correlativo de lote (UNIQUE)                        |
| product_name  | VARCHAR(200) | Nombre de producto                                  |
| received_at   | TIMESTAMP    | Fecha de recepcion en Quality                       |
| status        | VARCHAR(20)  | PENDING / ANALYZING / APPROVED / REJECTED / RELEASED |
| assigned_to   | INTEGER      | Operador asignado                                   |
| assigned_at   | TIMESTAMP    | Fecha de asignacion                                 |
| released_at   | TIMESTAMP    | Fecha de liberacion                                 |

### quality_analyses

| Campo              | Tipo         | Descripcion                          |
|--------------------|--------------|--------------------------------------|
| id                 | SERIAL PK    | Identificador del analisis           |
| batch_reference_id | INTEGER FK   | Referencia a `batch_references`      |
| analyst_id         | INTEGER      | Operador que analizo                 |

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

- En src/app.module.ts se agrego:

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

En controladores de sampling, analysis y logs se agrego un wrapper comun que registra:
- info al recibir la solicitud
- info al completar exitosamente
- error + debug al fallar

### 6. Logs de operaciones en servicios

Se agregaron logs info en operaciones exitosas de:
- SamplingService
- AnalysisService
- LogsService

Tambien se cambiaron validaciones para usar excepciones personalizadas en lugar de errores RPC genericos.

### 7. Verificacion local

1. Ejecutar:

```bash
npm run start:dev:ms-quality
```

2. Confirmar logs JSON en consola.

3. Abrir:

```text
http://localhost:9090/metrics
```

4. Debe devolver metricas Prometheus.
| analysis_type      | VARCHAR(50)  | Tipo de analisis                     |
| results            | JSONB        | Resultados estructurados             |
| comments           | TEXT         | Observaciones                        |
| decision           | VARCHAR(20)  | APPROVED / REJECTED                  |
| analyzed_at        | TIMESTAMP    | Fecha de registro del analisis       |

### quality_activity_logs

| Campo              | Tipo         | Descripcion                                     |
|--------------------|--------------|-------------------------------------------------|
| id                 | SERIAL PK    | Identificador de log                            |
| batch_reference_id | INTEGER FK   | Referencia opcional a lote (ON DELETE SET NULL) |
| action             | VARCHAR(100) | Accion ejecutada                                |
| previous_status    | VARCHAR(20)  | Estado previo                                   |
| new_status         | VARCHAR(20)  | Estado nuevo                                    |
| performed_by       | INTEGER      | Usuario que ejecuto la accion                   |
| comment            | TEXT         | Comentario opcional                             |
| details            | JSONB        | Metadata adicional                              |
| created_at         | TIMESTAMP    | Fecha de creacion del log                       |

---

## Base de datos

Este microservicio usa su propia base de datos PostgreSQL para Quality.
Ningun otro microservicio debe acceder directamente a estas tablas.

Tablas principales:
- `batch_references`
- `quality_analyses`
- `quality_activity_logs`

Indices relevantes:
- `idx_batch_references_status`
- `idx_batch_references_assigned_to`
- `idx_quality_activity_logs_batch_reference_id`
- `idx_quality_activity_logs_action`
- `idx_quality_activity_logs_created_at`

## ERD

![ERD](../../../docs/imgs/pharm_quality_db.png)