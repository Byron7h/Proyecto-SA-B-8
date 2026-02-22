# MS-PRODUCTION - PHARM USAC

Microservicio de **Gestión de Producción** del sistema PHARM-USAC. Forma parte de la arquitectura de microservicios y se comunica a través de **NATS** con el API Gateway.

## Responsabilidades

| Módulo | Perfil encargado | Descripción |
|--------|-----------------|-------------|
| Fórmulas | Supervisor de Producción | CRUD de fórmulas (soft delete) |
| Lotes | Asistente de Planta | Crear, modificar, eliminar y finalizar lotes |
| Órdenes | Supervisor de Producción | Iniciar y finalizar órdenes recibidas de Planificación |

## Estructura del proyecto

```
apps/ms-production/
└── src/
    ├── formulas/
    │   ├── entities/
    │   │   └── formula.entity.ts     # Tabla: formulas
    │   ├── dto/
    │   │   └── formula.dto.ts        # CreateFormulaDto, UpdateFormulaDto
    │   ├── formulas.controller.ts    # Escucha mensajes NATS
    │   ├── formulas.service.ts       # Lógica de negocio
    │   └── formulas.module.ts
    ├── lotes/
    │   ├── entities/
    │   │   └── lote.entity.ts        # Tabla: lotes
    │   ├── dto/
    │   │   └── lote.dto.ts           # CreateLoteDto, UpdateLoteDto, FinalizarLoteDto
    │   ├── lotes.controller.ts
    │   ├── lotes.service.ts
    │   └── lotes.module.ts
    ├── ordenes/
    │   ├── entities/
    │   │   └── orden.entity.ts       # Tabla: ordenes_produccion
    │   ├── ordenes.controller.ts
    │   ├── ordenes.service.ts
    │   └── ordenes.module.ts
    ├── app.module.ts                 # Módulo raíz + configuración TypeORM/Neon
    └── main.ts                      # Bootstrap del microservicio NATS
```
---
## Variables de entorno

El archivo `.env` va en la **raíz del monorepo** (`backend/.env`), no dentro de `apps/ms-production/`.

```env
# Connection string de Neon (PostgreSQL en la nube)
DATABASE_URL=postgresql://user:pass@ep-xxxx.us-east-2.aws.neon.tech/pharm_produccion?sslmode=require

# Servidor NATS
NATS_URL=nats://localhost:4222

# Entorno
NODE_ENV=development
```

> ¿Cómo obtener `DATABASE_URL`?  
> neon.tech → tu proyecto → Connection Details → Connection string

---

## Cómo correr el proyecto

### 1. Levantar NATS (requerido)

```bash
docker run -d --name nats-server -p 4222:4222 -p 8222:8222 nats
```

| Puerto | Uso |
|--------|-----|
| 4222 | Clientes (tu microservicio se conecta aquí) |
| 8222 | Monitor web — ve a http://localhost:8222 para ver conexiones |

### 2. Instalar dependencias (desde la raíz del monorepo)

```bash
cd backend/
npm install
```

### 3. Correr el microservicio

```bash
# Desarrollo con hot-reload
npm run start:dev ms-production

# Producción
npm run build ms-production
node dist/apps/ms-production/main
```

### 4. Verificar que conectó bien

Al iniciar deberías ver en consola:
```
Microservicio de Producción escuchando en NATS...
```

## Mensajes NATS (Contratos de API)

Este microservicio **no expone HTTP**. Toda comunicación es a través de NATS.  
El API Gateway es quien recibe HTTP y reenvía los mensajes al microservicio.

### Fórmulas

| Patrón (`cmd`) | Tipo | Payload | Respuesta |
|----------------|------|---------|-----------|
| `create_formula` | MessagePattern | `CreateFormulaDto` | `Formula` |
| `get_all_formulas` | MessagePattern | — | `Formula[]` |
| `get_active_formulas` | MessagePattern | — | `Formula[]` (solo Activas) |
| `get_formula` | MessagePattern | `{ id: number }` | `Formula` |
| `update_formula` | MessagePattern | `{ id, updateData: UpdateFormulaDto }` | `Formula` |
| `delete_formula` | MessagePattern | `{ id: number }` | `{ message: string }` |

**CreateFormulaDto:**
```typescript
{
  nombre: string;       // max 100 chars
  sigla: string;        // 2-20 chars, único. Ej: "AFC"
  compuestos: string[]; // array de ingredientes
  estado?: 'Activa' | 'Inactiva'; // default: 'Activa'
}
```

**UpdateFormulaDto:** todos los campos son opcionales.

---

### Lotes

