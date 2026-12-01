const db = require('../config/db');
const fs = require('fs');
const path = require('path');
const { avatarFolder } = require('../middleware/avatarMiddleware');

// Delete an old avatar file (ignore errors)
const removeAvatarFile = (name) => {
  if (!name) return;
  fs.unlink(path.join(avatarFolder, name), () => {});
};

// Public profile of a user. Shows only safe info: no email, no role details.
// Admins have no points or badge, so they have no public profile.
exports.getPublicProfile = async (req, res) => {
  try {
    const [users] = await db.query(
      'SELECT id, username, role, points, avatar, created_at FROM users WHERE id = ?',
      [req.params.id]
    );

    if (users.length === 0 || users[0].role === 'admin') {
      return res.status(404).json({ message: 'User not found.' });
    }

    const user = users[0];

    const [badges] = await db.query(
      `SELECT name FROM badges
       WHERE points_required <= ?
       ORDER BY points_required DESC`,
      [user.points]
    );

    // Cafés this user suggested that were approved (public)
    const [cafes] = await db.query(
      `SELECT p.id, p.name, p.address, p.image
       FROM place_submissions ps
       JOIN places p ON ps.place_id = p.id
       WHERE ps.user_id = ? AND ps.status = 'approved'
       ORDER BY ps.reviewed_at DESC, ps.id DESC`,
      [user.id]
    );

    const [[reviews]] = await db.query(
      'SELECT COUNT(*) AS total FROM reviews WHERE user_id = ?',
      [user.id]
    );
    const [[ratings]] = await db.query(
      'SELECT COUNT(*) AS total FROM ratings WHERE user_id = ?',
      [user.id]
    );
    const [[checkins]] = await db.query(
      'SELECT COUNT(*) AS total FROM checkins WHERE user_id = ?',
      [user.id]
    );

    res.json({
      id: user.id,
      username: user.username,
      avatar: user.avatar,
      points: user.points,
      joined: user.created_at,
      badge: badges[0] ? badges[0].name : null,
      earned_badges: badges.map((b) => b.name),
      submitted_cafes: cafes,
      stats: {
        approved_suggestions: cafes.length,
        reviews: reviews.total,
        ratings: ratings.total,
        crowd_reports: checkins.total,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// Upload or replace my profile photo (users only)
exports.uploadMyAvatar = async (req, res) => {
  try {
    if (req.user.role === 'admin') {
      if (req.file) removeAvatarFile(req.file.filename);
      return res.status(403).json({ message: 'Admin accounts have no profile.' });
    }
    if (!req.file) {
      return res.status(400).json({ message: 'Please choose a photo.' });
    }

    const [rows] = await db.query('SELECT avatar FROM users WHERE id = ?', [req.user.id]);
    const old = rows[0] ? rows[0].avatar : null;

    await db.query('UPDATE users SET avatar = ? WHERE id = ?', [req.file.filename, req.user.id]);
    removeAvatarFile(old);

    res.json({ message: 'Photo updated.', avatar: req.file.filename });
  } catch (err) {
    if (req.file) removeAvatarFile(req.file.filename);
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// Remove my profile photo
exports.deleteMyAvatar = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT avatar FROM users WHERE id = ?', [req.user.id]);
    const old = rows[0] ? rows[0].avatar : null;

    await db.query('UPDATE users SET avatar = NULL WHERE id = ?', [req.user.id]);
    removeAvatarFile(old);

    res.json({ message: 'Photo removed.', avatar: null });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};