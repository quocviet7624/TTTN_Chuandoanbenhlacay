// src/controllers/adminController.js
const { query } = require('../config/database');

/**
 * GET /api/admin/stats
 * Thống kê tổng quan dashboard
 */
const getStats = async (req, res) => {
  try {
    const [diagnosesCount, usersCount, diseasesCount, accuracyResult, pendingCount] = await Promise.all([
      query('SELECT COUNT(*) FROM diagnoses'),
      query("SELECT COUNT(*) FROM users WHERE role='user'"),
      query('SELECT COUNT(*) FROM diseases'),
      query('SELECT AVG(confidence) as avg_confidence FROM diagnoses WHERE confidence IS NOT NULL'),
      query("SELECT COUNT(*) FROM users WHERE status='pending' AND role='user'"),
    ]);

    // Ca bệnh gần đây nhất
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
        totalDiagnoses: parseInt(diagnosesCount.rows[0].count),
        totalUsers: parseInt(usersCount.rows[0].count),
        totalDiseases: parseInt(diseasesCount.rows[0].count),
        avgAccuracy: parseFloat(accuracyResult.rows[0].avg_confidence || 0).toFixed(1),
        pendingApprovals: parseInt(pendingCount.rows[0].count),
        recentDiagnoses: recentDiagnoses.rows,
      },
    });
  } catch (error) {
    console.error('[getStats]', error);
    res.status(500).json({ success: false, message: 'Lỗi tải thống kê.' });
  }
};

/**
 * GET /api/admin/users
 * Danh sách tất cả người dùng
 */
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

    const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';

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

/**
 * GET /api/admin/users/pending
 * Danh sách chờ duyệt
 */
const getPendingUsers = async (req, res) => {
  try {
    const result = await query(
      "SELECT id, name, email, phone, created_at FROM users WHERE status='pending' AND role='user' ORDER BY created_at ASC"
    );
    res.json({ success: true, data: result.rows });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi máy chủ.' });
  }
};

/**
 * PUT /api/admin/users/:id/approve
 * Duyệt tài khoản
 */
const approveUser = async (req, res) => {
  try {
    const result = await query(
      "UPDATE users SET status='active', updated_at=NOW() WHERE id=$1 AND status='pending' RETURNING email",
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy hoặc tài khoản đã được duyệt.' });
    }

    await query(
      'INSERT INTO system_logs (type, action, description, user_id) VALUES ($1,$2,$3,$4)',
      ['INFO', 'APPROVE_USER', `Admin duyệt tài khoản: ${result.rows[0].email}`, req.user.id]
    );

    res.json({ success: true, message: `Đã duyệt tài khoản ${result.rows[0].email} thành công!` });
  } catch (error) {
    console.error('[approveUser]', error);
    res.status(500).json({ success: false, message: 'Lỗi máy chủ.' });
  }
};

/**
 * PUT /api/admin/users/:id/block
 * Khóa/mở khóa tài khoản
 */
const toggleBlockUser = async (req, res) => {
  try {
    const current = await query("SELECT status, email FROM users WHERE id=$1 AND role!='admin'", [req.params.id]);
    if (current.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng.' });
    }

    const newStatus = current.rows[0].status === 'blocked' ? 'active' : 'blocked';
    await query("UPDATE users SET status=$1, updated_at=NOW() WHERE id=$2", [newStatus, req.params.id]);

    await query(
      'INSERT INTO system_logs (type, action, description, user_id) VALUES ($1,$2,$3,$4)',
      ['WARN', 'TOGGLE_BLOCK', `Admin ${newStatus === 'blocked' ? 'khóa' : 'mở khóa'} tài khoản: ${current.rows[0].email}`, req.user.id]
    );

    res.json({ success: true, message: `Tài khoản đã được ${newStatus === 'blocked' ? 'khóa' : 'mở khóa'}.`, newStatus });
  } catch (error) {
    console.error('[toggleBlockUser]', error);
    res.status(500).json({ success: false, message: 'Lỗi máy chủ.' });
  }
};

/**
 * GET /api/admin/diseases
 */
const getDiseases = async (req, res) => {
  try {
    const result = await query('SELECT * FROM diseases ORDER BY plant_type, name_vi');
    res.json({ success: true, data: result.rows });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi tải danh mục bệnh.' });
  }
};

/**
 * POST /api/admin/diseases
 */
const createDisease = async (req, res) => {
  const { name_vi, scientific_name, plant_type, description, symptoms, treatments, severity_default } = req.body;

  try {
    const result = await query(
      `INSERT INTO diseases (name_vi, scientific_name, plant_type, description, symptoms, treatments, severity_default)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [name_vi, scientific_name, plant_type, description, symptoms, treatments, severity_default || 'Nhẹ']
    );
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('[createDisease]', error);
    res.status(500).json({ success: false, message: 'Lỗi thêm bệnh.' });
  }
};

/**
 * DELETE /api/admin/diseases/:id
 */
const deleteDisease = async (req, res) => {
  try {
    await query('DELETE FROM diseases WHERE id=$1', [req.params.id]);
    res.json({ success: true, message: 'Đã xóa bệnh khỏi danh mục.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi xóa bệnh.' });
  }
};

/**
 * GET /api/admin/prompt
 */
const getActivePrompt = async (req, res) => {
  try {
    const result = await query('SELECT * FROM system_prompts WHERE is_active=TRUE LIMIT 1');
    res.json({ success: true, data: result.rows[0] || null });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi tải prompt.' });
  }
};

/**
 * PUT /api/admin/prompt
 */
const updatePrompt = async (req, res) => {
  const { content, title } = req.body;

  try {
    // Deactivate all, then upsert active
    await query('UPDATE system_prompts SET is_active=FALSE');
    const result = await query(
      `INSERT INTO system_prompts (title, content, is_active, updated_by, updated_at)
       VALUES ($1,$2,TRUE,$3,NOW())
       RETURNING *`,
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

/**
 * GET /api/admin/logs
 */
const getLogs = async (req, res) => {
  const { page = 1, limit = 50, type } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);

  try {
    let conditions = [];
    let params = [];
    if (type) { conditions.push(`l.type=$1`); params.push(type); }

    const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';

    const result = await query(
      `SELECT l.id, l.type, l.action, l.description, l.ip_address, l.created_at,
              u.name as user_name, u.email as user_email
       FROM system_logs l
       LEFT JOIN users u ON l.user_id = u.id
       ${where}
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
  getStats, getAllUsers, getPendingUsers, approveUser, toggleBlockUser,
  getDiseases, createDisease, deleteDisease,
  getActivePrompt, updatePrompt,
  getLogs,
};
