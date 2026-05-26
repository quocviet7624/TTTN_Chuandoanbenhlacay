-- ============================================
-- SMART AGRI AI - Schema PostgreSQL
-- Chạy file này để khởi tạo toàn bộ CSDL
-- ============================================

-- Xóa và tạo lại database (chạy nếu cần reset)
-- DROP DATABASE IF EXISTS smart_agri_db;
-- CREATE DATABASE smart_agri_db;

-- ============================
-- BẢNG NGƯỜI DÙNG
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
    farm_name   VARCHAR(200),                   -- Tên nông hộ
    farm_location TEXT,                         -- Địa chỉ / tọa độ vùng canh tác
    avatar_url  TEXT,
    created_at  TIMESTAMP DEFAULT NOW(),
    updated_at  TIMESTAMP DEFAULT NOW()
);

-- ============================
-- BẢNG MÃ OTP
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
-- BẢNG DANH MỤC BỆNH CÂY TRỒNG
-- ============================
CREATE TABLE IF NOT EXISTS diseases (
    id              SERIAL PRIMARY KEY,
    name_vi         VARCHAR(200) NOT NULL,       -- Tên tiếng Việt
    scientific_name VARCHAR(200),                -- Tên khoa học
    plant_type      VARCHAR(100),                -- Loại cây (lúa, cà chua...)
    description     TEXT,                        -- Mô tả tổng quan
    symptoms        TEXT[],                      -- Mảng triệu chứng
    treatments      TEXT[],                      -- Mảng hướng dẫn điều trị
    severity_default VARCHAR(30) DEFAULT 'Nhẹ', -- Mức độ mặc định
    image_url       TEXT,
    created_at      TIMESTAMP DEFAULT NOW()
);

-- ============================
-- BẢNG LỊCH SỬ CHẨN ĐOÁN AI
-- ============================
CREATE TABLE IF NOT EXISTS diagnoses (
    id              SERIAL PRIMARY KEY,
    user_id         INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    image_url       TEXT NOT NULL,               -- Đường dẫn ảnh đã upload
    plant_type      VARCHAR(100),
    disease_name    VARCHAR(200),
    scientific_name VARCHAR(200),
    confidence      NUMERIC(5,2),               -- Độ tin cậy (%)
    severity_label  VARCHAR(30),
    symptoms        TEXT[],
    treatment       TEXT[],
    raw_response    JSONB,                       -- Raw JSON từ AI để debug
    created_at      TIMESTAMP DEFAULT NOW()
);

-- ============================
-- BẢNG SYSTEM PROMPT (AI config)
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
-- BẢNG SYSTEM LOGS (Audit trail)
-- ============================
CREATE TABLE IF NOT EXISTS system_logs (
    id          SERIAL PRIMARY KEY,
    type        VARCHAR(20) DEFAULT 'INFO'       -- 'INFO' | 'ERROR' | 'WARN'
                CHECK (type IN ('INFO', 'ERROR', 'WARN')),
    action      VARCHAR(100),                    -- Tên hành động
    description TEXT,                            -- Mô tả chi tiết
    user_id     INT REFERENCES users(id),        -- Ai thực hiện (null = system)
    ip_address  VARCHAR(50),
    created_at  TIMESTAMP DEFAULT NOW()
);

-- ============================
-- DỮ LIỆU MẪU (Seed Data)
-- ============================

-- Admin mặc định (password: 123456)
INSERT INTO users (name, email, password, role, status) VALUES
('Quản Trị Viên', 'admin@gmail.com',
 '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY8X2ZqC4vS6VHi',
 'admin', 'active')
ON CONFLICT (email) DO NOTHING;

-- User mẫu (password: 123456)
INSERT INTO users (name, email, password, role, status, farm_name, farm_location) VALUES
('Nguyễn Văn Đại Điền', 'user@gmail.com',
 '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY8X2ZqC4vS6VHi',
 'user', 'active', 'Nông hộ Đại Điền', 'Khu thực nghiệm An Giang')
ON CONFLICT (email) DO NOTHING;

-- Bệnh cây mẫu
INSERT INTO diseases (name_vi, scientific_name, plant_type, symptoms, treatments) VALUES
('Đạo ôn lá', 'Magnaporthe oryzae', 'Lúa',
 ARRAY['Vết bệnh hình thoi màu nâu xám', 'Viền vàng xung quanh vết bệnh', 'Lá khô cháy từ đỉnh'],
 ARRAY['Phun Beam 75WP hoặc Kasai 21.2WP', 'Giữ mực nước ruộng ổn định 3-5cm', 'Giảm lượng đạm bón']),
('Rầy nâu', 'Nilaparvata lugens', 'Lúa',
 ARRAY['Cây lúa vàng héo từng đám', 'Xuất hiện côn trùng nhỏ ở gốc lá', 'Lá khô cháy từ dưới lên'],
 ARRAY['Phun Actara 25WG hoặc Bassa 50EC', 'Rút nước ruộng 3-5 ngày', 'Phun vào gốc lúa nơi rầy tập trung']),
('Bệnh héo xanh', 'Ralstonia solanacearum', 'Cà chua',
 ARRAY['Cây đột ngột héo rũ ban ngày', 'Mạch dẫn nhựa nâu bên trong thân', 'Không phục hồi dù tưới nước'],
 ARRAY['Nhổ bỏ cây bệnh và tiêu hủy', 'Xử lý đất bằng Copper-B hoặc vôi bột', 'Luân canh với cây họ đậu'])
ON CONFLICT DO NOTHING;

-- Prompt AI mặc định
INSERT INTO system_prompts (title, content, is_active) VALUES
('Prompt Chẩn đoán Bệnh Cây Tiêu chuẩn',
'Bạn là một chuyên gia nông nghiệp hàng đầu Việt Nam với 20 năm kinh nghiệm chuyên về bệnh học thực vật. Hãy phân tích hình ảnh lá cây và trả về JSON có cấu trúc chuẩn.',
TRUE)
ON CONFLICT DO NOTHING;

-- Tạo index tăng tốc query
CREATE INDEX IF NOT EXISTS idx_diagnoses_user_id ON diagnoses(user_id);
CREATE INDEX IF NOT EXISTS idx_diagnoses_created_at ON diagnoses(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);
CREATE INDEX IF NOT EXISTS idx_otp_email ON otp_codes(email);
CREATE INDEX IF NOT EXISTS idx_system_logs_created_at ON system_logs(created_at DESC);
