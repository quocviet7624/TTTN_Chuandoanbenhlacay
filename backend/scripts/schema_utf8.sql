-- ============================================
-- SMART AGRI AI - Schema PostgreSQL
-- Cháº¡y file nÃ y Ä‘á»ƒ khá»Ÿi táº¡o toÃ n bá»™ CSDL
-- ============================================

-- XÃ³a vÃ  táº¡o láº¡i database (cháº¡y náº¿u cáº§n reset)
-- DROP DATABASE IF EXISTS smart_agri_db;
-- CREATE DATABASE smart_agri_db;

-- ============================
-- Báº¢NG NGÆ¯á»œI DÃ™NG
-- ============================
CREATE TABLE IF NOT EXISTS users (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(100) NOT NULL,
    email       VARCHAR(150) UNIQUE NOT NULL,
    password    VARCHAR(255) NOT NULL,          -- bcrypt hash
    phone       VARCHAR(20),
    role        VARCHAR(20) DEFAULT 'user'      -- 'user' | 'admin'
                CHECK (role IN ('user', 'admin')),
    status      VARCHAR(20) DEFAULT 'pending'   -- 'pending' | 'active' | 'blocked'
                CHECK (status IN ('pending', 'active', 'blocked')),
    farm_name   VARCHAR(200),                   -- TÃªn nÃ´ng há»™
    farm_location TEXT,                         -- Äá»‹a chá»‰ / tá»a Ä‘á»™ vÃ¹ng canh tÃ¡c
    avatar_url  TEXT,
    created_at  TIMESTAMP DEFAULT NOW(),
    updated_at  TIMESTAMP DEFAULT NOW()
);

-- ============================
-- Báº¢NG MÃƒ OTP
-- ============================
CREATE TABLE IF NOT EXISTS otp_codes (
    id          SERIAL PRIMARY KEY,
    email       VARCHAR(150) NOT NULL,
    code        VARCHAR(10) NOT NULL,
    type        VARCHAR(30) DEFAULT 'register'  -- 'register' | 'reset_password'
                CHECK (type IN ('register', 'reset_password')),
    expires_at  TIMESTAMP NOT NULL,
    used        BOOLEAN DEFAULT FALSE,
    created_at  TIMESTAMP DEFAULT NOW()
);

-- ============================
-- Báº¢NG DANH Má»¤C Bá»†NH CÃ‚Y TRá»’NG
-- ============================
CREATE TABLE IF NOT EXISTS diseases (
    id              SERIAL PRIMARY KEY,
    name_vi         VARCHAR(200) NOT NULL,       -- TÃªn tiáº¿ng Viá»‡t
    scientific_name VARCHAR(200),                -- TÃªn khoa há»c
    plant_type      VARCHAR(100),                -- Loáº¡i cÃ¢y (lÃºa, cÃ  chua...)
    description     TEXT,                        -- MÃ´ táº£ tá»•ng quan
    symptoms        TEXT[],                      -- Máº£ng triá»‡u chá»©ng
    treatments      TEXT[],                      -- Máº£ng hÆ°á»›ng dáº«n Ä‘iá»u trá»‹
    severity_default VARCHAR(30) DEFAULT 'Nháº¹', -- Má»©c Ä‘á»™ máº·c Ä‘á»‹nh
    image_url       TEXT,
    created_at      TIMESTAMP DEFAULT NOW()
);

-- ============================
-- Báº¢NG Lá»ŠCH Sá»¬ CHáº¨N ÄOÃN AI
-- ============================
CREATE TABLE IF NOT EXISTS diagnoses (
    id              SERIAL PRIMARY KEY,
    user_id         INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    image_url       TEXT NOT NULL,               -- ÄÆ°á»ng dáº«n áº£nh Ä‘Ã£ upload
    plant_type      VARCHAR(100),
    disease_name    VARCHAR(200),
    scientific_name VARCHAR(200),
    confidence      NUMERIC(5,2),               -- Äá»™ tin cáº­y (%)
    severity_label  VARCHAR(30),
    symptoms        TEXT[],
    treatment       TEXT[],
    raw_response    JSONB,                       -- Raw JSON tá»« AI Ä‘á»ƒ debug
    created_at      TIMESTAMP DEFAULT NOW()
);

-- ============================
-- Báº¢NG SYSTEM PROMPT (AI config)
-- ============================
CREATE TABLE IF NOT EXISTS system_prompts (
    id          SERIAL PRIMARY KEY,
    title       VARCHAR(200) NOT NULL,
    content     TEXT NOT NULL,
    is_active   BOOLEAN DEFAULT FALSE,
    updated_by  INT REFERENCES users(id),
    created_at  TIMESTAMP DEFAULT NOW(),
    updated_at  TIMESTAMP DEFAULT NOW()
);

