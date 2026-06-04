// src/routes/user.js
const express = require('express');
const router  = express.Router();
const { authenticate } = require('../middleware/auth');
const { getProfile, updateProfile, changePassword } = require('../controllers/userController');

router.use(authenticate);

router.get('/profile',         getProfile);
router.put('/profile',         updateProfile);
router.put('/change-password', changePassword);

module.exports = router;