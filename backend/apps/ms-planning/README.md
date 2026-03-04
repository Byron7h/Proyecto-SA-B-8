# MS-PLANNING - PHARM USAC

Microservicio de Planificación de Producción.  
Recibe órdenes del Jefe de Planificación, gestiona su ciclo de vida y las envía a **ms-production** cuando están listas.  
Comunicación exclusiva vía **NATS**.

---

## Responsabilidades

| Funcionalidad               | Descripción                                                        |
|-----------------------------|--------------------------------------------------------------------|
| Crear órdenes               | Genera órdenes con correlativo `PLN-{N}-{AÑO}`                    |
| Modificar órdenes           | Flujo en dos pasos: iniciar modificación → guardar cambios         |
| Enviar a producción         | Cambia estado a `para_producir` y emite evento a ms-production     |
| Eliminar órdenes            | Soft-delete (estado `eliminada`)                                   |
| Generar desde caducadas     | Crea una nueva orden a partir de una que ya venció                 |
| Cron de caducidad           | Job diario a medianoche: marca como `caducada` las órdenes vencidas |
| Logs de auditoría           | Registra cada acción con estado anterior, nuevo, usuario y fecha   |

### Estados de una orden

```
creada ──→ modificando ──→ creada (al guardar)
  │                           │
  └──→ para_producir ◄────────┘
  │
  └──→ eliminada
  └──→ caducada  (automático, cron diario)
```

---

## Estructura del proyecto

```
apps/ms-planning/src/
├── main.ts                          # Bootstrap del microservicio NATS
├── ms-planning.module.ts            # Módulo raíz: DB, TypeORM, Cron, client NATS
├── ms-planning.controller.ts        # Controlador NATS (12 message patterns)
├── ms-planning-log.service.ts       # Servicio auxiliar para registrar logs
├── config/
├── database/
│   └── database.module.ts           # Conexión PostgreSQL (Neon) vía DATABASE_URL
├── domain/
│   ├── constants/
│   │   └── estados.constants.ts     # Enum de estados: creada, modificando, etc.
│   ├── dto/
│   │   └── crearPlanificacion.dto.ts
│   └── entities/
│       ├── planificacion.entity.ts  # Tabla Planificaciones
│       ├── estado.entity.ts         # Tabla Estados (catálogo)
│       └── log_planificacion.entity.ts
└── services/
    ├── planning-command.service.ts  # Escritura: crear, modificar, enviar, eliminar
    ├── planning-query.service.ts    # Lectura: listar, filtrar, logs
    └── planning-cron.service.ts     # Cron diario: marcar órdenes caducadas
```

---

## Endpoints HTTP (API Gateway → `/planning`)

El gateway traduce peticiones HTTP a mensajes NATS hacia este microservicio.  
Los guards de roles están definidos pero **comentados** (pendiente integración auth).

### Escritura

| Método  | Ruta                                | Rol previsto            | Descripción                          |
|---------|-------------------------------------|-------------------------|--------------------------------------|
| `POST`  | `/planning`                         | JEFE_PLANIFICACION      | Crear orden de planificación         |
| `PATCH` | `/planning/:id/modificar`           | JEFE_PLANIFICACION      | Iniciar modificación de una orden    |
| `PATCH` | `/planning/:id/guardar`             | JEFE_PLANIFICACION      | Guardar los cambios de la orden      |
| `PATCH` | `/planning/:id/enviar-produccion`   | JEFE_PLANIFICACION      | Enviar orden a producción            |
| `PATCH` | `/planning/:id/eliminar`            | ASISTENTE_PRODUCCION    | Eliminar orden (soft-delete)         |
| `POST`  | `/planning/:id/generar-nueva`       | ASISTENTE_PRODUCCION    | Generar nueva orden desde una caducada |

### Lectura

| Método | Ruta                      | Rol previsto                                  | Descripción                 |
|--------|---------------------------|-----------------------------------------------|-----------------------------|
| `GET`  | `/planning/creadas`       | JEFE_PLANIFICACION, ASISTENTE_PRODUCCION      | Órdenes en estado `creada`  |
| `GET`  | `/planning/activas`       | JEFE_PLANIFICACION, ASISTENTE_PRODUCCION      | Órdenes `creada` + `modificando` |
| `GET`  | `/planning/en-produccion` | JEFE_PLANIFICACION, ASISTENTE_PRODUCCION      | Órdenes en `para_producir`  |
| `GET`  | `/planning/caducadas`     | ASISTENTE_PRODUCCION                          | Órdenes caducadas           |
| `GET`  | `/planning/:id`           | JEFE_PLANIFICACION, ASISTENTE_PRODUCCION      | Detalle de una orden por ID |
| `GET`  | `/planning/logs`          | ADMIN                                         | Logs de auditoría (filtros) |

---

## DTOs

### CreatePlanificacionDto (crear orden)

```typescript
{
  descripcion: string;       // texto libre
  producto: string;          // nombre del producto a producir
  cantidad: number;          // cantidad requerida (min 1)
  fecha_vencimiento: string; // fecha límite, formato ISO "2026-12-31"
}
```

### UpdatePlanificacionDto (guardar modificación)

Todos los campos son **opcionales**: `descripcion?`, `producto?`, `cantidad?`, `fecha_vencimiento?`.

### PlanningLogsQueryDto (filtrar logs)

```typescript
{
  usuario?: number;       // ID del usuario
  fechaInicio?: string;   // ISO date
  fechaFin?: string;      // ISO date
  accion?: string;        // ej: "CREAR", "ENVIAR_PRODUCCION"
}
```

---

## Evento emitido

Al enviar una orden a producción, se emite vía NATS (fire-and-forget):

```typescript
// Subject: 'orden_enviada_a_produccion'
// ms-production escucha con @EventPattern('orden_enviada_a_produccion')
{
  noOrden: string;           // numero_orden (ej: "PLN-01-2026")
  descripcion: string;
  productoAProducir: string; // nombre del producto
  fechaLimite: string;       // fecha límite en ISO
}
```

---

## Variables de entorno

En `backend/.env` (raíz del monorepo):

```env
DATABASE_URL=postgresql://user:pass@host/pharm_planificacion?sslmode=require
NATS_URL=nats://localhost:4222
```

## Cómo correr

```bash
cd backend/
npm install
npm run start:dev ms-planning
```

Al iniciar se debe ver:
```
[Nest] LOG [NestMicroservice] Nest microservice successfully started
```