-- ============================
-- Báº¢NG SYSTEM LOGS (Audit trail)
-- ============================
CREATE TABLE IF NOT EXISTS system_logs (
    id          SERIAL PRIMARY KEY,
    type        VARCHAR(20) DEFAULT 'INFO'       -- 'INFO' | 'ERROR' | 'WARN'
                CHECK (type IN ('INFO', 'ERROR', 'WARN')),
    action      VARCHAR(100),                    -- TÃªn hÃ nh Ä‘á»™ng
    description TEXT,                            -- MÃ´ táº£ chi tiáº¿t
    user_id     INT REFERENCES users(id),        -- Ai thá»±c hiá»‡n (null = system)
    ip_address  VARCHAR(50),
    created_at  TIMESTAMP DEFAULT NOW()
);

-- ============================
-- Dá»® LIá»†U MáºªU (Seed Data)
-- ============================

-- Admin máº·c Ä‘á»‹nh (password: 123456)
INSERT INTO users (name, email, password, role, status) VALUES
('Quáº£n Trá»‹ ViÃªn', 'admin@gmail.com',
 '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY8X2ZqC4vS6VHi',
 'admin', 'active')
ON CONFLICT (email) DO NOTHING;

-- User máº«u (password: 123456)
INSERT INTO users (name, email, password, role, status, farm_name, farm_location) VALUES
('Nguyá»…n VÄƒn Äáº¡i Äiá»n', 'user@gmail.com',
 '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY8X2ZqC4vS6VHi',
 'user', 'active', 'NÃ´ng há»™ Äáº¡i Äiá»n', 'Khu thá»±c nghiá»‡m An Giang')
ON CONFLICT (email) DO NOTHING;

-- Bá»‡nh cÃ¢y máº«u
INSERT INTO diseases (name_vi, scientific_name, plant_type, symptoms, treatments) VALUES
('Äáº¡o Ã´n lÃ¡', 'Magnaporthe oryzae', 'LÃºa',
 ARRAY['Váº¿t bá»‡nh hÃ¬nh thoi mÃ u nÃ¢u xÃ¡m', 'Viá»n vÃ ng xung quanh váº¿t bá»‡nh', 'LÃ¡ khÃ´ chÃ¡y tá»« Ä‘á»‰nh'],
 ARRAY['Phun Beam 75WP hoáº·c Kasai 21.2WP', 'Giá»¯ má»±c nÆ°á»›c ruá»™ng á»•n Ä‘á»‹nh 3-5cm', 'Giáº£m lÆ°á»£ng Ä‘áº¡m bÃ³n']),
('Ráº§y nÃ¢u', 'Nilaparvata lugens', 'LÃºa',
 ARRAY['CÃ¢y lÃºa vÃ ng hÃ©o tá»«ng Ä‘Ã¡m', 'Xuáº¥t hiá»‡n cÃ´n trÃ¹ng nhá» á»Ÿ gá»‘c lÃ¡', 'LÃ¡ khÃ´ chÃ¡y tá»« dÆ°á»›i lÃªn'],
 ARRAY['Phun Actara 25WG hoáº·c Bassa 50EC', 'RÃºt nÆ°á»›c ruá»™ng 3-5 ngÃ y', 'Phun vÃ o gá»‘c lÃºa nÆ¡i ráº§y táº­p trung']),
('Bá»‡nh hÃ©o xanh', 'Ralstonia solanacearum', 'CÃ  chua',
 ARRAY['CÃ¢y Ä‘á»™t ngá»™t hÃ©o rÅ© ban ngÃ y', 'Máº¡ch dáº«n nhá»±a nÃ¢u bÃªn trong thÃ¢n', 'KhÃ´ng phá»¥c há»“i dÃ¹ tÆ°á»›i nÆ°á»›c'],
 ARRAY['Nhá»• bá» cÃ¢y bá»‡nh vÃ  tiÃªu há»§y', 'Xá»­ lÃ½ Ä‘áº¥t báº±ng Copper-B hoáº·c vÃ´i bá»™t', 'LuÃ¢n canh vá»›i cÃ¢y há» Ä‘áº­u'])
ON CONFLICT DO NOTHING;

-- Prompt AI máº·c Ä‘á»‹nh
INSERT INTO system_prompts (title, content, is_active) VALUES
('Prompt Cháº©n Ä‘oÃ¡n Bá»‡nh CÃ¢y TiÃªu chuáº©n',
'Báº¡n lÃ  má»™t chuyÃªn gia nÃ´ng nghiá»‡p hÃ ng Ä‘áº§u Viá»‡t Nam vá»›i 20 nÄƒm kinh nghiá»‡m chuyÃªn vá» bá»‡nh há»c thá»±c váº­t. HÃ£y phÃ¢n tÃ­ch hÃ¬nh áº£nh lÃ¡ cÃ¢y vÃ  tráº£ vá» JSON cÃ³ cáº¥u trÃºc chuáº©n.',
TRUE)
ON CONFLICT DO NOTHING;

-- Táº¡o index tÄƒng tá»‘c query
CREATE INDEX IF NOT EXISTS idx_diagnoses_user_id ON diagnoses(user_id);
CREATE INDEX IF NOT EXISTS idx_diagnoses_created_at ON diagnoses(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);
CREATE INDEX IF NOT EXISTS idx_otp_email ON otp_codes(email);
CREATE INDEX IF NOT EXISTS idx_system_logs_created_at ON system_logs(created_at DESC);
