// src/controllers/userController.js
const bcrypt = require('bcryptjs');
const { query } = require('../config/database');

/**
 * GET /api/user/profile
 */
const getProfile = async (req, res) => {
  try {
    const result = await query(
      'SELECT id, name, email, phone, role, status, farm_name, farm_location, avatar_url, created_at FROM users WHERE id=$1',
      [req.user.id]
    );
    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi máy chủ.' });
  }
};

/**
 * PUT /api/user/profile
 */
const updateProfile = async (req, res) => {
  const { name, phone, farm_name, farm_location } = req.body;

  try {
    const result = await query(
      `UPDATE users SET name=$1, phone=$2, farm_name=$3, farm_location=$4, updated_at=NOW()
       WHERE id=$5
       RETURNING id, name, email, phone, farm_name, farm_location`,
      [name, phone, farm_name, farm_location, req.user.id]
    );

    res.json({ success: true, message: 'Cập nhật hồ sơ thành công!', data: result.rows[0] });
  } catch (error) {
    console.error('[updateProfile]', error);
    res.status(500).json({ success: false, message: 'Lỗi cập nhật hồ sơ.' });
  }
};

/**
 * PUT /api/user/change-password
 * Đổi mật khẩu (yêu cầu nhập mật khẩu cũ)
 */
const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  try {
    const result = await query('SELECT password FROM users WHERE id=$1', [req.user.id]);
    const user = result.rows[0];

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Mật khẩu hiện tại không đúng.' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'Mật khẩu mới phải có ít nhất 6 ký tự.' });
    }

    const hashed = await bcrypt.hash(newPassword, 12);
    await query('UPDATE users SET password=$1, updated_at=NOW() WHERE id=$2', [hashed, req.user.id]);

    await query(
      'INSERT INTO system_logs (type, action, description, user_id) VALUES ($1,$2,$3,$4)',
      ['INFO', 'CHANGE_PASSWORD', `Người dùng ${req.user.email} đổi mật khẩu thành công`, req.user.id]
    );

    res.json({ success: true, message: 'Đổi mật khẩu thành công!' });
  } catch (error) {
    console.error('[changePassword]', error);
    res.status(500).json({ success: false, message: 'Lỗi máy chủ.' });
  }
};

module.exports = { getProfile, updateProfile, changePassword };
