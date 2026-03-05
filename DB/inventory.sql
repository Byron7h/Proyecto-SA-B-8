CREATE DATABASE inventario_db;

CREATE TABLE estados_inventario (
    id SERIAL PRIMARY KEY,
    estado VARCHAR(50) UNIQUE NOT NULL
);

CREATE TABLE estados_pedido (
    id SERIAL PRIMARY KEY,
    estado VARCHAR(50) UNIQUE NOT NULL
);

CREATE TABLE inventarios (
    id SERIAL PRIMARY KEY,
    nombre_producto VARCHAR(200) NOT NULL,
    tipo_producto VARCHAR(50),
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
        ON DELETE RESTRICT
);

CREATE UNIQUE INDEX idx_inventarios_numero_lote ON inventarios(numero_lote);

CREATE TABLE pedidos_distribucion (
    id SERIAL PRIMARY KEY,
    numero_pedido VARCHAR(50) UNIQUE NOT NULL,
    cliente_id INTEGER NOT NULL,
    nombre_cliente VARCHAR(200) NOT NULL,
    nit_cliente VARCHAR(20) NOT NULL,
    direccion_entrega TEXT NOT NULL,
    estado_id INTEGER NOT NULL,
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