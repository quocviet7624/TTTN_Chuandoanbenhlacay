const bcrypt = require('bcryptjs');
const { query } = require('../config/database');

// GET /api/user/profile
const getProfile = async (req, res) => {
  try {
    const result = await query(
      'SELECT id, name, email, phone, role, status, farm_name, farm_location, avatar_url, created_at FROM users WHERE id=$1',
      [req.user.id] // Đảm bảo lấy .id khớp với dữ liệu từ middleware giải mã
    );
    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('[GET PROFILE ERROR]', error);
    res.status(500).json({ success: false, message: 'Lỗi lấy thông tin hồ sơ.' });
  }
};

// PUT /api/user/profile
const updateProfile = async (req, res) => {
  // Chống lỗi undefined hoặc null truyền vào database gây lỗi cú pháp Postgres
  const name = req.body.name || '';
  const phone = req.body.phone || '';
  const farm_name = req.body.farm_name || '';
  const farm_location = req.body.farm_location || '';

  try {
    const result = await query(
      `UPDATE users 
       SET name=$1, phone=$2, farm_name=$3, farm_location=$4, updated_at=NOW()
       WHERE id=$5
       RETURNING id, name, email, phone, role, status, farm_name, farm_location, avatar_url, created_at`,
      [name, phone, farm_name, farm_location, req.user.id] // Dùng chuẩn req.user.id
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản để cập nhật.' });
    }
    
    // Trả về data object sạch để đồng bộ thẳng vào LocalStorage Frontend
    res.json({ success: true, message: 'Cập nhật hồ sơ thành công!', data: result.rows[0] });
  } catch (error) {
    console.error('[UPDATE PROFILE ERROR]', error);
    res.status(500).json({ success: false, message: 'Lỗi cập nhật hồ sơ từ máy chủ.' });
  }
};

// PUT /api/user/change-password
const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ success: false, message: 'Vui lòng nhập đủ mật khẩu hiện tại và mật khẩu mới.' });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ success: false, message: 'Mật khẩu mới phải có ít nhất 6 ký tự.' });
  }

  try {
    const result = await query('SELECT password FROM users WHERE id=$1', [req.user.id]);
    const isMatch = await bcrypt.compare(currentPassword, result.rows[0].password);

    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Mật khẩu hiện tại không khớp.' });
    }

    const hashed = await bcrypt.hash(newPassword, 12);
    await query('UPDATE users SET password=$1, updated_at=NOW() WHERE id=$2', [hashed, req.user.id]);

    // Ghi log hoạt động hệ thống (nếu dự án của bạn có bảng này, không thì xóa bớt đoạn log này đi)
    try {
      await query(
        'INSERT INTO system_logs (type, action, description, user_id) VALUES ($1,$2,$3,$4)',
        ['INFO', 'CHANGE_PASSWORD', `Người dùng đổi mật khẩu`, req.user.id]
      );
    } catch(logErr) { console.log("Bỏ qua log hệ thống nếu không dùng"); }

    res.json({ success: true, message: 'Đổi mật khẩu thành công!' });
  } catch (error) {
    console.error('[CHANGE PASSWORD ERROR]', error);
    res.status(500).json({ success: false, message: 'Lỗi máy chủ khi đổi mật khẩu.' });
  }
};

module.exports = { getProfile, updateProfile, changePassword };