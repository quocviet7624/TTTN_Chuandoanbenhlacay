// src/controllers/diagnoseController.js
const fs   = require('fs');
const path = require('path');
const { query } = require('../config/database');

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL   = 'meta-llama/llama-4-scout-17b-16e-instruct'; // ✅ model mới nhất hỗ trợ vision

const DEFAULT_PROMPT = `Bạn là một chuyên gia nông nghiệp hàng đầu với 20 năm kinh nghiệm chuyên về bệnh học thực vật.
Hãy phân tích hình ảnh lá cây này thật kỹ và trả về một chuỗi JSON DUY NHẤT có cấu trúc chính xác như sau, không chứa thêm bất kỳ đoạn text hay ký tự markdown nào:
{
  "plant_type": "Tên loại cây",
  "disease_name": "Tên bệnh tiếng Việt (hoặc 'Khỏe mạnh')",
  "scientific_name": "Tên khoa học tác nhân gây bệnh",
  "confidence": 95,
  "severity_label": "Không có / Nhẹ / Trung bình / Nghiêm trọng",
  "symptoms": ["Triệu chứng 1", "Triệu chứng 2"],
  "treatment": ["Bước điều trị 1 kèm tên thuốc", "Bước điều trị 2"]
}`;

// POST /api/diagnose
const analyzeImage = async (req, res) => {
  if (!req.file)
    return res.status(400).json({ success: false, message: 'Vui lòng tải lên file ảnh.' });

  const groqApiKey = process.env.GROQ_API_KEY;
  if (!groqApiKey)
    return res.status(500).json({ success: false, message: 'Chưa cấu hình GROQ_API_KEY trong .env' });

  try {
    const imageBuffer = fs.readFileSync(req.file.path);
    const base64Image = imageBuffer.toString('base64');

    // Groq vision chỉ hỗ trợ jpeg/png — ép mime về image/jpeg nếu là webp
    const mimeType = req.file.mimetype === 'image/webp' ? 'image/jpeg' : req.file.mimetype;

    // Lấy prompt từ DB hoặc dùng mặc định
    let systemPrompt = DEFAULT_PROMPT;
    try {
      const promptResult = await query('SELECT content FROM system_prompts WHERE is_active = TRUE LIMIT 1');
      if (promptResult.rows.length > 0) systemPrompt = promptResult.rows[0].content;
    } catch (_) {}

    const groqResponse = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type':  'application/json',
        'Authorization': `Bearer ${groqApiKey}`,
      },
      body: JSON.stringify({
        model:       GROQ_MODEL,
        max_tokens:  1000,
        temperature: 0.2,
        messages: [{
          role: 'user',
          content: [
            { type: 'image_url', image_url: { url: `data:${mimeType};base64,${base64Image}` } },
            { type: 'text', text: systemPrompt },
          ],
        }],
      }),
    });

    if (!groqResponse.ok) {
      const errText = await groqResponse.text();
      console.error('[Groq API Error]', groqResponse.status, errText);
      throw new Error(`Groq API lỗi: ${groqResponse.status} - ${errText}`);
    }

    const groqData  = await groqResponse.json();
    const rawText   = groqData.choices?.[0]?.message?.content || '';
    const cleanJson = rawText.replace(/```json|```/g, '').trim();
    const aiResult  = JSON.parse(cleanJson);

    // Lưu vào DB
    const imageUrl = `/uploads/${req.file.filename}`;
    const saved = await query(
      `INSERT INTO diagnoses (user_id, image_url, plant_type, disease_name, scientific_name, confidence, severity_label, symptoms, treatment, ai_raw)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
      [
        req.user.id, imageUrl,
        aiResult.plant_type, aiResult.disease_name, aiResult.scientific_name,
        aiResult.confidence, aiResult.severity_label,
        JSON.stringify(aiResult.symptoms), JSON.stringify(aiResult.treatment),
        rawText,
      ]
    );

    await query(
      'INSERT INTO system_logs (type, action, description, user_id) VALUES ($1,$2,$3,$4)',
      ['INFO', 'DIAGNOSE', `Chẩn đoán: ${aiResult.disease_name} trên ${aiResult.plant_type}`, req.user.id]
    );

    res.json({ success: true, data: { ...aiResult, id: saved.rows[0].id, image_url: imageUrl } });

  } catch (error) {
    console.error('[analyzeImage]', error);
    if (error instanceof SyntaxError)
      return res.status(422).json({ success: false, message: 'AI trả về định dạng không hợp lệ. Vui lòng thử lại với ảnh rõ nét hơn.' });
    res.status(500).json({ success: false, message: error.message || 'Lỗi phân tích ảnh.' });
  }
};

// GET /api/diagnose/history
const getHistory = async (req, res) => {
  const { page = 1, limit = 20, date } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);

  try {
    let conditions = ['user_id = $1'];
    let params = [req.user.id];
    let idx = 2;

    if (date) {
      conditions.push(`DATE(created_at) = $${idx++}`);
      params.push(date);
    }

    const where = 'WHERE ' + conditions.join(' AND ');

    const [data, count] = await Promise.all([
      query(
        `SELECT id, image_url, plant_type, disease_name, severity_label, confidence, created_at
         FROM diagnoses ${where} ORDER BY created_at DESC LIMIT $${idx} OFFSET $${idx + 1}`,
        [...params, parseInt(limit), offset]
      ),
      query(`SELECT COUNT(*) FROM diagnoses ${where}`, params),
    ]);

    res.json({
      success: true,
      data: data.rows,
      pagination: { total: parseInt(count.rows[0].count), page: parseInt(page), limit: parseInt(limit) },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi lấy lịch sử chẩn đoán.' });
  }
};

// GET /api/diagnose/:id
const getById = async (req, res) => {
  try {
    const result = await query(
      `SELECT * FROM diagnoses WHERE id = $1 AND user_id = $2`,
      [req.params.id, req.user.id]
    );
    if (result.rows.length === 0)
      return res.status(404).json({ success: false, message: 'Không tìm thấy kết quả chẩn đoán.' });
    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Lỗi tải chi tiết.' });
  }
};

module.exports = { analyzeImage, getHistory, getById };