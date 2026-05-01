# MS-INVENTORY - PHARM USAC

Microservicio de Gestión de Inventario y Distribución.  
Recibe lotes liberados por **ms-quality**, administra el stock y gestiona pedidos de distribución a clientes.  
Comunicación exclusiva vía **NATS**.

---

## Responsabilidades

| Funcionalidad              | Descripción                                                              |
|----------------------------|--------------------------------------------------------------------------|
| Recibir lotes              | Escucha evento de ms-quality y registra el lote como `Disponible`        |
| Trasladar a inventario     | Mueve lotes de `Disponible` → `Inventariado` (stock activo)             |
| Consultar stock            | Listar inventario completo y filtrar productos con bajo stock (≤ 100)    |
| Notificar bajo stock       | Envía email vía ms-notifications cuando un producto está bajo en stock   |
| Pedidos de distribución    | Crear, enviar y finalizar pedidos con numeración `VTN-{N}-{AÑO}`        |
| Cron de vencimiento        | Job diario a medianoche: marca como `Vencido` los lotes expirados        |
| Logs de auditoría          | Registra cada acción con entidad, estado anterior/nuevo y usuario        |

### Estados del inventario

```
Disponible ──→ Inventariado ──→ Agotado (cuando stock llega a 0)
     │
     └──→ Vencido  (automático, cron diario)
```

### Estados de un pedido

```
Pendiente ──→ En Tránsito ──→ Finalizado
```

---

## Estructura del proyecto

```
apps/ms-inventory/src/
├── main.ts                            # Bootstrap del microservicio NATS
├── ms-inventory.module.ts             # Módulo raíz: DB, TypeORM, Cron, client NATS
├── ms-inventory.controller.ts         # Controlador NATS (13 patterns)
├── ms-inventory.service.ts            # Stub (sin uso real)
├── database/
│   └── database.module.ts             # Conexión PostgreSQL (Neon) vía DATABASE_URL
├── domain/
│   ├── dto/
│   │   ├── crearInventario.dto.ts
│   │   ├── updateInventario.dto.ts    # PartialType del anterior
│   │   ├── crearPedido.dto.ts         # Incluye array de detalles
│   │   ├── crearDetallePedido.dto.ts
│   │   ├── updateEstadoPedido.dto.ts
│   │   └── crearLog.dto.ts
│   └── entitites/
│       ├── inventario.entity.ts       # Tabla inventarios
│       ├── estadoInventario.entity.ts # Catálogo de estados de inventario
│       ├── pedidoDistribucion.entity.ts
│       ├── estadoPedido.entity.ts     # Catálogo de estados de pedido
│       ├── detallePedido.entity.ts    # Líneas de un pedido
│       └── logInventario.entity.ts
└── services/
    ├── inventario.service.ts          # Lógica de lotes, stock y notificaciones
    ├── inventario-cron.service.ts     # Cron diario: marcar lotes vencidos
    ├── pedido.service.ts              # CRUD pedidos y descuento de stock
    └── logs.service.ts                # Registro y consulta de logs
```

---

## Endpoints HTTP (API Gateway → `/inventario`)

El gateway traduce peticiones HTTP a mensajes NATS.  
Los guards de roles están definidos pero **comentados** (pendiente integración auth).

### Lotes e Inventario

| Método  | Ruta                                 | Rol previsto            | Descripción                                 |
|---------|--------------------------------------|-------------------------|---------------------------------------------|
| `GET`   | `/inventario/lotes`                  | SUPERVISOR_INVENTARIO   | Lotes en estado `Disponible`                |
| `PATCH` | `/inventario/lotes/:id/trasladar`    | SUPERVISOR_INVENTARIO   | Disponible → Inventariado                   |
| `GET`   | `/inventario/stock`                  | SUPERVISOR, OPERADOR    | Todo el inventario (Inventariado + Agotado) |
| `GET`   | `/inventario/stock/bajo`             | SUPERVISOR, OPERADOR    | Productos con stock ≤ 100                   |
| `POST`  | `/inventario/:id/notificar`          | SUPERVISOR_INVENTARIO   | Enviar email de bajo stock                  |

### Pedidos de Distribución

| Método  | Ruta                                  | Rol previsto          | Descripción                       |
|---------|---------------------------------------|-----------------------|-----------------------------------|
| `POST`  | `/inventario/pedidos`                 | OPERADOR_INVENTARIO   | Crear pedido con líneas de detalle|
| `GET`   | `/inventario/pedidos`                 | SUPERVISOR, OPERADOR  | Listar todos los pedidos          |
| `GET`   | `/inventario/pedidos/:id`             | SUPERVISOR, OPERADOR  | Detalle de un pedido              |
| `PATCH` | `/inventario/pedidos/:id/enviar`      | OPERADOR_INVENTARIO   | Pendiente → En Tránsito           |
| `PATCH` | `/inventario/pedidos/:id/finalizar`   | OPERADOR_INVENTARIO   | En Tránsito → Finalizado          |

### Logs

