// src/controllers/diagnoseController.js
const { query } = require('../config/database');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Cấu hình Multer lưu ảnh upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = process.env.UPLOAD_PATH || './uploads';
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `leaf-${unique}${path.extname(file.originalname)}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Chỉ chấp nhận file ảnh!'), false);
  },
});

/**
 * POST /api/diagnose
 * Upload ảnh lá cây (Frontend sẽ gọi Groq API riêng, sau đó gửi kết quả về đây để lưu)
 */
const uploadImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Vui lòng chọn ảnh để tải lên.' });
    }

    const imageUrl = `/uploads/${req.file.filename}`;

    res.json({
      success: true,
      message: 'Upload ảnh thành công!',
      imageUrl,
    });
  } catch (error) {
    console.error('[uploadImage]', error);
    res.status(500).json({ success: false, message: 'Lỗi khi upload ảnh.' });
  }
};

/**
 * POST /api/diagnose/save
 * Lưu kết quả chẩn đoán AI vào CSDL
 */
const saveDiagnosis = async (req, res) => {
  const { imageUrl, plant_type, disease_name, scientific_name, confidence, severity_label, symptoms, treatment, raw_response } = req.body;

  try {
    const result = await query(
      `INSERT INTO diagnoses 
       (user_id, image_url, plant_type, disease_name, scientific_name, confidence, severity_label, symptoms, treatment, raw_response)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING id, created_at`,
      [
        req.user.id,
        imageUrl,
        plant_type,
        disease_name,
        scientific_name,
        confidence,
        severity_label,
        symptoms,   // TEXT[]
        treatment,  // TEXT[]
        raw_response ? JSON.stringify(raw_response) : null,
      ]
    );

    // Ghi log
    await query(
      'INSERT INTO system_logs (type, action, description, user_id) VALUES ($1,$2,$3,$4)',
      ['INFO', 'AI_DIAGNOSE', `Chẩn đoán: ${plant_type} - ${disease_name} (${confidence}%)`, req.user.id]
    );

    res.status(201).json({
      success: true,
      message: 'Đã lưu kết quả chẩn đoán.',
      diagnosisId: result.rows[0].id,
      createdAt: result.rows[0].created_at,
    });
  } catch (error) {
    console.error('[saveDiagnosis]', error);
    res.status(500).json({ success: false, message: 'Lỗi lưu kết quả chẩn đoán.' });
  }
};

/**
 * GET /api/diagnose/history
 * Lấy lịch sử chẩn đoán của user hiện tại
 */
const getHistory = async (req, res) => {
  const { page = 1, limit = 10, from, to } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);

  try {
    let conditions = ['user_id = $1'];
    let params = [req.user.id];
    let idx = 2;

    if (from) { conditions.push(`created_at >= $${idx++}`); params.push(from); }
    if (to)   { conditions.push(`created_at <= $${idx++}`); params.push(to); }

    const whereClause = conditions.join(' AND ');

    const [dataResult, countResult] = await Promise.all([
      query(
        `SELECT id, image_url, plant_type, disease_name, severity_label, confidence, created_at
         FROM diagnoses WHERE ${whereClause}
         ORDER BY created_at DESC
         LIMIT $${idx} OFFSET $${idx + 1}`,
        [...params, parseInt(limit), offset]
      ),
      query(`SELECT COUNT(*) FROM diagnoses WHERE ${whereClause}`, params),
    ]);

    res.json({
      success: true,
      data: dataResult.rows,
      pagination: {
        total: parseInt(countResult.rows[0].count),
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(countResult.rows[0].count / limit),
      },
    });
  } catch (error) {
    console.error('[getHistory]', error);
    res.status(500).json({ success: false, message: 'Lỗi tải lịch sử.' });
  }
};

/**
 * GET /api/diagnose/:id
 * Chi tiết một ca chẩn đoán
 */
const getDiagnosisById = async (req, res) => {
  try {
    const result = await query(
      'SELECT * FROM diagnoses WHERE id=$1 AND user_id=$2',
      [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy bản ghi.' });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('[getDiagnosisById]', error);
    res.status(500).json({ success: false, message: 'Lỗi máy chủ.' });
  }
};

module.exports = { upload, uploadImage, saveDiagnosis, getHistory, getDiagnosisById };
