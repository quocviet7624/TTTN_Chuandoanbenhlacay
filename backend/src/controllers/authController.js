// src/controllers/authController.js
const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');
const { query } = require('../config/database');

const writeLog = async (type, action, description, userId = null) => {
  try {
    await query(
      'INSERT INTO system_logs (type, action, description, user_id) VALUES ($1,$2,$3,$4)',
      [type, action, description, userId]
    );
  } catch (_) {}
};

// POST /api/auth/register
const register = async (req, res) => {
  const { name, email, password, phone } = req.body;

  if (!name || !email || !password)
    return res.status(400).json({ success: false, message: 'Vui lòng điền đầy đủ: tên, email, mật khẩu.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return res.status(400).json({ success: false, message: 'Email không hợp lệ.' });
  if (password.length < 6)
    return res.status(400).json({ success: false, message: 'Mật khẩu phải có ít nhất 6 ký tự.' });

  try {
    const existing = await query(
      'SELECT id FROM users WHERE email = $1',
      [email.toLowerCase().trim()]
    );

    if (existing.rows.length > 0) {
      return res.status(409).json({ success: false, message: 'Email này đã được đăng ký. Vui lòng đăng nhập.' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    await query(
      `INSERT INTO users (name, email, password, phone, role, status)
       VALUES ($1, $2, $3, $4, 'user', 'active')`,
      [name, email.toLowerCase().trim(), hashedPassword, phone || null]
    );

    await writeLog('INFO', 'REGISTER', `Đăng ký mới: ${email}`);

    res.status(201).json({
      success: true,
      message: 'Đăng ký thành công! Bạn có thể đăng nhập ngay.',
    });
  } catch (error) {
    console.error('[register]', error);
    res.status(500).json({ success: false, message: 'Lỗi máy chủ khi đăng ký.' });
  }
};

// POST /api/auth/login
const login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ success: false, message: 'Vui lòng nhập email và mật khẩu.' });

  try {
    const result = await query(
      'SELECT id, name, email, password, role, status, phone, farm_name, farm_location FROM users WHERE email = $1',
      [email.toLowerCase().trim()]
    );

    if (result.rows.length === 0)
      return res.status(401).json({ success: false, message: 'Email hoặc mật khẩu không đúng.' });

    const user = result.rows[0];

    if (user.status === 'blocked')
      return res.status(403).json({ success: false, message: 'Tài khoản đã bị khóa. Liên hệ quản trị viên.' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      await writeLog('WARN', 'LOGIN_FAILED', `Đăng nhập thất bại: ${email}`);
      return res.status(401).json({ success: false, message: 'Email hoặc mật khẩu không đúng.' });
    }

    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET || 'smart_agri_secret_key_dev',
      { expiresIn: '7d' }
    );

    await writeLog('INFO', 'LOGIN', `Đăng nhập thành công: ${email}`, user.id);

    res.json({
      success: true,
      message: 'Đăng nhập thành công!',
      token,
      user: {
        id: user.id, name: user.name, email: user.email,
        role: user.role, phone: user.phone,
        farm_name: user.farm_name, farm_location: user.farm_location,
      },
    });
  } catch (error) {
    console.error('[login]', error);
    res.status(500).json({ success: false, message: 'Lỗi máy chủ khi đăng nhập.' });
  }
};

module.exports = { register, login };