| Método | Ruta                | Rol previsto | Descripción                              |
|--------|---------------------|--------------|------------------------------------------|
| `GET`  | `/inventario/logs`  | ADMIN        | Logs de auditoría (filtros opcionales)   |

---

## DTOs principales

El ingreso de lotes desde calidad ahora es por evento NATS (`inventory.batches.receive`), no por endpoint manual.

### CreatePedidoDto (crear pedido de distribución)

```typescript
{
  cliente_id: number;
  nombre_cliente: string;
  nit_cliente: string;
  direccion_entrega: string;
  detalles: [               // mínimo 1 línea
    {
      inventario_id: number;   // ID del producto en inventario
      cantidad: number;        // cantidad solicitada (min 1)
      precio_unitario: number; // precio por unidad
    }
  ]
}
```

### InventoryLogsQueryDto (filtrar logs)

```typescript
{
  usuarioId?: number;
  fechaInicio?: string;  // ISO date
  fechaFin?: string;     // ISO date
  accion?: string;       // ej: "CREAR_PEDIDO", "TRASLADAR"
}
```

---

## Eventos

### Escucha (desde ms-quality)

```typescript
// Subject: 'inventory.batches.receive'
// @EventPattern — fire-and-forget
{
  nombreProducto: string;
  tipoProducto: string;
  cantidad: number;
  unidad: string;
  numeroLote: string;
  fechaVencimiento: string;
  usuarioId: number;
}
```

El lote se registra automáticamente en estado `Disponible`.

### Emite (hacia ms-notifications)

```typescript
// Subject: 'notifications.email.send'
// Template: 'inventory.low-stock'
{
  to: string;          // email destino
  template: string;    // 'inventory.low-stock'
  context: {
    productName: string;
    currentStock: number;
    batchNumber: string;
  }
}
```

---

## Variables de entorno

En `backend/.env` (raíz del monorepo):

```env
DATABASE_URL=postgresql://user:pass@host/pharm_inventario?sslmode=require
NATS_URL=nats://localhost:4222
```

## Cómo correr

```bash
cd backend/
npm install
npm run start:dev:ms-inventory
```

Al iniciar se debe ver:
```
[Nest] LOG [NestMicroservice] Nest microservice successfully started
```

---

## Observabilidad Fase III

Esta seccion resume los cambios de logging estructurado y metricas que se agregaron para que
Fluent Bit pueda capturar logs en Kubernetes y Prometheus pueda scrapear el microservicio.

Estructura de implementacion (resumen):
- `src/main.ts`: arranque hibrido NATS + HTTP 9090
- `src/config/logger.config.ts`: Winston con JSON en stdout
- `src/ms-inventory.module.ts`: Prometheus en `/metrics`
- `src/exceptions/*` + `src/filters/global-exception.filter.ts`: manejo de errores por severidad
- `src/ms-inventory.controller.ts`: wrapper NATS (recibida/exito/error)
- `src/services/*.ts`: logs de operaciones exitosas

Guia detallada:
- [GUIA_IMPLEMENTACION_OBSERVABILIDAD.md](./GUIA_IMPLEMENTACION_OBSERVABILIDAD.md)

### 1. Arranque hibrido NATS + HTTP en puerto 9090

- Archivo: src/main.ts
- Antes: solo Nest microservice por NATS
- Ahora:
  - Nest app principal con Winston global
  - conexion NATS con app.connectMicroservice(...)
  - app.startAllMicroservices() + app.listen(9090)

Esto mantiene la mensajeria NATS y habilita HTTP para /metrics.

### 2. Logger separado en src/config/logger.config.ts

- Nivel minimo: process.env.LOG_LEVEL || 'info'
- Console transport: timestamp + json (JSON puro para stdout)
- File transport: formato legible en logs/app.log (uso local)

Campo service fijo en ms-inventory y traceId presente (puede ser null).

### 3. PrometheusModule en el modulo raiz

- Archivo: src/ms-inventory.module.ts
- Configuracion:

```ts
PrometheusModule.register({
  path: '/metrics',
  defaultMetrics: { enabled: true },
})
```

### 4. Excepciones personalizadas + filtro global

- src/exceptions/resource-not-found.exception.ts (404)
- src/exceptions/validation-failed.exception.ts (400)
- src/filters/global-exception.filter.ts

El filtro aplica criterios:
- warn para 404 y 400
- error para 500
- debug para stack trace (solo visible si LOG_LEVEL=debug)

### 5. Logs en handlers NATS

En src/ms-inventory.controller.ts se agrego un wrapper comun para cada pattern:
- info al recibir solicitud
- info al completar exitosamente
- error al fallar

### 6. Logs en servicios

En servicios de inventario, pedidos y carrito se agregaron logs info en operaciones exitosas
y se reemplazaron errores genericos por excepciones personalizadas para que el filtro global
registre el nivel correcto.

### 7. Verificacion rapida local

1. Ejecutar:

```bash
npm run start:dev:ms-inventory
```

2. Confirmar logs JSON en consola (sin formato [Nest] plano).

3. Abrir:

```text
http://localhost:9090/metrics
```

4. Debe responder texto en formato Prometheus.
