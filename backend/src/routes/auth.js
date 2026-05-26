// src/routes/auth.js
const express = require('express');
const router = express.Router();
const { register, verifyOtp, login, forgotPassword, resetPassword } = require('../controllers/authController');

/**
 * Auth Routes - Không cần xác thực JWT
 */
router.post('/register',         register);        // Đăng ký, gửi OTP
router.post('/verify-otp',       verifyOtp);       // Xác thực OTP kích hoạt tài khoản
router.post('/login',            login);            // Đăng nhập
router.post('/forgot-password',  forgotPassword);  // Quên mật khẩu
router.post('/reset-password',   resetPassword);   // Đặt lại mật khẩu

module.exports = router;
