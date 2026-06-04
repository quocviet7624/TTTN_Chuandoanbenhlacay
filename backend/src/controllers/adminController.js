// src/controllers/adminController.js
const { query } = require('../config/database');

const getStats = async (req, res) => {
  try {
    const [diagnosesCount, usersCount, diseasesCount, accuracyResult, pendingCount] = await Promise.all([
      query('SELECT COUNT(*) FROM diagnoses'),
      query("SELECT COUNT(*) FROM users WHERE role='user'"),
      query('SELECT COUNT(*) FROM diseases'),
      query('SELECT AVG(confidence) as avg_confidence FROM diagnoses WHERE confidence IS NOT NULL'),
      query("SELECT COUNT(*) FROM users WHERE status='pending_approval' AND role='user'"),
    ]);

    const recentDiagnoses = await query(
      `SELECT d.id, u.email, d.plant_type, d.disease_name, d.severity_label, d.confidence, d.created_at
       FROM diagnoses d
       JOIN users u ON d.user_id = u.id
       ORDER BY d.created_at DESC
       LIMIT 10`
    );

    res.json({
      success: true,
      data: {
        totalDiagnoses:   parseInt(diagnosesCount.rows[0].count),
        totalUsers:       parseInt(usersCount.rows[0].count),
        totalDiseases:    parseInt(diseasesCount.rows[0].count),
        avgAccuracy:      parseFloat(accuracyResult.rows[0].avg_confidence || 0).toFixed(1),
        pendingApprovals: parseInt(pendingCount.rows[0].count),
        recentDiagnoses:  recentDiagnoses.rows,
      },
    });
  } catch (error) {
    console.error('[getStats]', error);
    res.status(500).json({ success: false, message: 'Lỗi tải thống kê.' });
  }
};

const getAllUsers = async (req, res) => {
  const { page = 1, limit = 20, status, role, search } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);

  try {
    let conditions = ["role != 'admin'"];
    let params = [];
    let idx = 1;

    if (status) { conditions.push(`status=$${idx++}`); params.push(status); }
    if (role)   { conditions.push(`role=$${idx++}`);   params.push(role); }
    if (search) {
      conditions.push(`(name ILIKE $${idx} OR email ILIKE $${idx})`);
      params.push(`%${search}%`); idx++;
    }

    const where = 'WHERE ' + conditions.join(' AND ');

    const [data, count] = await Promise.all([
      query(
        `SELECT id, name, email, phone, role, status, farm_name, farm_location, created_at
         FROM users ${where}
         ORDER BY created_at DESC
         LIMIT $${idx} OFFSET $${idx + 1}`,
        [...params, parseInt(limit), offset]
      ),
      query(`SELECT COUNT(*) FROM users ${where}`, params),
    ]);

    res.json({
      success: true,
      data: data.rows,
      pagination: { total: parseInt(count.rows[0].count), page: parseInt(page), limit: parseInt(limit) },
    });
  } catch (error) {
    console.error('[getAllUsers]', error);
    res.status(500).json({ success: false, message: 'Lỗi tải danh sách.' });
  }
};

const getPendingUsers = async (req, res) => {
  try {
    const result = await query(
      `SELECT id, name, email, phone, created_at
       FROM users
       WHERE status='pending_approval' AND role='user'
       ORDER BY created_at ASC`
    );
    res.json({ success: true, data: result.rows });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi máy chủ.' });
  }
};

const approveUser = async (req, res) => {
  try {
    const result = await query(
      `UPDATE users SET status='active', updated_at=NOW()
       WHERE id=$1 AND status='pending_approval'
       RETURNING email`,
      [req.params.id]
    );
    if (result.rows.length === 0)
      return res.status(404).json({ success: false, message: 'Không tìm thấy hoặc đã được duyệt.' });

    await query(
      'INSERT INTO system_logs (type, action, description, user_id) VALUES ($1,$2,$3,$4)',
      ['INFO', 'APPROVE_USER', `Admin duyệt tài khoản: ${result.rows[0].email}`, req.user.id]
    );

    res.json({ success: true, message: `Đã duyệt tài khoản ${result.rows[0].email}!` });
  } catch (error) {
    console.error('[approveUser]', error);
    res.status(500).json({ success: false, message: 'Lỗi máy chủ.' });
  }
};

const toggleBlockUser = async (req, res) => {
  try {
    const current = await query(
      "SELECT status, email FROM users WHERE id=$1 AND role!='admin'",
      [req.params.id]
    );
    if (current.rows.length === 0)
      return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng.' });

    const newStatus = current.rows[0].status === 'blocked' ? 'active' : 'blocked';
    await query("UPDATE users SET status=$1, updated_at=NOW() WHERE id=$2", [newStatus, req.params.id]);

    await query(
      'INSERT INTO system_logs (type, action, description, user_id) VALUES ($1,$2,$3,$4)',
      ['WARN', 'TOGGLE_BLOCK',
       `Admin ${newStatus === 'blocked' ? 'khóa' : 'mở khóa'} tài khoản: ${current.rows[0].email}`,
       req.user.id]
    );

    res.json({ success: true, message: `Tài khoản đã được ${newStatus === 'blocked' ? 'khóa' : 'mở khóa'}.`, newStatus });
  } catch (error) {
    console.error('[toggleBlockUser]', error);
    res.status(500).json({ success: false, message: 'Lỗi máy chủ.' });
  }
};

