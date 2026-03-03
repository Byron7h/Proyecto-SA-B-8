# MS-PRODUCTION - PHARM USAC

Microservicio de Gestion de Produccion del sistema PHARM-USAC.
Se comunica a traves de NATS con el API Gateway y otros microservicios.
Base de datos propia en Neon (PostgreSQL).

---

## Responsabilidades

| Modulo   | Perfil encargado            | Descripcion                                  |
|----------|-----------------------------|----------------------------------------------|
| Formulas | Supervisor de Produccion    | CRUD de formulas (soft delete)               |
| Lotes    | Asistente de Planta         | Crear, modificar, eliminar y finalizar lotes |
| Ordenes  | Supervisor de Produccion    | Iniciar y finalizar ordenes de Planificacion |
| Logs     | Administrador               | Historial de acciones realizadas             |

---

## Estructura del proyecto

```
apps/ms-production/
└── src/
    ├── formulas/
    │   ├── entities/
    │   │   └── formula.entity.ts
    │   ├── dto/
    │   │   └── formula.dto.ts
    │   ├── formulas.controller.ts
    │   ├── formulas.service.ts
    │   └── formulas.module.ts
    ├── lotes/
    │   ├── entities/
    │   │   └── lote.entity.ts
    │   ├── dto/
    │   │   └── lote.dto.ts
    │   ├── lotes.controller.ts
    │   ├── lotes.service.ts
    │   └── lotes.module.ts
    ├── ordenes/
    │   ├── entities/
    │   │   └── orden.entity.ts
    │   ├── ordenes.controller.ts
    │   ├── ordenes.service.ts
    │   └── ordenes.module.ts
    ├── logs/
    │   ├── entities/
    │   │   └── log.entity.ts
    │   ├── logs.controller.ts
    │   ├── logs.service.ts
    │   └── logs.module.ts
    ├── app.module.ts
    └── main.ts
```

---

## Variables de entorno

El archivo `.env` va en la raiz del monorepo (`backend/.env`), no dentro de `apps/ms-production/`.

```env
DATABASE_URL=postgresql://user:pass@ep-xxxx.us-east-2.aws.neon.tech/pharm_produccion?sslmode=require
NATS_URL=nats://localhost:4222
NODE_ENV=development
```

Como obtener DATABASE_URL:
neon.tech -> tu proyecto -> Connection Details -> Connection string

---

## Como correr el proyecto

### 1. Levantar NATS

```bash
docker run -d --name nats-server -p 4222:4222 -p 8222:8222 nats
```

| Puerto | Uso                                          |
|--------|----------------------------------------------|
| 4222   | Clientes - el microservicio se conecta aqui  |
| 8222   | Monitor web -> http://localhost:8222          |

### 2. Instalar dependencias

```bash
cd backend/
npm install
```

### 3. Correr el microservicio

```bash
# Desarrollo con hot-reload
npm run start:dev ms-production

# Produccion
npm run build ms-production
node dist/apps/ms-production/main
```

### 4. Verificar que inicio correctamente

Al iniciar se debe ver en consola:
```
[Nest] LOG [NestMicroservice] Nest microservice successfully started
```

### 5. Correr el script de pruebas

Con NATS y ms-production ya corriendo, desde la raiz del monorepo:

```bash
node test-ms-production.js
```

---

## Mensajes NATS - Contratos de API

Este microservicio no expone HTTP. Toda comunicacion es via NATS.
El API Gateway recibe HTTP del frontend y reenvía los mensajes al microservicio.

Formato interno de NestJS con NATS:
- Subject: pattern serializado como JSON -> `{"cmd":"create_formula"}`
- Body: `{ pattern: { cmd }, data: payload, id: "uuid" }`

---

### Formulas

