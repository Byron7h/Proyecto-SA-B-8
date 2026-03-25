CREATE DATABASE inventario_db;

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

INSERT INTO descuentos_volumen (tipo_producto_id, cantidad_minima, cantidad_maxima, porcentaje_descuento) VALUES
    (NULL, 10, 24, 3.00),
    (NULL, 25, 49, 6.00),
    (NULL, 50, NULL, 10.00);