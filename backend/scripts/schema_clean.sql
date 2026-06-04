CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    role VARCHAR(20) DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'blocked')),
    farm_name VARCHAR(200),
    farm_location TEXT,
    avatar_url TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS otp_codes (
    id SERIAL PRIMARY KEY,
    email VARCHAR(150) NOT NULL,
    code VARCHAR(10) NOT NULL,
    type VARCHAR(30) DEFAULT 'register' CHECK (type IN ('register', 'reset_password')),
    expires_at TIMESTAMP NOT NULL,
    used BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS diseases (
    id SERIAL PRIMARY KEY,
    name_vi VARCHAR(200) NOT NULL,
    scientific_name VARCHAR(200),
    plant_type VARCHAR(100),
    description TEXT,
    symptoms TEXT[],
    treatments TEXT[],
    severity_default VARCHAR(30) DEFAULT 'Nhe',
    image_url TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS diagnoses (
    id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,
    plant_type VARCHAR(100),
    disease_name VARCHAR(200),
    scientific_name VARCHAR(200),
    confidence NUMERIC(5,2),
    severity_label VARCHAR(30),
    symptoms TEXT[],
    treatment TEXT[],
    raw_response JSONB,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS system_prompts (
    id SERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    content TEXT NOT NULL,
    is_active BOOLEAN DEFAULT FALSE,
    updated_by INT REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS system_logs (
    id SERIAL PRIMARY KEY,
    type VARCHAR(20) DEFAULT 'INFO' CHECK (type IN ('INFO', 'ERROR', 'WARN')),
    action VARCHAR(100),
    description TEXT,
    user_id INT REFERENCES users(id),
    ip_address VARCHAR(50),
    created_at TIMESTAMP DEFAULT NOW()
);

INSERT INTO users (name, email, password, role, status) VALUES
('Admin', 'admin@gmail.com', '\\\/LewY8X2ZqC4vS6VHi', 'admin', 'active')
ON CONFLICT (email) DO NOTHING;

INSERT INTO users (name, email, password, role, status, farm_name) VALUES
('User Demo', 'user@gmail.com', '\\\/LewY8X2ZqC4vS6VHi', 'user', 'active', 'Nong ho demo')
ON CONFLICT (email) DO NOTHING;

CREATE INDEX IF NOT EXISTS idx_diagnoses_user_id ON diagnoses(user_id);
CREATE INDEX IF NOT EXISTS idx_diagnoses_created_at ON diagnoses(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);
CREATE INDEX IF NOT EXISTS idx_otp_email ON otp_codes(email);
CREATE INDEX IF NOT EXISTS idx_system_logs_created_at ON system_logs(created_at DESC);