| Pattern (cmd)       | Tipo           | Payload                          | Respuesta        |
|---------------------|----------------|----------------------------------|------------------|
| create_formula      | MessagePattern | CreateFormulaDto                 | Formula          |
| get_all_formulas    | MessagePattern | -                                | Formula[]        |
| get_active_formulas | MessagePattern | -                                | Formula[]        |
| get_formula         | MessagePattern | { id: number }                   | Formula          |
| update_formula      | MessagePattern | { id, updateData, usuarioId? }   | Formula          |
| delete_formula      | MessagePattern | { id: number, usuarioId? }       | { message }      |

**CreateFormulaDto**
```typescript
{
  nombre: string;        // max 100 caracteres
  sigla: string;         // 2-20 caracteres, unico. Ejemplo: "AFC"
  compuestos: string[];  // array de ingredientes
  estado?: 'Activa' | 'Inactiva'; // default: 'Activa'
  usuarioId?: number;    // ID del usuario, viene del JWT en el Gateway
}
```

**UpdateFormulaDto**: todos los campos son opcionales.

Reglas de negocio:
- Las formulas nunca se eliminan fisicamente. `delete_formula` cambia el estado a `Inactiva`.
- `get_active_formulas` retorna solo formulas con estado `Activa`. Lo usa el modulo de lotes.
- No se permiten dos formulas con la misma sigla.

---

### Lotes

| Pattern (cmd)       | Tipo           | Payload                          | Respuesta        |
|---------------------|----------------|----------------------------------|------------------|
| create_lote         | MessagePattern | CreateLoteDto                    | Lote             |
| get_visible_lotes   | MessagePattern | -                                | Lote[]           |
| get_all_lotes       | MessagePattern | -                                | Lote[]           |
| get_lotes_by_estado | MessagePattern | { estado: string }               | Lote[]           |
| get_lote            | MessagePattern | { id: number }                   | Lote             |
| update_lote         | MessagePattern | { id, updateData, usuarioId? }   | Lote             |
| finalizar_lote      | MessagePattern | { id, dto, usuarioId? }          | Lote             |
| delete_lote         | MessagePattern | { id: number, usuarioId? }       | { message }      |

**CreateLoteDto**
```typescript
{
  nombreProducto: string;
  fechaCaducidad: string;  // formato ISO: "2027-12-31"
  noOrden?: string;        // ejemplo: "PLN-01-2026"
  cantidad: number;        // entero positivo
  tipo: string;            // ejemplo: "Tableta", "Jarabe", "Capsula"
  formulaId: number;       // debe existir y estar Activa
  usuarioId?: number;
}
```

**FinalizarLoteDto**
```typescript
{
  comentario?: string;
  unidad?: string; // requerido por inventario (ej: "unidad", "caja", "blister")
}
```

Correlativo generado automaticamente al crear: `SIGLA-ID-ANNO`
Ejemplo: `PCT-01-2026`

Estados del lote:
```
Creado -> Modificado -> Finalizado -> (ms-quality lo recibe via evento)
             ^
         Rechazado  (viene de ms-quality si no aprueba el analisis)
```

Reglas de negocio:
- `get_visible_lotes` muestra solo estados: `Creado`, `Modificado`, `Rechazado`.
- Al modificar un lote su estado cambia automaticamente a `Modificado`.
- Al finalizar se emite el evento `lote_finalizado` hacia ms-quality.
- No se puede crear un lote usando una formula `Inactiva`.
- Los lotes se eliminan fisicamente (a diferencia de formulas).

Evento emitido al finalizar un lote:
```typescript
// Subject: 'lote_finalizado'
// ms-quality escucha con @EventPattern('lote_finalizado')
// y puede reenviar este mismo payload a @EventPattern('inventory.batches.receive')
{
  nombreProducto: string;   // nombre_producto
  tipoProducto: string;     // tipo_producto
  cantidad: number;         // cantidad
  unidad: string;           // unidad
  numeroLote: string;       // numero_lote (correlativo)
  fechaVencimiento: string; // fecha_vencimiento (ISO string)
  usuarioId: number;        // creado_por
}
```

