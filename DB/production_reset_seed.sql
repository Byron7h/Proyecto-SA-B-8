-- production_reset_seed.sql
-- Reset completo de la BD de ms-production con esquema actual.
-- ADVERTENCIA: elimina TODO el schema public.

BEGIN;

DROP SCHEMA IF EXISTS public CASCADE;
CREATE SCHEMA public;

CREATE TABLE formulas (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    sigla VARCHAR(20) UNIQUE NOT NULL,
    compuestos JSONB NOT NULL DEFAULT '[]'::jsonb,
    estado VARCHAR(30) NOT NULL DEFAULT 'Activa',
    fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE ordenes_produccion (
    id SERIAL PRIMARY KEY,
    no_orden VARCHAR(255) UNIQUE NOT NULL,
    descripcion TEXT NOT NULL,
    producto_a_producir VARCHAR(150) NOT NULL,
    cantidad INTEGER NOT NULL DEFAULT 1,
    fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_limite TIMESTAMP NOT NULL,
    estado VARCHAR(50) NOT NULL DEFAULT 'Para producir',
    no_lote VARCHAR(80),
    comentario_finalizacion TEXT
);

CREATE TABLE lotes (
    id SERIAL PRIMARY KEY,
    correlativo VARCHAR(255) UNIQUE NOT NULL,
    nombre_producto VARCHAR(150) NOT NULL,
    fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_caducidad DATE NOT NULL,
    no_orden VARCHAR(50),
    cantidad INTEGER NOT NULL,
    tipo VARCHAR(50) NOT NULL,
    estado VARCHAR(50) NOT NULL DEFAULT 'Creado',
    formula_id INTEGER NOT NULL,
    comentario TEXT,
    CONSTRAINT fk_lote_formula
        FOREIGN KEY (formula_id)
        REFERENCES formulas(id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
);

CREATE TABLE logs_produccion (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER,
    usuario_nombre VARCHAR(255),
    modulo VARCHAR(50) NOT NULL,
    accion VARCHAR(100) NOT NULL,
    descripcion TEXT,
    metadata JSONB,
    fecha_accion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_lotes_estado ON lotes(estado);
CREATE INDEX idx_ordenes_estado ON ordenes_produccion(estado);
CREATE INDEX idx_logs_modulo ON logs_produccion(modulo);
CREATE INDEX idx_logs_accion ON logs_produccion(accion);
CREATE INDEX idx_logs_usuario_id ON logs_produccion(usuario_id);
CREATE INDEX idx_logs_fecha ON logs_produccion(fecha_accion);

-- Seed mínimo opcional para validar el flujo.
INSERT INTO formulas (nombre, sigla, compuestos, estado)
VALUES
    ('Formula Analgesica Base', 'FAB', '["Paracetamol", "Excipiente A"]'::jsonb, 'Activa'),
    ('Formula Jarabe Base', 'FJB', '["Dextrometorfano", "Excipiente B"]'::jsonb, 'Activa');

INSERT INTO ordenes_produccion (
    no_orden,
    descripcion,
    producto_a_producir,
    cantidad,
    fecha_limite,
    estado
)
VALUES
    ('PLN-100-2026', 'Orden seed para probar autocompletado', 'Paracetamol 500mg', 1200, NOW() + INTERVAL '7 days', 'Produciendo');

COMMIT;
