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
| `POST`  | `/inventario/trasladar`              | SUPERVISOR_INVENTARIO   | Ingreso manual de lote desde calidad        |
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

### TrasladarInventarioDto (ingreso de lote)

```typescript
{
  nombreProducto: string;    // nombre del producto
  tipoProducto?: string;     // ej: "Tableta", "Jarabe"
  cantidad: number;          // cantidad recibida
  unidad?: string;           // ej: "unidad", "caja", "blister"
  numeroLote: string;        // correlativo del lote (ej: "PCT-01-2026")
  fechaVencimiento: string;  // formato ISO "2027-12-31"
}
```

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
npm run start:dev ms-inventory
```

Al iniciar se debe ver:
```
[Nest] LOG [NestMicroservice] Nest microservice successfully started
```
