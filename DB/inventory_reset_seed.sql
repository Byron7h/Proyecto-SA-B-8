-- inventory_reset_seed.sql
-- Reset completo de la BD de inventario + seed para e-commerce.
-- ADVERTENCIA: elimina TODO el contenido del schema public.

BEGIN;

DROP SCHEMA IF EXISTS public CASCADE;
CREATE SCHEMA public;

CREATE TABLE estados_inventario (
    id SERIAL PRIMARY KEY,
    estado VARCHAR(50) UNIQUE NOT NULL
);

CREATE TABLE estados_pedido (
    id SERIAL PRIMARY KEY,
    estado VARCHAR(50) UNIQUE NOT NULL
);

CREATE TABLE tipos_producto (
    id SERIAL PRIMARY KEY,
    codigo VARCHAR(30) UNIQUE NOT NULL,
    nombre VARCHAR(100) UNIQUE NOT NULL,
    icono VARCHAR(20) NOT NULL,
    activo BOOLEAN DEFAULT true,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE descuentos_volumen (
    id SERIAL PRIMARY KEY,
    tipo_producto_id INTEGER,
    cantidad_minima INTEGER NOT NULL CHECK (cantidad_minima > 0),
    cantidad_maxima INTEGER,
    porcentaje_descuento DECIMAL(5,2) NOT NULL CHECK (porcentaje_descuento >= 0 AND porcentaje_descuento <= 100),
    activo BOOLEAN DEFAULT true,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_descuento_tipo_producto
        FOREIGN KEY (tipo_producto_id)
        REFERENCES tipos_producto(id)
        ON UPDATE CASCADE
        ON DELETE SET NULL
);

CREATE TABLE inventarios (
    id SERIAL PRIMARY KEY,
    nombre_producto VARCHAR(200) NOT NULL,
    tipo_producto VARCHAR(50),
    tipo_producto_id INTEGER,
    precio_base DECIMAL(10,2) NOT NULL DEFAULT 0,
    cantidad INTEGER NOT NULL CHECK (cantidad >= 0),
    unidad VARCHAR(20),
    numero_lote VARCHAR(50) UNIQUE NOT NULL,
    fecha_vencimiento DATE NOT NULL,
    fecha_ingreso TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    estado_id INTEGER NOT NULL,
    creado_por INTEGER NOT NULL,
    notificado BOOLEAN DEFAULT false,

    CONSTRAINT fk_estado_inventario
        FOREIGN KEY (estado_id)
        REFERENCES estados_inventario(id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    CONSTRAINT fk_tipo_producto_inventario
        FOREIGN KEY (tipo_producto_id)
        REFERENCES tipos_producto(id)
        ON UPDATE CASCADE
        ON DELETE SET NULL
);

CREATE UNIQUE INDEX idx_inventarios_numero_lote ON inventarios(numero_lote);
CREATE INDEX idx_inventarios_tipo_producto_id ON inventarios(tipo_producto_id);
CREATE INDEX idx_inventarios_estado_id ON inventarios(estado_id);

CREATE TABLE carritos_ecommerce (
    id SERIAL PRIMARY KEY,
    cliente_id INTEGER NOT NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'ABIERTO',
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_estado_carrito
        CHECK (estado IN ('ABIERTO', 'CERRADO', 'ABANDONADO'))
);

CREATE UNIQUE INDEX idx_carrito_abierto_cliente
    ON carritos_ecommerce(cliente_id)
    WHERE estado = 'ABIERTO';

CREATE TABLE pedidos_distribucion (
    id SERIAL PRIMARY KEY,
    numero_pedido VARCHAR(50) UNIQUE NOT NULL,
    cliente_id INTEGER NOT NULL,
    nombre_cliente VARCHAR(200) NOT NULL,
    nit_cliente VARCHAR(20) NOT NULL,
    direccion_entrega TEXT NOT NULL,
    estado_id INTEGER NOT NULL,
    origen VARCHAR(30) NOT NULL DEFAULT 'INTERNO',
    carrito_id INTEGER,
    creado_por INTEGER NOT NULL,
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_envio TIMESTAMP,
    fecha_entrega TIMESTAMP,

    CONSTRAINT fk_estado_pedido
        FOREIGN KEY (estado_id)
        REFERENCES estados_pedido(id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
);

CREATE TABLE carrito_items (
    id SERIAL PRIMARY KEY,
    carrito_id INTEGER NOT NULL,
    inventario_id INTEGER NOT NULL,
    cantidad INTEGER NOT NULL CHECK (cantidad > 0),
    precio_unitario DECIMAL(10,2) NOT NULL,
    descuento_porcentaje DECIMAL(5,2) NOT NULL DEFAULT 0,
    subtotal DECIMAL(10,2) GENERATED ALWAYS AS (
        cantidad * precio_unitario * (1 - (descuento_porcentaje / 100.0))
    ) STORED,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_carrito_item_carrito
        FOREIGN KEY (carrito_id)
        REFERENCES carritos_ecommerce(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_carrito_item_inventario
        FOREIGN KEY (inventario_id)
        REFERENCES inventarios(id)
        ON DELETE RESTRICT
);

CREATE UNIQUE INDEX idx_carrito_item_unique
    ON carrito_items(carrito_id, inventario_id);

CREATE TABLE detalle_pedido (
    id SERIAL PRIMARY KEY,
    pedido_id INTEGER NOT NULL,
    inventario_id INTEGER NOT NULL,
    cantidad INTEGER NOT NULL CHECK (cantidad > 0),
    precio_unitario DECIMAL(10,2) NOT NULL,
    subtotal DECIMAL(10,2) GENERATED ALWAYS AS (cantidad * precio_unitario) STORED,

    CONSTRAINT fk_detalle_pedido
        FOREIGN KEY (pedido_id)
        REFERENCES pedidos_distribucion(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_detalle_inventario
        FOREIGN KEY (inventario_id)
        REFERENCES inventarios(id)
        ON DELETE RESTRICT
);

CREATE TABLE logs_inventario (
    id SERIAL PRIMARY KEY,
    inventario_id INTEGER,
    pedido_id INTEGER,
    accion VARCHAR(100) NOT NULL,
    estado_anterior_id INTEGER,
    estado_nuevo_id INTEGER,
    realizado_por INTEGER NOT NULL,
    comentario TEXT,
    fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_log_inventario
        FOREIGN KEY (inventario_id)
        REFERENCES inventarios(id)
        ON DELETE SET NULL,

    CONSTRAINT fk_log_pedido
        FOREIGN KEY (pedido_id)
        REFERENCES pedidos_distribucion(id)
        ON DELETE SET NULL,

    CONSTRAINT fk_log_estado_anterior
        FOREIGN KEY (estado_anterior_id)
        REFERENCES estados_inventario(id)
        ON DELETE SET NULL,

    CONSTRAINT fk_log_estado_nuevo
        FOREIGN KEY (estado_nuevo_id)
        REFERENCES estados_inventario(id)
        ON DELETE SET NULL
);

INSERT INTO estados_inventario (estado) VALUES
    ('Disponible'),
    ('Agotado'),
    ('Vencido'),
    ('Inventariado');

INSERT INTO estados_pedido (estado) VALUES
    ('Pendiente'),
    ('En Tránsito'),
    ('Finalizado');

INSERT INTO tipos_producto (codigo, nombre, icono) VALUES
    ('ANALGESICO', 'Analgésico', 'pill'),
    ('ANTIBIOTICO', 'Antibiótico', 'capsule'),
    ('VITAMINA', 'Vitamina', 'vitamin'),
    ('JARABE', 'Jarabe', 'bottle'),
    ('INYECTABLE', 'Inyectable', 'syringe'),
    ('DERMATOLOGICO', 'Dermatológico', 'cream'),
    ('HIGIENE', 'Higiene', 'shield'),
    ('OTRO', 'Otro', 'box');

-- Reglas globales de descuento por volumen.
INSERT INTO descuentos_volumen (tipo_producto_id, cantidad_minima, cantidad_maxima, porcentaje_descuento) VALUES
    (NULL, 10, 24, 3.00),
    (NULL, 25, 49, 6.00),
    (NULL, 50, NULL, 10.00);

-- Reglas específicas opcionales por tipo.
INSERT INTO descuentos_volumen (tipo_producto_id, cantidad_minima, cantidad_maxima, porcentaje_descuento)
SELECT id, 20, 49, 8.00 FROM tipos_producto WHERE codigo = 'VITAMINA';

INSERT INTO descuentos_volumen (tipo_producto_id, cantidad_minima, cantidad_maxima, porcentaje_descuento)
SELECT id, 50, NULL, 12.00 FROM tipos_producto WHERE codigo = 'VITAMINA';

-- Seed de inventario para catálogo (Inventariado / Agotado) y lote pendiente (Disponible).
INSERT INTO inventarios (
    nombre_producto, tipo_producto, tipo_producto_id, precio_base, cantidad, unidad, numero_lote,
    fecha_vencimiento, estado_id, creado_por, notificado
)
VALUES
    ('Paracetamol 500mg', 'ANALGESICO', (SELECT id FROM tipos_producto WHERE codigo = 'ANALGESICO'), 1.80, 320, 'caja', 'LOT-PAR-0001', '2027-12-30', (SELECT id FROM estados_inventario WHERE estado = 'Inventariado'), 1, false),
    ('Ibuprofeno 400mg', 'ANALGESICO', (SELECT id FROM tipos_producto WHERE codigo = 'ANALGESICO'), 2.40, 140, 'caja', 'LOT-IBU-0001', '2027-10-15', (SELECT id FROM estados_inventario WHERE estado = 'Inventariado'), 1, false),
    ('Amoxicilina 500mg', 'ANTIBIOTICO', (SELECT id FROM tipos_producto WHERE codigo = 'ANTIBIOTICO'), 4.95, 85, 'caja', 'LOT-AMO-0001', '2027-08-20', (SELECT id FROM estados_inventario WHERE estado = 'Inventariado'), 1, false),
    ('Azitromicina 500mg', 'ANTIBIOTICO', (SELECT id FROM tipos_producto WHERE codigo = 'ANTIBIOTICO'), 6.10, 48, 'caja', 'LOT-AZI-0001', '2027-11-02', (SELECT id FROM estados_inventario WHERE estado = 'Inventariado'), 1, false),
    ('Vitamina C 1g', 'VITAMINA', (SELECT id FROM tipos_producto WHERE codigo = 'VITAMINA'), 3.25, 210, 'frasco', 'LOT-VITC-0001', '2028-01-18', (SELECT id FROM estados_inventario WHERE estado = 'Inventariado'), 1, false),
    ('Complejo B', 'VITAMINA', (SELECT id FROM tipos_producto WHERE codigo = 'VITAMINA'), 4.30, 130, 'frasco', 'LOT-CB-0001', '2027-09-09', (SELECT id FROM estados_inventario WHERE estado = 'Inventariado'), 1, false),
    ('Jarabe para Tos', 'JARABE', (SELECT id FROM tipos_producto WHERE codigo = 'JARABE'), 5.90, 60, 'unidad', 'LOT-JTO-0001', '2027-07-05', (SELECT id FROM estados_inventario WHERE estado = 'Inventariado'), 1, false),
    ('Suero Oral 500ml', 'JARABE', (SELECT id FROM tipos_producto WHERE codigo = 'JARABE'), 2.75, 190, 'unidad', 'LOT-SOR-0001', '2027-06-15', (SELECT id FROM estados_inventario WHERE estado = 'Inventariado'), 1, false),
    ('Ampolla Dexametasona', 'INYECTABLE', (SELECT id FROM tipos_producto WHERE codigo = 'INYECTABLE'), 7.20, 33, 'unidad', 'LOT-DEX-0001', '2027-10-28', (SELECT id FROM estados_inventario WHERE estado = 'Inventariado'), 1, false),
    ('Insulina NPH', 'INYECTABLE', (SELECT id FROM tipos_producto WHERE codigo = 'INYECTABLE'), 18.50, 26, 'unidad', 'LOT-INS-0001', '2027-12-01', (SELECT id FROM estados_inventario WHERE estado = 'Inventariado'), 1, false),
    ('Crema Antimicótica', 'DERMATOLOGICO', (SELECT id FROM tipos_producto WHERE codigo = 'DERMATOLOGICO'), 8.10, 72, 'tubo', 'LOT-CAN-0001', '2028-02-14', (SELECT id FROM estados_inventario WHERE estado = 'Inventariado'), 1, false),
    ('Gel Antibacterial', 'HIGIENE', (SELECT id FROM tipos_producto WHERE codigo = 'HIGIENE'), 3.90, 115, 'unidad', 'LOT-GAB-0001', '2027-11-25', (SELECT id FROM estados_inventario WHERE estado = 'Inventariado'), 1, false),
    ('Mascarillas Quirúrgicas x50', 'HIGIENE', (SELECT id FROM tipos_producto WHERE codigo = 'HIGIENE'), 12.40, 0, 'caja', 'LOT-MAS-0001', '2029-05-20', (SELECT id FROM estados_inventario WHERE estado = 'Agotado'), 1, false),
    ('Termómetro Digital', 'OTRO', (SELECT id FROM tipos_producto WHERE codigo = 'OTRO'), 25.00, 18, 'unidad', 'LOT-TER-0001', '2030-01-01', (SELECT id FROM estados_inventario WHERE estado = 'Inventariado'), 1, false),
    ('Lote Pendiente de Traslado', 'OTRO', (SELECT id FROM tipos_producto WHERE codigo = 'OTRO'), 9.99, 40, 'unidad', 'LOT-PEND-0001', '2027-08-01', (SELECT id FROM estados_inventario WHERE estado = 'Disponible'), 1, false);

-- Pedido de ejemplo "interno" ya en tránsito.
INSERT INTO pedidos_distribucion (
    numero_pedido, cliente_id, nombre_cliente, nit_cliente, direccion_entrega,
    estado_id, origen, carrito_id, creado_por, fecha_envio
)
VALUES (
    'VTN-1001-2026',
    501,
    'Hospital Central',
    '938475-1',
    'Zona 1, Ciudad de Guatemala',
    (SELECT id FROM estados_pedido WHERE estado = 'En Tránsito'),
    'INTERNO',
    NULL,
    1,
    NOW() - INTERVAL '2 hours'
);

INSERT INTO detalle_pedido (pedido_id, inventario_id, cantidad, precio_unitario)
VALUES
    ((SELECT id FROM pedidos_distribucion WHERE numero_pedido = 'VTN-1001-2026'), (SELECT id FROM inventarios WHERE numero_lote = 'LOT-PAR-0001'), 20, 1.80),
    ((SELECT id FROM pedidos_distribucion WHERE numero_pedido = 'VTN-1001-2026'), (SELECT id FROM inventarios WHERE numero_lote = 'LOT-VITC-0001'), 30, 3.25);

-- Carrito de ejemplo abierto para cliente_id = 9001.
INSERT INTO carritos_ecommerce (cliente_id, estado)
VALUES (9001, 'ABIERTO');

INSERT INTO carrito_items (carrito_id, inventario_id, cantidad, precio_unitario, descuento_porcentaje)
VALUES
    (
      (SELECT id FROM carritos_ecommerce WHERE cliente_id = 9001 AND estado = 'ABIERTO'),
      (SELECT id FROM inventarios WHERE numero_lote = 'LOT-VITC-0001'),
      12,
      3.25,
      3.00
    ),
    (
      (SELECT id FROM carritos_ecommerce WHERE cliente_id = 9001 AND estado = 'ABIERTO'),
      (SELECT id FROM inventarios WHERE numero_lote = 'LOT-JTO-0001'),
      4,
      5.90,
      0.00
    );

INSERT INTO logs_inventario (inventario_id, pedido_id, accion, realizado_por, comentario)
VALUES
    ((SELECT id FROM inventarios WHERE numero_lote = 'LOT-PAR-0001'), NULL, 'SEED_INVENTARIO', 1, 'Carga inicial para pruebas'),
    (NULL, (SELECT id FROM pedidos_distribucion WHERE numero_pedido = 'VTN-1001-2026'), 'SEED_PEDIDO', 1, 'Pedido de prueba cargado');

COMMIT;
