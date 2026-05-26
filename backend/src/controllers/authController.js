// src/controllers/authController.js
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../config/database');
const { sendOtpEmail } = require('../config/mailer');

// Tạo mã OTP ngẫu nhiên 6 số
const generateOtp = () => Math.floor(100000 + Math.random() * 900000).toString();

// Tạo JWT token
const signToken = (userId, role) =>
  jwt.sign({ userId, role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

/**
 * POST /api/auth/register
 * Bước 1: Nhận thông tin, gửi OTP
 */
const register = async (req, res) => {
  const { name, email, password, phone } = req.body;

  try {
    // Kiểm tra email đã tồn tại chưa
    const existing = await query('SELECT id, status FROM users WHERE email = $1', [email]);
    if (existing.rows.length > 0) {
      if (existing.rows[0].status === 'pending') {
        // Cho phép gửi lại OTP nếu chưa xác thực
      } else {
        return res.status(409).json({ success: false, message: 'Email này đã được đăng ký.' });
      }
    }

    // Hash mật khẩu
    const hashedPassword = await bcrypt.hash(password, 12);

    // Upsert user ở trạng thái pending
    if (existing.rows.length === 0) {
      await query(
        'INSERT INTO users (name, email, password, phone, role, status) VALUES ($1, $2, $3, $4, $5, $6)',
        [name, email, hashedPassword, phone, 'user', 'pending']
      );
    } else {
      await query(
        'UPDATE users SET name=$1, password=$2, phone=$3 WHERE email=$4',
        [name, hashedPassword, phone, email]
      );
    }

    // Xóa OTP cũ và tạo OTP mới
    await query('DELETE FROM otp_codes WHERE email = $1 AND type = $2', [email, 'register']);
    const otp = generateOtp();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 phút
    await query(
      'INSERT INTO otp_codes (email, code, type, expires_at) VALUES ($1, $2, $3, $4)',
      [email, otp, 'register', expiresAt]
    );

    // Gửi email OTP (nếu không cấu hình email thì bỏ qua lỗi)
    try {
      await sendOtpEmail(email, otp, 'register');
    } catch (mailErr) {
      console.warn('[MAIL] Không gửi được email OTP:', mailErr.message);
    }

    res.status(201).json({
      success: true,
      message: `Mã OTP đã được gửi tới ${email}. Kiểm tra hộp thư của bạn.`,
      // DEV ONLY - xóa dòng này khi production
      dev_otp: process.env.NODE_ENV === 'development' ? otp : undefined,
    });
  } catch (error) {
    console.error('[register]', error);
    res.status(500).json({ success: false, message: 'Lỗi máy chủ. Vui lòng thử lại.' });
  }
};

/**
 * POST /api/auth/verify-otp
 * Bước 2: Xác thực OTP và kích hoạt tài khoản
 */
const verifyOtp = async (req, res) => {
  const { email, otp } = req.body;

  try {
    const result = await query(
      'SELECT * FROM otp_codes WHERE email=$1 AND code=$2 AND type=$3 AND used=FALSE',
      [email, otp, 'register']
    );

    if (result.rows.length === 0) {
      return res.status(400).json({ success: false, message: 'Mã OTP không chính xác hoặc đã được sử dụng.' });
    }

    const otpRecord = result.rows[0];
    if (new Date() > new Date(otpRecord.expires_at)) {
      return res.status(400).json({ success: false, message: 'Mã OTP đã hết hạn (5 phút). Vui lòng đăng ký lại.' });
    }

    // Kích hoạt tài khoản
    await query('UPDATE users SET status=$1 WHERE email=$2', ['pending', email]); // pending = chờ admin duyệt
    await query('UPDATE otp_codes SET used=TRUE WHERE id=$1', [otpRecord.id]);

    // Ghi log
    await query(
      'INSERT INTO system_logs (type, action, description) VALUES ($1, $2, $3)',
      ['INFO', 'REGISTER', `Tài khoản ${email} đã xác thực OTP, chờ admin phê duyệt`]
    );

    res.json({
      success: true,
      message: 'Xác thực thành công! Tài khoản của bạn đang chờ quản trị viên phê duyệt.',
    });
  } catch (error) {
    console.error('[verifyOtp]', error);
    res.status(500).json({ success: false, message: 'Lỗi máy chủ.' });
  }
};

/**
 * POST /api/auth/login
 */
const login = async (req, res) => {
  const { email, password } = req.body;

  try {
    const result = await query('SELECT * FROM users WHERE email = $1', [email]);
    if (result.rows.length === 0) {
      return res.status(401).json({ success: false, message: 'Email hoặc mật khẩu không chính xác.' });
    }

    const user = result.rows[0];

    // Kiểm tra mật khẩu
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Email hoặc mật khẩu không chính xác.' });
    }

    // Kiểm tra trạng thái tài khoản
    if (user.status === 'pending') {
      return res.status(403).json({ success: false, message: 'Tài khoản của bạn đang chờ quản trị viên phê duyệt.' });
    }
    if (user.status === 'blocked') {
      return res.status(403).json({ success: false, message: 'Tài khoản đã bị khóa. Liên hệ quản trị viên.' });
    }

    const token = signToken(user.id, user.role);

    // Ghi log đăng nhập
    await query(
      'INSERT INTO system_logs (type, action, description, user_id, ip_address) VALUES ($1,$2,$3,$4,$5)',
      ['INFO', 'LOGIN', `Đăng nhập thành công: ${email}`, user.id, req.ip]
    );

    res.json({
      success: true,
      message: 'Đăng nhập thành công!',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        farm_name: user.farm_name,
        farm_location: user.farm_location,
        avatar_url: user.avatar_url,
      },
    });
  } catch (error) {
    console.error('[login]', error);
    res.status(500).json({ success: false, message: 'Lỗi máy chủ.' });
  }
};

