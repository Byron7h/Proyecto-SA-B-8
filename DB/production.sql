-- ============================================================
-- BASE DE DATOS: pharm_produccion
-- Microservicio: ms-production
-- Sistema: PHARM-USAC
-- ============================================================


-- Formulas farmaceuticas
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

-- Ordenes de produccion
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

-- ============================================================
-- TABLA: production_logs
-- Registra cada accion importante realizada en el modulo.
-- Se llena automaticamente desde LogsService.
-- Solo los administradores pueden consultar estos registros.
-- ============================================================
CREATE TABLE production_logs (
    id           SERIAL PRIMARY KEY,
    user_id      INTEGER,       -- ID del usuario que realizo la accion (viene del JWT)
    user_name    VARCHAR(200),  -- nombre del usuario para facilitar lectura
    module       VARCHAR(50)  NOT NULL, -- FORMULAS | BATCHES | ORDERS
    action       VARCHAR(100) NOT NULL, -- accion realizada, ver lista abajo
    description  TEXT,                  -- texto legible de lo que ocurrio
    metadata     JSONB,                 -- datos extra: IDs afectados, campos modificados, etc.
    created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Acciones registradas por modulo:
--
-- module = 'FORMULAS'
--   CREATE_FORMULA  -> al crear una formula
--   UPDATE_FORMULA  -> al modificar una formula
--   DELETE_FORMULA  -> al desactivar una formula (soft delete, status -> INACTIVE)
--
-- module = 'BATCHES'
--   CREATE_BATCH    -> al crear un lote
--   UPDATE_BATCH    -> al modificar un lote
--   FINISH_BATCH    -> al finalizar un lote (dispara evento a ms-quality)
--   DELETE_BATCH    -> al eliminar un lote
--
-- module = 'ORDERS'
--   RECEIVE_ORDER   -> cuando llega una orden desde ms-planning via NATS
--   START_ORDER     -> al iniciar una orden (status -> IN_PROGRESS)
--   FINISH_ORDER    -> al finalizar una orden con su batch_number asociado


-- ============================================================
-- INDICES
-- ============================================================
CREATE INDEX idx_batches_status           ON batches(status);
CREATE INDEX idx_production_orders_status ON production_orders(status);
CREATE INDEX idx_production_logs_module   ON production_logs(module);
CREATE INDEX idx_production_logs_action   ON production_logs(action);
CREATE INDEX idx_production_logs_user_id  ON production_logs(user_id);
CREATE INDEX idx_production_logs_created  ON production_logs(created_at);