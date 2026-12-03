const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const path = require('path');

const db = require('../config/db');
const { requireAuth, requireAdmin } = require('../middleware/authMiddleware');
const { uploadImage } = require('../middleware/uploadMiddleware');

// Admin: upload one image and temporarily save it in TiDB
router.post('/', requireAuth, requireAdmin, uploadImage, async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please choose an image.' });
    }

    const ext = path.extname(req.file.originalname).toLowerCase();
    const filename = `${crypto.randomUUID()}${ext}`;

    await db.execute(
      `INSERT INTO uploaded_images (filename, image_data, mime_type)
       VALUES (?, ?, ?)`,
      [filename, req.file.buffer, req.file.mimetype]
    );

    res.status(201).json({ filename });
  } catch (error) {
    console.error('Image upload error:', error);
    res.status(500).json({ message: 'Could not save image.' });
  }
});

module.exports = router;