/**
 * POST /api/auth/forgot-password
 * Gửi OTP đặt lại mật khẩu
 */
const forgotPassword = async (req, res) => {
  const { email } = req.body;

  try {
    const result = await query('SELECT id FROM users WHERE email=$1 AND status=$2', [email, 'active']);
    if (result.rows.length === 0) {
      // Trả về thành công để tránh user enumeration
      return res.json({ success: true, message: 'Nếu email tồn tại, mã OTP đã được gửi.' });
    }

    await query('DELETE FROM otp_codes WHERE email=$1 AND type=$2', [email, 'reset_password']);
    const otp = generateOtp();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
    await query(
      'INSERT INTO otp_codes (email, code, type, expires_at) VALUES ($1,$2,$3,$4)',
      [email, otp, 'reset_password', expiresAt]
    );

    try {
      await sendOtpEmail(email, otp, 'reset_password');
    } catch (mailErr) {
      console.warn('[MAIL]', mailErr.message);
    }

    res.json({
      success: true,
      message: 'Nếu email tồn tại, mã OTP đã được gửi.',
      dev_otp: process.env.NODE_ENV === 'development' ? otp : undefined,
    });
  } catch (error) {
    console.error('[forgotPassword]', error);
    res.status(500).json({ success: false, message: 'Lỗi máy chủ.' });
  }
};

/**
 * POST /api/auth/reset-password
 */
const resetPassword = async (req, res) => {
  const { email, otp, newPassword } = req.body;

  try {
    const result = await query(
      'SELECT * FROM otp_codes WHERE email=$1 AND code=$2 AND type=$3 AND used=FALSE',
      [email, otp, 'reset_password']
    );

    if (result.rows.length === 0 || new Date() > new Date(result.rows[0].expires_at)) {
      return res.status(400).json({ success: false, message: 'OTP không hợp lệ hoặc đã hết hạn.' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await query('UPDATE users SET password=$1, updated_at=NOW() WHERE email=$2', [hashedPassword, email]);
    await query('UPDATE otp_codes SET used=TRUE WHERE id=$1', [result.rows[0].id]);

    res.json({ success: true, message: 'Đổi mật khẩu thành công!' });
  } catch (error) {
    console.error('[resetPassword]', error);
    res.status(500).json({ success: false, message: 'Lỗi máy chủ.' });
  }
};

module.exports = { register, verifyOtp, login, forgotPassword, resetPassword };
