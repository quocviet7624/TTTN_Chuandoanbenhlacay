# 🌿 Smart Agri AI - Backend

Backend API RESTful xây dựng bằng **Node.js + Express + PostgreSQL** cho hệ thống nhận diện bệnh cây trồng thông minh.

---

## 📁 Cấu trúc thư mục

```
smart-agri-backend/
├── src/
│   ├── config/
│   │   ├── database.js        # Kết nối PostgreSQL (Pool)
│   │   └── mailer.js          # Gửi email OTP qua SMTP
│   ├── middleware/
│   │   └── auth.js            # Xác thực JWT + phân quyền
│   ├── controllers/
│   │   ├── authController.js  # Đăng ký, OTP, đăng nhập
│   │   ├── userController.js  # Hồ sơ, đổi mật khẩu
│   │   ├── diagnoseController.js # Upload ảnh, lưu kết quả AI
│   │   └── adminController.js # Toàn bộ chức năng admin
│   ├── routes/
│   │   ├── auth.js            # /api/auth/*
│   │   ├── user.js            # /api/user/*
│   │   ├── diagnose.js        # /api/diagnose/*
│   │   └── admin.js           # /api/admin/*
│   ├── frontend-api-service.js # Copy vào frontend/src/services/api.js
│   └── index.js               # Entry point
├── scripts/
│   └── schema.sql             # Script tạo bảng + dữ liệu mẫu
├── uploads/                   # Thư mục lưu ảnh lá cây (tự tạo)
├── .env.example               # Template biến môi trường
└── package.json
```

---

## 🚀 Hướng dẫn cài đặt

### 1. Cài đặt PostgreSQL

```bash
# Ubuntu/Debian
sudo apt install postgresql postgresql-contrib

# macOS (Homebrew)
brew install postgresql && brew services start postgresql

# Windows: Tải tại https://www.postgresql.org/download/windows/
```

### 2. Tạo Database

```bash
# Đăng nhập PostgreSQL
psql -U postgres

# Tạo database
CREATE DATABASE smart_agri_db;
\q

# Chạy schema (tạo bảng + dữ liệu mẫu)
psql -U postgres -d smart_agri_db -f scripts/schema.sql
```

### 3. Cấu hình môi trường

```bash
# Sao chép file mẫu
cp .env.example .env

# Chỉnh sửa .env với thông tin thực
nano .env
```

**Các biến bắt buộc phải đổi:**
| Biến | Mô tả |
|------|-------|
| `DB_PASSWORD` | Mật khẩu PostgreSQL của bạn |
| `JWT_SECRET` | Chuỗi bí mật ngẫu nhiên (tối thiểu 32 ký tự) |
| `EMAIL_USER` | Gmail dùng để gửi OTP |
| `EMAIL_PASS` | [Gmail App Password](https://myaccount.google.com/apppasswords) |

### 4. Cài dependencies và chạy

```bash
npm install

# Development (auto-reload)
npm run dev

# Production
npm start
```

Server khởi động tại: `http://localhost:5000`

---

## 🔌 Kết nối với Frontend

### Bước 1: Copy file API service

```bash
cp src/frontend-api-service.js ../frontend/src/services/api.js
```

### Bước 2: Thêm biến môi trường cho Vite

Tạo file `frontend/.env`:
```
VITE_API_URL=http://localhost:5000/api
```

### Bước 3: Cập nhật Login.jsx

```jsx
// Thay handleLogin bằng:
import { authApi } from '../services/api';

const handleLogin = async (e) => {
  e.preventDefault();
  try {
    const data = await authApi.login(email, password);
    // data.user.role đã được lưu tự động bởi authApi.login
    if (data.user.role === 'admin') navigate('/admin');
    else navigate('/dashboard');
  } catch (err) {
    setError(err.message);
  }
};
```

### Bước 4: Cập nhật Dashboard.jsx - Lưu kết quả AI

```jsx
import { diagnoseApi } from '../services/api';

const handleAnalyze = async () => {
  setPhase("loading");
  try {
    // 1. Upload ảnh lên server
    const { imageUrl } = await diagnoseApi.uploadImage(selectedFile);
    
    // 2. Gọi Groq AI như cũ
    const base64Image = await convertToBase64(selectedFile);
    const groqResponse = await fetch(GROQ_API_URL, { /* ... */ });
    const aiData = await groqResponse.json();
    const result = JSON.parse(aiData.choices[0].message.content);
    
    // 3. Lưu vào database
    await diagnoseApi.saveResult(imageUrl, result);
    
    setResult(result);
    setPhase("result");
  } catch (err) {
    setErrorMsg(err.message);
    setPhase("upload");
  }
};
```

---

## 📋 API Reference

### Auth
| Method | Endpoint | Mô tả |
|--------|----------|-------|
| POST | `/api/auth/register` | Đăng ký, gửi OTP |
| POST | `/api/auth/verify-otp` | Xác thực OTP |
| POST | `/api/auth/login` | Đăng nhập → JWT |
| POST | `/api/auth/forgot-password` | Gửi OTP đặt lại mật khẩu |
| POST | `/api/auth/reset-password` | Đặt lại mật khẩu |

### User (cần JWT)
| Method | Endpoint | Mô tả |
|--------|----------|-------|
| GET | `/api/user/profile` | Xem hồ sơ |
| PUT | `/api/user/profile` | Cập nhật hồ sơ |
| PUT | `/api/user/change-password` | Đổi mật khẩu |

### Diagnose (cần JWT)
| Method | Endpoint | Mô tả |
|--------|----------|-------|
| POST | `/api/diagnose/upload` | Upload ảnh lá cây |
| POST | `/api/diagnose/save` | Lưu kết quả AI |
| GET | `/api/diagnose/history` | Lịch sử chẩn đoán |
| GET | `/api/diagnose/:id` | Chi tiết ca bệnh |

### Admin (cần JWT + role=admin)
| Method | Endpoint | Mô tả |
|--------|----------|-------|
| GET | `/api/admin/stats` | Thống kê dashboard |
| GET | `/api/admin/users` | Danh sách users |
| GET | `/api/admin/users/pending` | Chờ duyệt |
| PUT | `/api/admin/users/:id/approve` | Duyệt tài khoản |
| PUT | `/api/admin/users/:id/block` | Khóa/mở khóa |
| GET/POST | `/api/admin/diseases` | Danh mục bệnh |
| GET/PUT | `/api/admin/prompt` | System Prompt AI |
| GET | `/api/admin/logs` | Audit Trail Logs |

---

## 🔐 Tài khoản mặc định (Seed Data)

| Email | Mật khẩu | Quyền |
|-------|---------|-------|
| `admin@gmail.com` | `123456` | Admin |
| `user@gmail.com` | `123456` | User |

---

## 🛠 Tech Stack

- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Database**: PostgreSQL 14+
- **ORM**: pg (node-postgres) - Raw SQL thuần túy
- **Auth**: JWT (jsonwebtoken) + bcryptjs
- **Email**: Nodemailer (Gmail SMTP)
- **Upload**: Multer
