# Fase III — Persona 3: Logging estructurado + Kibana
## PHARM-USAC.SA | Software Avanzado Sección B, USAC

Este módulo implementa el logging estructurado con Winston en los microservicios NestJS
y la configuración de Kibana para visualización centralizada de logs.

---

## Microservicios instrumentados

| Microservicio   | Descripción                    |
|-----------------|--------------------------------|
| ms-inventory    | Inventario + E-commerce        |
| ms-quality      | Control de calidad             |
| ms-production   | Producción                     |

---

## Dependencias instaladas

```bash
npm install winston nest-winston prom-client @willsoto/nestjs-prometheus
```

---

## Cambios realizados por microservicio

### 1. `src/config/logger.config.ts` (nuevo)

Archivo de configuración separada de Winston, siguiendo el patrón del auxiliar del curso.

```typescript
import * as winston from 'winston';

export const winstonConfig: winston.LoggerOptions = {
  // Nivel mínimo visible. 'info' oculta debug en producción.
  // Para ver stack traces en desarrollo local, usar LOG_LEVEL=debug.
  level: process.env.LOG_LEVEL || 'info',

  format: winston.format.combine(
    winston.format.timestamp(),
    // JSON puro en Console: crítico para que Fluent Bit parsee los logs del pod.
    // No usar format.colorize() ni format.printf() aquí.
    winston.format.json()
  ),

  transports: [
    // Console → stdout → Fluent Bit lo captura en Kubernetes
    new winston.transports.Console(),

    // File → solo útil en desarrollo local, no aplica en K8s
    new winston.transports.File({ filename: 'logs/app.log' })
  ]
};
```

### 2. `main.ts` (modificado)

Agrega Winston como logger global y levanta HTTP en puerto 9090 junto al transporte NATS.
El puerto 9090 ya estaba declarado en los manifiestos de Kubernetes.

```typescript
import { NestFactory } from '@nestjs/core';
import { Transport } from '@nestjs/microservices';
import { AppModule } from './app.module';
import { WinstonModule } from 'nest-winston';
import { winstonConfig } from './config/logger.config';

async function bootstrap() {
  // Winston reemplaza el logger por defecto de NestJS.
  // Todos los logs del sistema también pasarán por Winston.
  const app = await NestFactory.create(AppModule, {
    logger: WinstonModule.createLogger(winstonConfig),
  });

  // Se conecta NATS sin modificar la configuración original del microservicio.
  app.connectMicroservice({
    transport: Transport.NATS,
    options: {
      servers: [process.env.NATS_URL],
    },
  });

  // Levanta NATS y HTTP simultáneamente.
  // HTTP en puerto 9090 expone /metrics para Prometheus.
  await app.startAllMicroservices();
  await app.listen(9090);
}
bootstrap();
```

### 3. `app.module.ts` (modificado)

Se agrega PrometheusModule para exponer el endpoint `/metrics` que Prometheus scrapea.

```typescript
import { Module } from '@nestjs/common';
import { PrometheusModule } from '@willsoto/nestjs-prometheus';

@Module({
  imports: [
    // Expone GET /metrics con métricas estándar de Node.js y NestJS.
    // Prometheus lo scrapea automáticamente vía ServiceMonitor configurado por Persona 1.
    PrometheusModule.register({
      path: '/metrics',
      defaultMetrics: { enabled: true },
    }),
    // ... resto de imports existentes sin modificar
  ],
})
export class AppModule {}
```

### 4. `src/exceptions/resource-not-found.exception.ts` (nuevo)

Excepción personalizada para recursos no encontrados (404).
Sigue el patrón ResourceNotFoundException que mostró el auxiliar en Spring Boot.

```typescript
import { NotFoundException } from '@nestjs/common';

export class ResourceNotFoundException extends NotFoundException {
  // Guarda el contexto del recurso para que el filtro global lo incluya en el log
  constructor(
    public readonly resourceName: string,
    public readonly fieldName: string,
    public readonly fieldValue: string | number
  ) {
    super(`${resourceName} no encontrado con ${fieldName}: ${fieldValue}`);
  }
}
```

