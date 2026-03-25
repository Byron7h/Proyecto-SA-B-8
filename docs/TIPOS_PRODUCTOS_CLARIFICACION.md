# Clarificación: Tipos de Productos en Base de Datos

## Resumen
Los **tipos de producto utilizados en production e inventory SON los mismos**. Existe un estándar unificado de 8 tipos que se utiliza en ambos módulos.

---

## Los 8 Tipos Estándar

| Tipo | Descripción |
|------|-------------|
| **TABLETA** | Medicamentos en forma de tableta/pastilla |
| **CAPSULA** | Medicamentos en cápsula blanda o dura |
| **JARABE** | Medicamentos líquidos (soluciones bebibles) |
| **INYECTABLE** | Medicamentos para inyección intramuscular, subcutánea, IV |
| **CREMA** | Medicamentos tópicos en forma de crema o ungüento |
| **SOLUCION** | Soluciones para vía oral u otras aplicaciones |
| **GEL** | Medicamentos en formato gel |
| **OTRO** | Cualquier otro tipo no especificado |

---

## Dónde están definidos los tipos

### 1. **Ms-Production** (backend/apps/ms-production/src/lotes/lotes.service.ts)
- Los tipos se **normalizan** al crear un lote usando la función `normalizarTipoProducto()`
- Esta normalización convierte variantes (TABLETAS → TABLETA, CAPSULAS → CAPSULA, etc.) al formato estándar
- El tipo se almacena en la columna `batch_type` de la tabla `batches`

```typescript
const alias: Record<string, string> = {
  TABLETAS: 'TABLETA',
  CAPSULAS: 'CAPSULA',
  CREMAS: 'CREMA',
  JARABES: 'JARABE',
  INYECTABLES: 'INYECTABLE',
  SOLUCIONES: 'SOLUCION',
  GELES: 'GEL',
};
```

### 2. **Ms-Inventory** (backend/apps/ms-inventory)
- Los tipos están en una tabla separada: `tipos_producto`
- Tabla estructura:
  - `id` (INT) - ID único
  - `codigo` (VARCHAR 30) - Código único del tipo (ej: TABLETA)
  - `nombre` (VARCHAR 100) - Nombre legible (ej: "Tableta")
  - `icono` (VARCHAR 20) - Emoji o referencia para UI
  - `activo` (BOOLEAN) - Indica si está en uso

- Los inventarios se relacionan a esta tabla mediante `tipo_producto_id`
- Normalizaciones similares se aplican si hay variantes (ANALGESICO → TABLETA, etc.)

### 3. **Tabla en Database**
```sql
CREATE TABLE tipos_producto (
    id SERIAL PRIMARY KEY,
    codigo VARCHAR(30) UNIQUE NOT NULL,      -- TABLETA, CAPSULA, etc.
    nombre VARCHAR(100) UNIQUE NOT NULL,     -- "Tableta", "Cápsula", etc.
    icono VARCHAR(20) NOT NULL,              -- Emoji o nombre
    activo BOOLEAN DEFAULT true,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

## Flujo de Datos - Cómo los tipos viajan por el sistema

```
Ms-Planning (crear orden)
    ↓
    └─ Especifica tipo_producto → Se normaliza a estándar (ej: TABLETAS → TABLETA)
    
Ms-Production (crear lote)
    ↓
    └─ Recibe orden con tipo normalizado → batch_type = TABLETA
    └─ Emite evento "production.batches.finalized" con productType: 'TABLETA'
    
Ms-Quality (procesar lote)
    ↓
    └─ Recibe evento con productType: 'TABLETA'
    └─ Emite evento "inventory.batches.receive" con productType: 'TABLETA'
    
Ms-Inventory (recibir lote)
    ↓
    └─ Busca tipo_producto en tabla tipos_producto con codigo = 'TABLETA'
    └─ Obtiene tipo_producto_id
    └─ Crea registro en inventarios con tipo_producto_id
    
E-commerce (catálogo)
    ↓
    └─ Consulta inventarios con JOIN a tipos_producto
    └─ Muestra nombre legible: "Tableta" + emoji asignado
```

---

## ¿Necesito cambiar algo en las bases de datos?

### ❌ NO necesitas cambiar nada HASTA AHORA porque:
1. **Los tipos ya están unificados** en production (8 tipos estándar)
2. **La tabla tipos_producto en inventory** ya existe con los mismos 8 tipos
3. **El mapeo funciona** a través de los códigos estándar

### ✅ Solo necesitarías cambiar SI:
- Quieres **agregar nuevos tipos** de productos (ej: SUPOSITORIO, PARCHE, POLVO)
- Quieres **cambiar nombres legibles** de los tipos en inventory (ej: TABLETA → "Comprimido")
- Quieres **cambiar los emojis/iconos** asignados a cada tipo
- Encontraste **inconsistencias** en la normalización (algunos productos quedan como OTRO porque no emparejan con los alias)

---

## Cómo agregar un nuevo tipo de producto (si lo necesitas)

Para agregar un tipo nueva tipo, deberías:

### 1. En Ms-Inventory - Actualizar la tabla
```sql
INSERT INTO tipos_producto (codigo, nombre, icono, activo) 
VALUES ('SUPOSITORIO', 'Supositorio', '💊', true);
```

### 2. En Ms-Production - Agregar alias (lotes.service.ts)
```typescript
const alias: Record<string, string> = {
  // ... tipos existentes ...
  SUPOSITORIOS: 'SUPOSITORIO',  // Nuevo alias
};
```

### 3. En Frontend - Actualizar TIPO_OPTIONS (ProductionLotes.jsx)
```javascript
const TIPO_OPTIONS = [
  // ... opciones existentes ...
  { value: 'SUPOSITORIO', label: 'Supositorio' },
];
```

### 4. Seed Script - Incluir en production_reset_seed.sql y inventory_reset_seed.sql

---

## Resumen para tu equipo

**Los 8 tipos de producto (TABLETA, CAPSULA, JARABE, INYECTABLE, CREMA, SOLUCION, GEL, OTRO) se usan de forma coherente en TODA la cadena de producción:**
- ✅ Production crea lotes con estos tipos
- ✅ Quality recibe y relaya con estos tipos  
- ✅ Inventory almacena con referencias a estos tipos
- ✅ E-commerce muestra estos tipos en el catálogo

**No hay necesidad de sincronizar o importar tipos de una BD a otra - están unificados por diseño.**

Si encuentras productos que se guardan como "OTRO" es porque su tipo original no emparejan con los alias de normalización. En ese caso, puedes:
1. Actualizar el producto manualmente en la BD para asignar a uno de los 8 tipos
2. Agregar un nuevo alias en la normalización si es un tipo recurrente
3. Crear un nuevo tipo si realmente no cabe en los 8 existentes
