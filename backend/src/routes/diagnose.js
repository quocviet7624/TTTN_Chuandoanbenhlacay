// src/routes/diagnose.js
const express  = require('express');
const multer   = require('multer');
const path     = require('path');
const router   = express.Router();
const { authenticate } = require('../middleware/auth');
const { analyzeImage, getHistory, getById } = require('../controllers/diagnoseController');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../../', process.env.UPLOAD_PATH || 'uploads'));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}-${req.user?.id || 'anon'}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Chỉ chấp nhận file ảnh (JPG, PNG, WebP)'));
  },
});

router.use(authenticate);

router.post('/',         upload.single('image'), analyzeImage);
router.get('/history',   getHistory);
router.get('/:id',       getById);

module.exports = router;