# Logging Estructurado + Kibana

---

## Índice

1. [Descripción General](#descripción-general)
2. [Microservicios Instrumentados](#microservicios-instrumentados)
3. [Stack Tecnológico](#stack-tecnológico)
4. [Implementación del Logging Estructurado](#implementación-del-logging-estructurado)
5. [Flujo de Observabilidad](#flujo-de-observabilidad)
6. [Configuración de Kibana](#configuración-de-kibana)
7. [Dashboard 1 — Visión General de Logs](#dashboard-1--visión-general-de-logs)
8. [Dashboard 2 — Análisis de Errores y Warnings](#dashboard-2--análisis-de-errores-y-warnings)
9. [Búsquedas Guardadas](#búsquedas-guardadas)
10. [Verificación del Sistema](#verificación-del-sistema)

---

## Descripción General

Esta documentación describe la implementación del logging estructurado con Winston en los microservicios NestJS y su visualización centralizada en Kibana dentro del stack ELK desplegado en Kubernetes.

El objetivo es que los microservicios emitan logs en formato JSON por stdout, Fluent Bit los capture y los reenvíe a Elasticsearch, donde quedan indexados bajo el patrón `pharm-logs-*` para su análisis en Kibana.

---

## Microservicios Instrumentados

Los dashboards y el flujo de observabilidad consideran los microservicios que ya generan logs estructurados en el proyecto.

| Microservicio   | Descripción               | Namespace    |
|-----------------|---------------------------|--------------|
| ms-inventory    | Inventario + E-commerce   | pharmapp-dev |
| ms-quality      | Control de calidad        | pharmapp-dev |
| ms-users        | Usuarios y autenticación  | pharmapp-dev |

---

## Stack Tecnológico

| Componente      | Rol                                               |
|-----------------|---------------------------------------------------|
| Winston         | Generación de logs estructurados en JSON          |
| nest-winston    | Integración de Winston como logger de NestJS      |
| Fluent Bit      | Captura de stdout del pod y envío a Elasticsearch |
| Elasticsearch   | Almacenamiento e indexación de logs               |
| Kibana          | Visualización y análisis de logs                  |

Instalación de dependencias base:

```bash
npm install winston nest-winston prom-client @willsoto/nestjs-prometheus
```

---

## Implementación del Logging Estructurado

### Formato estándar de log

Los logs se emiten como JSON estructurado para que Fluent Bit y Kibana puedan filtrar por `service`, `level`, `context`, `message` y `traceId`.

```json
{
  "timestamp": "2026-04-22T22:03:38.228Z",
  "level": "info",
  "service": "ms-inventory",
  "context": "NestFactory",
  "message": "Starting Nest application...",
  "traceId": null
}
```

### Campos del log

| Campo       | Tipo   | Descripción |
|-------------|--------|-------------|
| `timestamp` | string | Marca de tiempo ISO 8601 |
| `level`     | string | `info`, `warn`, `error` o `debug` |
| `service`   | string | Nombre del microservicio |
| `context`   | string | Clase o módulo que genera el log |
| `message`   | string | Descripción del evento |
| `traceId`   | string | Identificador de trazabilidad, o `null` si aún no se propaga |

### Configuración de Winston

La configuración mantiene dos salidas: stdout en JSON para Kubernetes y un archivo legible para desarrollo local.

```typescript
import * as winston from 'winston';

export const winstonConfig: winston.LoggerOptions = {
  level: process.env.LOG_LEVEL || 'info',
  defaultMeta: {
    service: 'ms-inventory',
    traceId: null,
  },
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json(),
      ),
    }),
    new winston.transports.File({
      filename: 'logs/app.log',
    }),
  ],
};
```

### Arranque híbrido de NestJS

El microservicio conserva NATS y expone HTTP en el puerto `9090` para `/metrics`.

```typescript
const app = await NestFactory.create(MsInventarioModule, {
  bodyParser: false,
  logger: WinstonModule.createLogger(winstonConfig),
});

app.connectMicroservice({
  transport: Transport.NATS,
  options: { servers: natsServers },
}, { inheritAppConfig: true });

await app.startAllMicroservices();
await app.listen(9090);
```

### Niveles de log

| Nivel   | Uso esperado |
|---------|--------------|
| `info`  | Operaciones completadas correctamente |
| `warn`  | Reglas de negocio o validaciones atendidas |
| `error` | Fallas inesperadas o de sistema |
| `debug` | Detalle técnico y stack trace para depuración |

### Ejemplo de logs reales

Estos ejemplos reflejan el formato que ya aparece en el cluster:

```json
{"context":"MsInventarioController","level":"info","message":"Solicitud recibida: inventario.carrito.obtener","service":"ms-inventory","timestamp":"2026-04-22T22:19:20.367Z","traceId":null}
{"context":"CarritoService","level":"info","message":"Carrito consultado para cliente 27","service":"ms-inventory","timestamp":"2026-04-22T22:19:21.407Z","traceId":null}
{"context":"GlobalExceptionFilter","level":"error","message":"Error inesperado: uri=inventario.carrito.agregarItem, Message: null value in column \"carrito_id\" of relation \"carrito_items\" violates not-null constraint","service":"ms-inventory","timestamp":"2026-04-22T22:19:28.041Z","traceId":null}
```

---

## Flujo de Observabilidad

```text
ms-inventory / ms-quality / ms-production / ms-users
  └── Winston → stdout (JSON puro)
        └── Fluent Bit DaemonSet
              └── Elasticsearch (índices pharm-logs-YYYY.MM.DD)
                    └── Kibana (visualización y análisis)
```

Los índices diarios quedan en Elasticsearch con nombres del tipo `pharm-logs-2026.04.22`.

---

## Configuración de Kibana

### Prerrequisitos

El stack de observabilidad debe tener Elasticsearch y Kibana desplegados en el namespace `observability`, y Fluent Bit debe estar reenviando los logs estructurados.

### Crear Data View

1. Ir a **Stack Management** → **Data Views**.
2. Clic en **Create data view**.
3. Usar el patrón `pharm-logs-*`.
4. Seleccionar `@timestamp` como campo de tiempo.
5. Guardar el Data View.

---

## Dashboard 1 — Visión General de Logs

Este dashboard ofrece una vista ejecutiva del comportamiento de todos los microservicios,
mostrando volumen total, distribución por nivel y actividad en el tiempo.

### Estructura del dashboard

```text
┌──────────┬──────────┬──────────┬──────────┐
│  Total   │   Info   │  Warning │  Error   │
└──────────┴──────────┴──────────┴──────────┘
┌─────────────────────┬──────────────────────┐
│ Volumen por servicio│ Logs en el tiempo    │
└─────────────────────┴──────────────────────┘
┌──────────────┬──────────────┬──────────────┐
│ ms-inventory │ ms-users     │ ms-quality   │
└──────────────┴──────────────┴──────────────┘
┌──────────────────────────────────────────────┐
│ Tabla de logs recientes                      │
└──────────────────────────────────────────────┘
```

### Fila 1 — KPIs

| Visualización | Tipo   | Filtro KQL             |
|---------------|--------|------------------------|
| Total Logs    | Metric | _(sin filtro)_         |
| Info          | Metric | `level : "info"`       |
| Warnings   | Metric | `level : "warn"`       |
| Errores    | Metric | `level : "error"`      |

![image](imgs/kpis.png)



### Fila 2 — Volumen y actividad

**Volumen de logs por microservicio (Bar vertical stacked):**
- Eje X: `service.keyword`
- Break down by: `level.keyword`

**Logs en el tiempo (Line chart):**
- Eje X: `@timestamp` (Date histogram)
- Break down by: `service.keyword`


![image](imgs/kibana1_ms.png)

### Fila 3 — Distribución por nivel por microservicio

Tres donuts individuales, uno por microservicio, mostrando el porcentaje de `info`, `warn` y `error`.

| Donut          | Filtro KQL                    |
|----------------|-------------------------------|
| ms-inventory   | `service : "ms-inventory"`    |
| ms-users       | `service : "ms-users"`        |
| ms-quality     | `service : "ms-quality"`      |

![image](imgs/kibana1_levels.png)

### Fila 4 — Tabla de logs recientes

Tabla con logs individuales, columnas: `@timestamp`, `service`, `level`, `context`, `message`.

![image](imgs/kibana1_logs.png)

---

## Dashboard 2 — Análisis de Errores y Warnings

Este dashboard se enfoca exclusivamente en eventos de nivel `error` y `warn`,
permitiendo diagnóstico operativo por microservicio.

### Estructura del dashboard

```text
┌────────────┬────────────┬────────────┐
│ Total E+W  │ Errores    │ Warnings   │
└────────────┴────────────┴────────────┘
┌──────────────────────┬───────────────────────┐
│ Barras E+W por svc   │ Line chart general    │
└──────────────────────┴───────────────────────┘
┌──────────────┬────────────────────────────────┐
│ Donut svc    │ Línea por servicio             │
└──────────────┴────────────────────────────────┘
┌──────────────────────────────────────────────────┐
│ Tabla de errores y warnings                      │
└──────────────────────────────────────────────────┘
```

### Fila 1 — KPIs de errores

| Visualización    | Tipo   | Filtro KQL                             |
|------------------|--------|----------------------------------------|
| Total E + W      | Metric | `level : "error" or level : "warn"`    |
| Errores      | Metric | `level : "error"`                      |
| Warnings     | Metric | `level : "warn"`                       |

![image](imgs/kibana2_kpis.png)


### Fila 2 — Vista general de errores

**Barras horizontales stacked por microservicio:**
- Eje X: `Count`
- Eje Y: `service.keyword`
- Break down by: `level.keyword`
- Filtro: `level : "error" or level : "warn"`

**Line chart general en el tiempo:**
- Eje X: `@timestamp`
- Break down by: `service.keyword`
- Filtro: `level : "error" or level : "warn"`

![image](imgs/kibana2_ms.png)


### Filas 3, 4 y 5 — Análisis por microservicio

Cada fila contiene un donut + line chart para un microservicio específico.

| Fila | Microservicio  | Filtro KQL                                                          |
|------|----------------|----------------------------------------------------------------------|
| 3    | ms-inventory   | `service : "ms-inventory" and (level : "error" or level : "warn")`  |
| 4    | ms-quality     | `service : "ms-quality" and (level : "error" or level : "warn")`    |
| 5    | ms-users       | `service : "ms-users" and (level : "error" or level : "warn")`      |

![image](imgs/kibana2_inventory.png)
![image](imgs/kibana2_quality.png)
![image](imgs/kibana2_users.png)


### Fila 6 — Tabla detallada

Misma estructura que el Dashboard 1 pero con filtro: `level : "error" or level : "warn"`.

![image](imgs/kibana2_logs.png)

---

## Verificación del Sistema

### Verificar formato local

Al ejecutar el servicio localmente, stdout debe verse en JSON puro y no en formato por defecto de Nest.

```json
{"context":"MsInventarioController","level":"info","message":"Solicitud completada exitosamente: inventario.carrito.obtener","service":"ms-inventory","timestamp":"2026-04-22T22:20:16.221Z","traceId":null}
{"context":"MsInventarioController","level":"info","message":"Solicitud completada exitosamente: inventario.carrito.actualizarItem","service":"ms-inventory","timestamp":"2026-04-22T22:20:16.399Z","traceId":null}
{"context":"MsInventarioController","level":"info","message":"Solicitud recibida: inventario.carrito.actualizarItem","service":"ms-inventory","timestamp":"2026-04-22T22:20:16.484Z","traceId":null}
{"context":"CarritoService","level":"info","message":"Carrito consultado para cliente 27","service":"ms-inventory","timestamp":"2026-04-22T22:20:16.512Z","traceId":null}
{"context":"MsInventarioController","level":"info","message":"Solicitud completada exitosamente: inventario.carrito.obtener","service":"ms-inventory","timestamp":"2026-04-22T22:20:16.513Z","traceId":null}
{"context":"MsInventarioController","level":"info","message":"Solicitud recibida: inventario.carrito.obtener","service":"ms-inventory","timestamp":"2026-04-22T22:20:16.670Z","traceId":null}
{"context":"CarritoService","level":"info","message":"Item 58 actualizado en carrito de cliente 27","service":"ms-inventory","timestamp":"2026-04-22T22:20:16.705Z","traceId":null}
{"context":"CarritoService","level":"info","message":"Carrito consultado para cliente 27","service":"ms-inventory","timestamp":"2026-04-22T22:20:16.795Z","traceId":null}

```
### Verificar `/metrics`

```bash
kubectl port-forward svc/ms-inventory-metrics 9090:9090 -n pharmapp-dev
```

Luego abrir `http://localhost:9090/metrics` y confirmar que Prometheus expone métricas en texto plano.

### Verificar en Kibana

1. Abrir Kibana.
2. Entrar a **Discover**.
3. Seleccionar `pharm-logs-*`.
4. Filtrar por `service : "ms-inventory"`.
5. Confirmar que aparecen logs estructurados con `timestamp`, `level`, `service`, `context` y `message`.

---

## Conexión al cluster GKE

```bash
gcloud container clusters get-credentials pharm-g8-cluster \
  --zone us-central1-a \
  --project sa-g8-490906
```