**Uso en servicios:**
```typescript
const lote = await this.loteRepository.findById(id);
if (!lote) {
  // El filtro global captura esta excepción y hace el log warn correspondiente
  throw new ResourceNotFoundException('Lote', 'id', id);
}
```

### 5. `src/filters/global-exception.filter.ts` (nuevo)

Equivalente al `@RestControllerAdvice` de Spring Boot que mostró el auxiliar.
Captura todas las excepciones y las loggea con el nivel correcto antes de responder.

```typescript
import {
  ExceptionFilter, Catch, ArgumentsHost,
  HttpException, HttpStatus, Logger
} from '@nestjs/common';
import { ResourceNotFoundException } from '../exceptions/resource-not-found.exception';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const request = ctx.getRequest();
    const response = ctx.getResponse();
    const uri = request?.url || 'unknown';

    if (exception instanceof ResourceNotFoundException) {
      // warn para 404: equivale al log.warn del aux para "Recurso no encontrado"
      this.logger.warn(
        `Recurso no encontrado: url=${uri}, Message: ${exception.message}`
      );
      // debug para el stack trace: no visible en producción por políticas del entorno
      this.logger.debug(exception.message, exception.stack);

      response.status(HttpStatus.NOT_FOUND).json({
        status: HttpStatus.NOT_FOUND,
        title: 'Resource Not Found',
        detail: exception.message,
        instance: uri,
        timestamp: new Date().toISOString(),
        resource: exception.resourceName,
        field: exception.fieldName,
        value: exception.fieldValue,
      });

    } else if (exception instanceof HttpException) {
      const status = exception.getStatus();

      if (status >= 400 && status < 500) {
        // warn para errores de cliente (400, 401, 403, etc.)
        this.logger.warn(`Error de cliente ${status}: url=${uri}`);
      } else {
        // error para errores de servidor (500+)
        this.logger.error(`Error de servidor ${status}: url=${uri}`);
      }

      response.status(status).json({
        status,
        title: 'Request Error',
        detail: exception.message,
        instance: uri,
        timestamp: new Date().toISOString(),
      });

    } else {
      // error para errores inesperados: equivale al log.error del aux
      // "A ocurrido un error inesperado: uri=..."
      this.logger.error(
        `Error inesperado: uri=${uri}: ${
          exception instanceof Error ? exception.message : 'Unknown error'
        }`
      );
      // debug para el stack trace completo: solo visible en desarrollo
      if (exception instanceof Error) {
        this.logger.debug(exception.message, exception.stack);
      }

      response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
        status: HttpStatus.INTERNAL_SERVER_ERROR,
        title: 'Internal Server Error',
        detail: 'Ha ocurrido un error inesperado',
        instance: uri,
        timestamp: new Date().toISOString(),
      });
    }
  }
}
```

### 6. Logs en servicios y handlers NATS

**En servicios** (basado en ProductServiceImp que mostró el auxiliar):

```typescript
@Injectable()
export class LoteService {
  private readonly logger = new Logger(LoteService.name);

  async createLote(dto: CreateLoteDto) {
    // ... lógica
    // info al completar: equivale a log.info("Producto {} guardado") del aux
    this.logger.log(`Lote ${lote.correlativo} creado`);
    return result;
  }

  async updateLote(id: string, dto: UpdateLoteDto) {
    // ... lógica (lanza ResourceNotFoundException si no existe)
    // info al completar: equivale a log.info("Producto {} actualizado") del aux
    this.logger.log(`Lote ${lote.correlativo} actualizado`);
    return result;
  }

  async deleteLote(id: string) {
    // ... lógica (lanza ResourceNotFoundException si no existe)
    // info al completar: equivale a log.info("Producto con el id: {} fue eliminado") del aux
    this.logger.log(`Lote con id ${id} eliminado`);
  }
}
```

**En handlers NATS:**

