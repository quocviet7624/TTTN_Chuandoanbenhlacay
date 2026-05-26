// src/routes/admin.js
const express = require('express');
const router = express.Router();
const { authenticate, requireAdmin } = require('../middleware/auth');
const admin = require('../controllers/adminController');

// Tất cả routes admin cần cả JWT lẫn quyền Admin
router.use(authenticate, requireAdmin);

// Dashboard thống kê
router.get('/stats', admin.getStats);

// Quản lý người dùng
router.get('/users',             admin.getAllUsers);
router.get('/users/pending',     admin.getPendingUsers);
router.put('/users/:id/approve', admin.approveUser);
router.put('/users/:id/block',   admin.toggleBlockUser);

// Danh mục bệnh cây
router.get('/diseases',     admin.getDiseases);
router.post('/diseases',    admin.createDisease);
router.delete('/diseases/:id', admin.deleteDisease);

// System Prompt AI
router.get('/prompt', admin.getActivePrompt);
router.put('/prompt', admin.updatePrompt);

// Audit Logs
router.get('/logs', admin.getLogs);

module.exports = router;