const changeUserRole = async (req, res) => {
  const { role } = req.body;
  if (!['admin', 'user'].includes(role))
    return res.status(400).json({ success: false, message: 'Role không hợp lệ. Chỉ chấp nhận: admin, user.' });

  try {
    const result = await query(
      "UPDATE users SET role=$1, updated_at=NOW() WHERE id=$2 AND id!=$3 RETURNING email, role",
      [role, req.params.id, req.user.id]
    );
    if (result.rows.length === 0)
      return res.status(404).json({ success: false, message: 'Không tìm thấy hoặc không thể tự đổi quyền.' });

    await query(
      'INSERT INTO system_logs (type, action, description, user_id) VALUES ($1,$2,$3,$4)',
      ['WARN', 'CHANGE_ROLE', `Admin đổi quyền ${result.rows[0].email} → ${role}`, req.user.id]
    );

    res.json({ success: true, message: `Đã đổi quyền thành "${role}" thành công.` });
  } catch (error) {
    console.error('[changeUserRole]', error);
    res.status(500).json({ success: false, message: 'Lỗi máy chủ.' });
  }
};

const getDiseases = async (req, res) => {
  try {
    const result = await query('SELECT * FROM diseases ORDER BY plant_type, name_vi');
    res.json({ success: true, data: result.rows });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi tải danh mục bệnh.' });
  }
};

const createDisease = async (req, res) => {
  const { name_vi, scientific_name, plant_type, description, symptoms, treatments, severity_default } = req.body;
  if (!name_vi || !plant_type)
    return res.status(400).json({ success: false, message: 'Tên bệnh và loại cây là bắt buộc.' });

  try {
    const result = await query(
      `INSERT INTO diseases (name_vi, scientific_name, plant_type, description, symptoms, treatments, severity_default)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [name_vi, scientific_name || null, plant_type, description || null, symptoms || null, treatments || null, severity_default || 'Nhẹ']
    );
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('[createDisease]', error);
    res.status(500).json({ success: false, message: 'Lỗi thêm bệnh.' });
  }
};

const deleteDisease = async (req, res) => {
  try {
    const result = await query('DELETE FROM diseases WHERE id=$1 RETURNING id', [req.params.id]);
    if (result.rows.length === 0)
      return res.status(404).json({ success: false, message: 'Không tìm thấy bệnh.' });
    res.json({ success: true, message: 'Đã xóa bệnh khỏi danh mục.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi xóa bệnh.' });
  }
};

const getActivePrompt = async (req, res) => {
  try {
    const result = await query('SELECT * FROM system_prompts WHERE is_active=TRUE ORDER BY updated_at DESC LIMIT 1');
    res.json({ success: true, data: result.rows[0] || null });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi tải prompt.' });
  }
};

const updatePrompt = async (req, res) => {
  const { content, title } = req.body;
  if (!content || !content.trim())
    return res.status(400).json({ success: false, message: 'Nội dung prompt không được để trống.' });

  try {
    await query('UPDATE system_prompts SET is_active=FALSE');
    const result = await query(
      `INSERT INTO system_prompts (title, content, is_active, updated_by, updated_at)
       VALUES ($1,$2,TRUE,$3,NOW()) RETURNING *`,
      [title || 'Prompt cập nhật', content, req.user.id]
    );
    await query(
      'INSERT INTO system_logs (type, action, description, user_id) VALUES ($1,$2,$3,$4)',
      ['INFO', 'UPDATE_PROMPT', 'Admin cập nhật System Prompt AI', req.user.id]
    );
    res.json({ success: true, message: 'Đã lưu cấu hình Prompt mới!', data: result.rows[0] });
  } catch (error) {
    console.error('[updatePrompt]', error);
    res.status(500).json({ success: false, message: 'Lỗi lưu prompt.' });
  }
};

const getLogs = async (req, res) => {
  const { page = 1, limit = 100, type } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);

  try {
    let params = [];
    let whereClause = '';
    if (type) { whereClause = 'WHERE l.type=$1'; params.push(type); }

    const result = await query(
      `SELECT l.id, l.type, l.action, l.description, l.ip_address, l.created_at,
              u.name as user_name, u.email as user_email
       FROM system_logs l
       LEFT JOIN users u ON l.user_id = u.id
       ${whereClause}
       ORDER BY l.created_at DESC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, parseInt(limit), offset]
    );

    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error('[getLogs]', error);
    res.status(500).json({ success: false, message: 'Lỗi tải logs.' });
  }
};

module.exports = {
  getStats, getAllUsers, getPendingUsers, approveUser, toggleBlockUser, changeUserRole,
  getDiseases, createDisease, deleteDisease,
  getActivePrompt, updatePrompt,
  getLogs,
};