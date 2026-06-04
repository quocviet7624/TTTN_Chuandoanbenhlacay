// src/routes/admin.js
const express = require('express');
const router  = express.Router();
const { authenticate, requireAdmin } = require('../middleware/auth');
const admin = require('../controllers/adminController');

router.use(authenticate, requireAdmin);

router.get('/stats',              admin.getStats);
router.get('/users',              admin.getAllUsers);
router.get('/users/pending',      admin.getPendingUsers);
router.put('/users/:id/approve',  admin.approveUser);
router.put('/users/:id/block',    admin.toggleBlockUser);
router.put('/users/:id/role',     admin.changeUserRole);   // ← mới
router.get('/diseases',           admin.getDiseases);
router.post('/diseases',          admin.createDisease);
router.delete('/diseases/:id',    admin.deleteDisease);
router.get('/prompt',             admin.getActivePrompt);
router.put('/prompt',             admin.updatePrompt);
router.get('/logs',               admin.getLogs);

module.exports = router;