const express = require('express');
const router = express.Router();
const { login, getMe } = require('../controllers/adminAuthController');
const { protect } = require('../middleware/adminAuth');

router.post('/login', login);
router.get('/me', protect, getMe);

module.exports = router;