---

### Ordenes de Produccion

| Pattern                       | Tipo           | Payload                                          | Respuesta       |
|-------------------------------|----------------|--------------------------------------------------|-----------------|
| orden_enviada_a_produccion    | EventPattern   | { noOrden, descripcion, productoAProducir, fechaLimite } | void  |
| get_ordenes_produccion        | MessagePattern | -                                                | OrdenProduccion[] |
| iniciar_orden_produccion      | MessagePattern | { id, usuarioId? }                               | OrdenProduccion |
| finalizar_orden_produccion    | MessagePattern | { id, noLote, comentario, usuarioId? }           | OrdenProduccion |

Estados de la orden:
```
Para producir -> Produciendo -> Finalizada
     |
     -> Caducada  (automatico, Cron job cada minuto)
```

Reglas de negocio:
- Las ordenes llegan desde ms-planning via el evento `orden_enviada_a_produccion`.
- Un Cron job revisa cada minuto si alguna orden vencio su `fechaLimite` y la marca `Caducada`.
- Las ordenes `Caducada` no aparecen en `get_ordenes_produccion`.
- La recepcion de ordenes es idempotente: si llega la misma orden dos veces, no se duplica.

---

### Logs de Actividad

| Pattern (cmd)        | Tipo           | Payload              | Respuesta  |
|----------------------|----------------|----------------------|------------|
| get_logs_produccion  | MessagePattern | -                    | Log[]      |
| get_logs_by_modulo   | MessagePattern | { modulo: string }   | Log[]      |

Valores validos para `modulo`: `FORMULAS`, `LOTES`, `ORDENES`

Acciones registradas automaticamente:

| Modulo   | Accion           | Cuando se registra                        |
|----------|------------------|-------------------------------------------|
| FORMULAS | CREAR_FORMULA    | Al crear una formula                      |
| FORMULAS | MODIFICAR_FORMULA| Al modificar una formula                  |
| FORMULAS | ELIMINAR_FORMULA | Al desactivar una formula (soft delete)   |
| LOTES    | CREAR_LOTE       | Al crear un lote                          |
| LOTES    | MODIFICAR_LOTE   | Al modificar un lote                      |
| LOTES    | FINALIZAR_LOTE   | Al finalizar un lote                      |
| LOTES    | ELIMINAR_LOTE    | Al eliminar un lote                       |
| ORDENES  | INICIAR_ORDEN    | Al iniciar una orden de produccion        |
| ORDENES  | FINALIZAR_ORDEN  | Al finalizar una orden de produccion      |

---

## Entidades de Base de Datos

### formulas

| Campo        | Tipo          | Descripcion                              |
|--------------|---------------|------------------------------------------|
| id           | SERIAL PK     | Autoincremental                          |
| nombre       | VARCHAR(100)  | Nombre de la formula                     |
| sigla        | VARCHAR(20)   | Unica. Usada en el correlativo del lote  |
| compuestos   | JSONB         | Array de ingredientes                    |
| estado       | VARCHAR       | 'Activa' / 'Inactiva'                    |
| fechaCreacion| TIMESTAMP     | Se llena automaticamente al crear        |

### lotes

| Campo          | Tipo         | Descripcion                                      |
|----------------|--------------|--------------------------------------------------|
| id             | SERIAL PK    | Autoincremental                                  |
| correlativo    | VARCHAR      | Unico. Formato: SIGLA-ID-ANNO. Ej: PCT-01-2026   |
| nombreProducto | VARCHAR(150) |                                                  |
| fechaCreacion  | TIMESTAMP    | Se llena automaticamente al crear                |
| fechaCaducidad | DATE         |                                                  |
| noOrden        | VARCHAR(50)  | Referencia a planificacion. Ej: PLN-01-2026      |
| cantidad       | INTEGER      |                                                  |
| tipo           | VARCHAR(50)  | Tableta, Jarabe, Capsula, etc.                   |
| estado         | VARCHAR      | Creado / Modificado / Finalizado / Rechazado     |
| formula_id     | FK           | Referencia a la tabla formulas                   |
| comentario     | TEXT         | Al finalizar o cuando Control de Calidad rechaza |