| Patrón (`cmd`) | Tipo | Payload | Respuesta |
|----------------|------|---------|-----------|
| `create_lote` | MessagePattern | `CreateLoteDto` | `Lote` |
| `get_visible_lotes` | MessagePattern | — | `Lote[]` (Creado, Modificado, Rechazado) |
| `get_all_lotes` | MessagePattern | — | `Lote[]` (todos) |
| `get_lotes_by_estado` | MessagePattern | `{ estado: string }` | `Lote[]` |
| `get_lote` | MessagePattern | `{ id: number }` | `Lote` |
| `update_lote` | MessagePattern | `{ id, updateData: UpdateLoteDto }` | `Lote` |
| `finalizar_lote` | MessagePattern | `{ id, dto: FinalizarLoteDto }` | `Lote` |
| `delete_lote` | MessagePattern | `{ id: number }` | `{ message: string }` |

**CreateLoteDto:**
```typescript
{
  nombreProducto: string;
  fechaCaducidad: string;  // ISO: "2027-12-31"
  noOrden?: string;        // Ej: "PLN-01-2026"
  cantidad: number;        // entero positivo
  tipo: string;            // Ej: "Tableta", "Jarabe"
  formulaId: number;       // debe existir y estar Activa
}
```

**Correlativo generado automáticamente:** `SIGLA-ID-AÑO` → ejemplo: `AFC-01-2026`

**Estados del lote:**

```
Creado → Modificado → Finalizado → (Control de Calidad)
                 ↑
            Rechazado (viene de Control de Calidad)
```

> `get_visible_lotes` solo muestra: `Creado`, `Modificado`, `Rechazado`

---

### Órdenes de Producción

| Patrón | Tipo | Payload | Respuesta |
|--------|------|---------|-----------|
| `orden_enviada_a_produccion` | **EventPattern** | `{ noOrden, descripcion, productoAProducir, fechaLimite }` | void |
| `get_ordenes_produccion` | MessagePattern | — | `OrdenProduccion[]` |
| `iniciar_orden_produccion` | MessagePattern | `{ id: number }` | `OrdenProduccion` |
| `finalizar_orden_produccion` | MessagePattern | `{ id, noLote, comentario }` | `OrdenProduccion` |

**Estados de la orden:**
```
Para producir → Produciendo → Finalizada
                    ↓
                Caducada (automático por Cron job cada minuto)
```

> Las órdenes caducadas se resaltan en **rojo** en el frontend (lógica del cliente).  
> El Cron job marca automáticamente como `Caducada` toda orden cuya `fechaLimite` haya pasado.

---

## Entidades de Base de Datos

### `formulas`

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | SERIAL PK | Autoincremental |
| `nombre` | VARCHAR(100) | Nombre de la fórmula |
| `sigla` | VARCHAR(20) UNIQUE | Usada en el correlativo del lote |
| `compuestos` | JSONB | Array de ingredientes |
| `estado` | VARCHAR | `'Activa'` / `'Inactiva'` |
| `fechaCreacion` | TIMESTAMP | Automático al crear |

### `lotes`

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | SERIAL PK | Autoincremental |
| `correlativo` | VARCHAR UNIQUE | Formato: `SIGLA-ID-AÑO` |
| `nombreProducto` | VARCHAR(150) | |
| `fechaCreacion` | TIMESTAMP | Automático |
| `fechaCaducidad` | DATE | |
| `noOrden` | VARCHAR(50) | Referencia a planificación |
| `cantidad` | INTEGER | |
| `tipo` | VARCHAR(50) | Tableta, Jarabe, etc. |
| `estado` | VARCHAR | Creado / Modificado / Finalizado / Rechazado |
| `formula_id` | FK → formulas | |
| `comentario` | TEXT | Al finalizar o rechazar |

### `ordenes_produccion`

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `id` | SERIAL PK | |
| `noOrden` | VARCHAR UNIQUE | Formato: `PLN-ID-AÑO` |
| `descripcion` | TEXT | |
| `productoAProducir` | VARCHAR(150) | |
| `fechaCreacion` | TIMESTAMP | Automático |
| `fechaLimite` | TIMESTAMP | Si vence → estado `Caducada` |
| `estado` | VARCHAR | Para producir / Produciendo / Finalizada / Caducada |
| `noLote` | VARCHAR | Se llena al finalizar |
| `comentarioFinalizacion` | TEXT | |

---

## Reglas de negocio implementadas

- Las fórmulas **nunca se eliminan físicamente** — soft delete (estado → `Inactiva`)
- Al crear un lote, **no se pueden usar fórmulas inactivas**
- El correlativo del lote se genera automáticamente: `SIGLA-ID-AÑO`
- Al modificar un lote, su estado cambia automáticamente a `Modificado`
- `get_visible_lotes` solo muestra lotes en estado `Creado`, `Modificado` o `Rechazado`
- Las órdenes caducadas se marcan automáticamente cada minuto con un **Cron job**
- Una orden caducada **no aparece** en la lista de órdenes activas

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
