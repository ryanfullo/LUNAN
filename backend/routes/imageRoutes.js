
const express = require('express');
const router = express.Router();
const db = require('../config/db');

router.get('/:filename', async (req, res) => {
  try {
    const { filename } = req.params;

    if (!/^[A-Za-z0-9._-]+$/.test(filename)) {
      return res.status(400).json({ message: 'Invalid image filename.' });
    }

    // Look for an approved place image first.
    let [rows] = await db.query(
      `SELECT image_data, mime_type
       FROM place_images
       WHERE filename = ?
       LIMIT 1`,
      [filename]
    );

    // If not found, look for a pending submission image.
    if (rows.length === 0) {
      [rows] = await db.query(
        `SELECT image_data, mime_type
         FROM submission_images
         WHERE filename = ?
         LIMIT 1`,
        [filename]
      );
    }

    // Admin uploads waiting to be assigned to a place.
    if (rows.length === 0) {
      [rows] = await db.query(
        `SELECT image_data, mime_type
         FROM uploaded_images
         WHERE filename = ?
         LIMIT 1`,
        [filename]
      );
    }

    if (rows.length === 0 || !rows[0].image_data) {
      return res.status(404).json({ message: 'Image not found.' });
    }

    res.setHeader('Content-Type', rows[0].mime_type || 'application/octet-stream');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(rows[0].image_data);
  } catch (err) {
    console.error('Image retrieval error:', err);
    res.status(500).json({ message: 'Could not retrieve image.' });
  }
});

module.exports = router;
