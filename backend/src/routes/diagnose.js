// src/routes/diagnose.js
const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { upload, uploadImage, saveDiagnosis, getHistory, getDiagnosisById } = require('../controllers/diagnoseController');

router.use(authenticate);

// Upload ảnh lên server (trả về URL)
router.post('/upload', upload.single('image'), uploadImage);

// Lưu kết quả AI vào CSDL
router.post('/save', saveDiagnosis);

// Lịch sử chẩn đoán của user hiện tại
router.get('/history', getHistory);

// Chi tiết một ca chẩn đoán
router.get('/:id', getDiagnosisById);

module.exports = router;