### ordenes_produccion

| Campo                  | Tipo         | Descripcion                                       |
|------------------------|--------------|---------------------------------------------------|
| id                     | SERIAL PK    |                                                   |
| noOrden                | VARCHAR      | Unico. Formato: PLN-ID-ANNO. Ej: PLN-01-2026      |
| descripcion            | TEXT         |                                                   |
| productoAProducir      | VARCHAR(150) |                                                   |
| fechaCreacion          | TIMESTAMP    | Se llena automaticamente al crear                 |
| fechaLimite            | TIMESTAMP    | Si vence, el estado pasa a Caducada               |
| estado                 | VARCHAR      | Para producir / Produciendo / Finalizada / Caducada |
| noLote                 | VARCHAR      | Se llena al finalizar la orden                    |
| comentarioFinalizacion | TEXT         |                                                   |

### logs_produccion

| Campo         | Tipo          | Descripcion                                        |
|---------------|---------------|----------------------------------------------------|
| id            | SERIAL PK     |                                                    |
| usuarioId     | INTEGER       | ID del usuario que realizo la accion               |
| usuarioNombre | VARCHAR       | Nombre del usuario                                 |
| modulo        | VARCHAR       | FORMULAS / LOTES / ORDENES                         |
| accion        | VARCHAR       | Ej: CREAR_FORMULA, FINALIZAR_LOTE                  |
| descripcion   | TEXT          | Descripcion legible de la accion                   |
| metadata      | JSONB         | Datos adicionales: ID del recurso, cambios, etc.   |
| fechaAccion   | TIMESTAMP     | Se llena automaticamente al crear                  |

---

## Base de datos

Este microservicio usa su **propia base de datos PostgreSQL alojada en NEON** (`pharm_produccion`). Ningún otro microservicio accede directamente a ella. 

### Tablas
- `formulas` - Fórmulas farmacéuticas
- `lotes` - Lotes de producción
- `ordenes_produccion` - Órdenes recibidas de Planificación

```sql
-- Fórmulas farmacéuticas
CREATE TABLE formulas (
    id SERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    code VARCHAR(10) UNIQUE NOT NULL,
    compounds JSONB NOT NULL,
    status VARCHAR(20) DEFAULT 'ACTIVE',
    created_by INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Órdenes de producción
CREATE TABLE production_orders (
    id SERIAL PRIMARY KEY,
    order_number VARCHAR(50) UNIQUE NOT NULL,
    description TEXT,
    product_name VARCHAR(200) NOT NULL,
    formula_id INTEGER REFERENCES formulas(id),
    status VARCHAR(20) DEFAULT 'RECEIVED',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    started_at TIMESTAMP,
    finished_at TIMESTAMP,
    expires_at TIMESTAMP,
    notes TEXT
);

-- Lotes
CREATE TABLE batches (
    id SERIAL PRIMARY KEY,
    batch_number VARCHAR(50) UNIQUE NOT NULL,
    production_order_id INTEGER REFERENCES production_orders(id),
    formula_id INTEGER REFERENCES formulas(id),
    product_name VARCHAR(200) NOT NULL,
    quantity INTEGER NOT NULL,
    unit VARCHAR(20) NOT NULL,
    batch_type VARCHAR(50),
    status VARCHAR(20) DEFAULT 'CREATED',
    expiration_date DATE NOT NULL,
    created_by INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    finished_at TIMESTAMP,
    notes TEXT
);

CREATE INDEX idx_batches_status ON batches(status);
CREATE INDEX idx_production_orders_status ON production_orders(status);
```
