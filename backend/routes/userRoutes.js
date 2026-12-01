const express = require('express');
const router = express.Router();
const { getPublicProfile, uploadMyAvatar, deleteMyAvatar } = require('../controllers/userController');
const { requireAuth } = require('../middleware/authMiddleware');
const { uploadAvatar } = require('../middleware/avatarMiddleware');

// Logged-in users: my own photo
router.put('/me/avatar', requireAuth, uploadAvatar, uploadMyAvatar);
router.delete('/me/avatar', requireAuth, deleteMyAvatar);

// Public
router.get('/:id', getPublicProfile);

module.exports = router;