```typescript
@MessagePattern('lote.create')
async handleCreateLote(@Payload() data: CreateLoteDto) {
  // info al recibir la solicitud
  this.logger.log({
    level: 'info',
    message: 'Solicitud recibida: lote.create',
    service: 'ms-production',
    traceId: data.traceId || null,
  });

  try {
    const result = await this.loteService.createLote(data);

    // info al completar exitosamente
    this.logger.log({
      level: 'info',
      message: 'Solicitud completada exitosamente',
      service: 'ms-production',
      traceId: data.traceId || null,
    });

    return result;
  } catch (error) {
    // error al fallar
    this.logger.error({
      level: 'error',
      message: 'Error al procesar solicitud: lote.create',
      service: 'ms-production',
      traceId: data.traceId || null,
    });
    throw error;
  }
}
```

---

## Niveles de log implementados

| Nivel | Visible en prod | Cuándo usarlo                                      |
|-------|-----------------|----------------------------------------------------|
| info  | Sí              | Operación completada exitosamente                  |
| warn  | Sí              | Recurso no encontrado (404), validación fallida (400) |
| error | Sí              | Error inesperado, falla de sistema (500)           |
| debug | No              | Stack traces, detalles técnicos (solo en dev)      |

---

## Formato de log en stdout

Todos los logs siguen este formato JSON (necesario para que Fluent Bit los capture):

```json
{
  "timestamp": "2026-04-15T10:00:00.000Z",
  "level": "info",
  "service": "ms-inventory",
  "message": "Lote AFC-01-2026 trasladado a inventario",
  "traceId": null
}
```

---

## Flujo de observabilidad

```
ms-inventory / ms-quality / ms-production
  └── Winston → stdout (JSON puro)
        └── Fluent Bit DaemonSet (captura stdout del pod) ← Persona 1
              └── Elasticsearch (indexa los logs)         ← Persona 1
                    └── Kibana (visualización)            ← Persona 3
```

---

## Kibana — configuración

### Prerequisito
Persona 1 debe tener Elasticsearch levantado y Kibana desplegado en el namespace observability.

### Pasos
1. Ir a Management → Stack Management → Index Patterns
2. Crear index pattern: `pharm-logs-*`
3. Campo de tiempo: `@timestamp`

### Dashboards creados
- **Logs por microservicio** — agrupado por campo `service`
- **Logs de errores y warnings** — filtrado por `level: error` o `level: warn`
- **Actividad últimas 24 horas** — timeline con todos los niveles

### Búsquedas guardadas
- `service: ms-inventory`
- `service: ms-quality`
- `service: ms-production`
- `level: error`
- `level: warn`
- Búsqueda por `traceId`

---

## Verificación

### Verificar formato de logs (local)

Correr el microservicio localmente y revisar stdout:

```bash
# Correcto — JSON puro:
{"timestamp":"2026-04-15T10:00:00.000Z","level":"info","service":"ms-inventory","message":"..."}

# Incorrecto — hay que corregir si ves esto:
[Nest] 12345  - INFO [AppModule] Starting...
2026-04-15 [INFO]: mensaje
```

### Verificar /metrics (en cluster)

```bash
kubectl port-forward svc/ms-inventory-metrics 9090:9090 -n pharmapp-dev
# Abrir http://localhost:9090/metrics
# Debe aparecer texto con métricas en formato Prometheus
```

### Verificar logs en Kibana

1. Abrir Kibana (Persona 1 proporcionará la IP)
2. Ir a Discover
3. Seleccionar index pattern `pharm-logs-*`
4. Filtrar por `service: ms-inventory`
5. Deben aparecer logs reales con el formato estándar

---

## Conexión al cluster GKE

```bash
gcloud container clusters get-credentials pharm-g8-cluster \
  --zone us-central1-a \
  --project sa-g8-490906
```

---

## Autor
Persona 3 — Fase III, Proyecto PHARM-USAC.SA
Software Avanzado Sección B, Universidad San Carlos de Guatemala