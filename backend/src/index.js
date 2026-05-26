// src/index.js - Entry point chính của Smart Agri Backend
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

// ==============================
// MIDDLEWARE TOÀN CỤC
// ==============================

// CORS - cho phép frontend kết nối
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Parse JSON body
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Phục vụ file ảnh upload tĩnh
app.use('/uploads', express.static(path.join(__dirname, '..', process.env.UPLOAD_PATH || 'uploads')));

// ==============================
// ROUTES
// ==============================
app.use('/api/auth',     require('./routes/auth'));
app.use('/api/user',     require('./routes/user'));
app.use('/api/diagnose', require('./routes/diagnose'));
app.use('/api/admin',    require('./routes/admin'));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'Smart Agri AI Backend',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// ==============================
// ERROR HANDLER TOÀN CỤC
// ==============================
app.use((err, req, res, next) => {
  console.error('[ERROR]', err.stack);

  // Multer error (upload)
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ success: false, message: 'File ảnh quá lớn. Tối đa 5MB.' });
  }

  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Lỗi máy chủ nội bộ.',
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Không tìm thấy API endpoint: ${req.method} ${req.path}` });
});

// ==============================
// START SERVER
// ==============================
app.listen(PORT, () => {
  console.log(`
  ╔══════════════════════════════════════╗
  ║   🌿 Smart Agri AI Backend Ready!   ║
  ║   Port  : ${PORT}                       ║
  ║   ENV   : ${process.env.NODE_ENV || 'development'}               ║
  ║   Health: http://localhost:${PORT}/api/health ║
  ╚══════════════════════════════════════╝
  `);
});

module.exports = app;
