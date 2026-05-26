// src/middleware/auth.js
const jwt = require('jsonwebtoken');
const { query } = require('../config/database');

/**
 * Xác thực JWT Token từ header Authorization
 */
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Không có token xác thực. Vui lòng đăng nhập lại.' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Kiểm tra user vẫn còn tồn tại và chưa bị khóa
    const result = await query(
      'SELECT id, name, email, role, status FROM users WHERE id = $1',
      [decoded.userId]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ success: false, message: 'Tài khoản không tồn tại.' });
    }

    const user = result.rows[0];
    if (user.status === 'blocked') {
      return res.status(403).json({ success: false, message: 'Tài khoản đã bị khóa. Liên hệ quản trị viên.' });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' });
    }
    return res.status(401).json({ success: false, message: 'Token không hợp lệ.' });
  }
};

/**
 * Middleware kiểm tra quyền Admin
 */
const requireAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Bạn không có quyền truy cập chức năng này.' });
  }
  next();
};

module.exports = { authenticate, requireAdmin };
