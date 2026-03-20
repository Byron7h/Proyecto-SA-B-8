-- Referencias a lotes (de MS-Production)
CREATE TABLE batch_references (
    id SERIAL PRIMARY KEY,
    batch_id INTEGER UNIQUE NOT NULL, -- ID del lote en MS-Production
    batch_number VARCHAR(50) UNIQUE NOT NULL,
    product_name VARCHAR(200),
    product_type VARCHAR(100),
    quantity INTEGER,
    unit VARCHAR(30),
    expiration_date TIMESTAMP,
    source_user_id INTEGER, -- usuario que finalizó el lote en producción
    received_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(20) DEFAULT 'PENDING',
    -- Estados: 'PENDING' | 'ANALYZING' | 'APPROVED' | 'REJECTED' | 'RELEASED'
    assigned_to INTEGER, -- ID de operador
    assigned_at TIMESTAMP,
    released_at TIMESTAMP,
    inventory_notified_at TIMESTAMP
);

-- Análisis de calidad
CREATE TABLE quality_analyses (
    id SERIAL PRIMARY KEY,
    batch_reference_id INTEGER REFERENCES batch_references(id),
    analyst_id INTEGER NOT NULL, -- ID del operador
    analysis_type VARCHAR(50),
    results JSONB,
    comments TEXT,
    decision VARCHAR(20), -- 'APPROVED' | 'REJECTED'
    analyzed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- Logs de actividad del microservicio de Quality (auditoría propia)
CREATE TABLE quality_activity_logs (
    id SERIAL PRIMARY KEY,
    batch_reference_id INTEGER REFERENCES batch_references(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    previous_status VARCHAR(20),
    new_status VARCHAR(20),
    performed_by INTEGER NOT NULL, -- ID de usuario (referencia lógica, sin FK cruzada)
    comment TEXT,
    details JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_quality_log_previous_status
        CHECK (
            previous_status IS NULL OR previous_status IN ('PENDING', 'ANALYZING', 'APPROVED', 'REJECTED', 'RELEASED')
        ),
    CONSTRAINT chk_quality_log_new_status
        CHECK (
            new_status IS NULL OR new_status IN ('PENDING', 'ANALYZING', 'APPROVED', 'REJECTED', 'RELEASED')
        )
);


-- Índices
CREATE INDEX idx_batch_references_status ON batch_references(status);
CREATE INDEX idx_batch_references_assigned_to ON batch_references(assigned_to);
CREATE INDEX idx_quality_activity_logs_batch_reference_id ON quality_activity_logs(batch_reference_id);
CREATE INDEX idx_quality_activity_logs_action ON quality_activity_logs(action);
CREATE INDEX idx_quality_activity_logs_created_at ON quality_activity_logs(created_at);

ALTER TABLE batch_references ADD COLUMN IF NOT EXISTS inventory_notified_at TIMESTAMP;