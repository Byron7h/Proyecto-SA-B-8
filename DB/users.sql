CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(100) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    dpi VARCHAR(20),
    nit VARCHAR(20),
    phone VARCHAR(20),
    address TEXT,
    user_type VARCHAR(20) NOT NULL, -- 'EMPLOYEE' | 'CLIENT'
    status VARCHAR(20) DEFAULT 'PENDING', -- 'PENDING' | 'ACTIVE' | 'INACTIVE'
    email_verified BOOLEAN DEFAULT false,
    deactivated_at TIMESTAMPTZ,
    deactivation_reason TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Roles
CREATE TABLE roles (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL, -- 'ADMIN', 'SUPERVISOR_PROD', etc.
    description TEXT,
    area VARCHAR(50), -- 'TI', 'PRODUCTION', 'QUALITY', 'PLANNING', 'INVENTORY'
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Relación Usuario-Rol 
CREATE TABLE user_roles (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    role_id INTEGER REFERENCES roles(id) ON DELETE CASCADE,
    assigned_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, role_id)
);

-- Tokens de verificación/recuperación
CREATE TABLE verification_tokens (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    token VARCHAR(255) UNIQUE NOT NULL,
    type VARCHAR(20) NOT NULL, -- 'EMAIL_VERIFICATION' | 'PASSWORD_RESET'
    expires_at TIMESTAMPTZ NOT NULL,
    used BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Logs de actividad
CREATE TABLE activity_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    entity VARCHAR(50), -- 'USER', 'ORDER', 'BATCH', etc.
    entity_id VARCHAR(50),
    details JSONB,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Índices
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_status ON users(status);
CREATE INDEX idx_activity_logs_user_id ON activity_logs(user_id);
CREATE INDEX idx_activity_logs_created_at ON activity_logs(created_at);


INSERT INTO roles (name, description, area)
VALUES
  ('ADMIN', 'Administrador TI', 'Seguridad'),
  ('SUPERVISOR_PRODUCTION', 'Supervisor de Producción', 'Producción'),
  ('ASSISTANT_PRODUCTION', 'Asistente de Planta', 'Producción'),
  ('SUPERVISOR_QC', 'Supervisor de QC', 'Calidad'),
  ('OPERATOR_QC', 'Operador de QC', 'Calidad'),
  ('CHIEF_PLANNING', 'Jefe de Planificación', 'Planificación'),
  ('ASSISTANT_PLANNING', 'Asistente de Planificación', 'Planificación'),
  ('SUPERVISOR_INVENTORY', 'Supervisor de Inventario', 'Inventario'),
  ('OPERATOR_INVENTORY', 'Operador de Inventario', 'Inventario'),
  ('CLIENT', 'Cliente Externo', 'E-commerce')
ON CONFLICT (name) DO UPDATE
SET
  description = EXCLUDED.description,
  area = EXCLUDED.area;

SELECT id, name, area, description, created_at
FROM roles
ORDER BY id;

ALTER TABLE user_roles
ADD CONSTRAINT uq_user_roles_user UNIQUE (user_id);

-- Migración para bases existentes (soft delete de usuarios)
ALTER TABLE users
        ADD COLUMN IF NOT EXISTS deactivated_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS deactivation_reason TEXT;

