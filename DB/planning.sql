CREATE DATABASE planning;

CREATE TABLE Estados (
    id SERIAL PRIMARY KEY,
    estado VARCHAR(50) UNIQUE NOT NULL
);

CREATE TABLE Planificaciones (
    id SERIAL PRIMARY KEY,
    numero_orden VARCHAR(50) UNIQUE NOT NULL,
    descripcion TEXT,
    producto VARCHAR(200) NOT NULL,
    cantidad INT NOT NULL CHECK (cantidad > 0),
    estado_id INT NOT NULL,
    creado_por INT NOT NULL,
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_aprobacion TIMESTAMP,
    fecha_vencimiento TIMESTAMP,

    CONSTRAINT fk_estado_planificacion 
        FOREIGN KEY (estado_id) 
        REFERENCES Estados(id)
);

CREATE TABLE logs_planificacion (
    id SERIAL PRIMARY KEY,
    orden_id INTEGER NOT NULL,
    accion VARCHAR(100) NOT NULL,
    estado_anterior_id INTEGER,
    estado_nuevo_id INTEGER,
    realizado_por INTEGER NOT NULL,
    comentario TEXT,
    fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_log_orden 
        FOREIGN KEY (orden_id) 
        REFERENCES Planificaciones(id),

    CONSTRAINT fk_log_estado_anterior 
        FOREIGN KEY (estado_anterior_id) 
        REFERENCES Estados(id),

    CONSTRAINT fk_log_estado_nuevo 
        FOREIGN KEY (estado_nuevo_id) 
        REFERENCES Estados(id)
);

INSERT INTO Estados (estado) VALUES
('creada'),
('modificando'),
('para_producir'),
('caducada'),
('eliminada');
