// src/routes/user.js
const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { getProfile, updateProfile, changePassword } = require('../controllers/userController');

// Tất cả routes user đều cần JWT
router.use(authenticate);

router.get('/profile',         getProfile);     // Xem hồ sơ
router.put('/profile',         updateProfile);  // Cập nhật hồ sơ
router.put('/change-password', changePassword); // Đổi mật khẩu

module.exports = router;

// ============================================

// src/routes/diagnose.js  (đặt inline ở đây cho tiện)
