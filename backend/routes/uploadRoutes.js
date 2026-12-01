const express = require('express');
const router = express.Router();
const { requireAuth, requireAdmin } = require('../middleware/authMiddleware');
const { uploadImage } = require('../middleware/uploadMiddleware');

// Admin: upload one image, get back the filename
router.post('/', requireAuth, requireAdmin, uploadImage, (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'Please choose an image.' });
  }
  res.status(201).json({ filename: req.file.filename });
});

module.exports = router;