const db = require('../config/db');
const { awardPoints } = require('../utils/points');
const { notifyUser, notifyAdmins } = require('../utils/notify');

const FACTORS = ['noise', 'lighting', 'seating', 'wifi'];

// Admins manage the site, so they cannot rate, review, or report.
const blockAdmin = (req, res) => {
  if (req.user.role === 'admin') {
    res.status(403).json({
      message: 'Admins cannot rate, review, or report. Please use the admin tools.',
    });
    return true;
  }
  return false;
};

// ---------- RATINGS ----------

// Average ratings of a place (public)
exports.getRatingSummary = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT COUNT(*) AS total,
              ROUND(AVG(noise), 1) AS noise,
              ROUND(AVG(lighting), 1) AS lighting,
              ROUND(AVG(seating), 1) AS seating,
              ROUND(AVG(wifi), 1) AS wifi
       FROM ratings
       WHERE place_id = ?`,
      [req.params.id]
    );
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// The logged-in user's own rating of a place
exports.getMyRating = async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT noise, lighting, seating, wifi FROM ratings WHERE user_id = ? AND place_id = ?',
      [req.user.id, req.params.id]
    );
    res.json(rows[0] || null);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// Add or update the user's rating (one rating per user per place)
exports.saveRating = async (req, res) => {
  try {
    if (blockAdmin(req, res)) return;

    for (const f of FACTORS) {
      const value = Number(req.body[f]);
      if (!Number.isInteger(value) || value < 1 || value > 5) {
        return res.status(400).json({ message: `${f} must be a number from 1 to 5.` });
      }
    }

    const { noise, lighting, seating, wifi } = req.body;

    await db.query(
      `INSERT INTO ratings (user_id, place_id, noise, lighting, seating, wifi)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         noise = VALUES(noise),
         lighting = VALUES(lighting),
         seating = VALUES(seating),
         wifi = VALUES(wifi)`,
      [req.user.id, req.params.id, noise, lighting, seating, wifi]
    );

    const earned = await awardPoints(req.user.id, req.params.id, 'rating');
    res.json({ message: 'Rating saved.', points: earned });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// ---------- REVIEWS ----------

// All reviews of a place (public)
exports.getReviews = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT r.id, r.body, r.created_at, r.user_id, u.username, u.avatar,
              (SELECT b.name FROM badges b
               WHERE b.points_required <= u.points
               ORDER BY b.points_required DESC
               LIMIT 1) AS badge
       FROM reviews r
       JOIN users u ON r.user_id = u.id
       WHERE r.place_id = ?
       ORDER BY r.created_at DESC`,
      [req.params.id]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// All reviews written by the logged-in user, with the café they belong to
exports.getMyReviews = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT r.id, r.body, r.created_at, r.place_id,
              p.name AS place_name, p.image AS place_image
       FROM reviews r
       JOIN places p ON r.place_id = p.id
       WHERE r.user_id = ?
       ORDER BY r.created_at DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// Add a review
exports.createReview = async (req, res) => {
  try {
    if (blockAdmin(req, res)) return;

    const body = (req.body.body || '').trim();
    if (!body) {
      return res.status(400).json({ message: 'Review cannot be empty.' });
    }

    await db.query(
      'INSERT INTO reviews (user_id, place_id, body) VALUES (?, ?, ?)',
      [req.user.id, req.params.id, body]
    );

    const earned = await awardPoints(req.user.id, req.params.id, 'review');

    // Tell the admins about the new review
    const [[place]] = await db.query('SELECT name FROM places WHERE id = ?', [req.params.id]);
    const [[author]] = await db.query('SELECT username FROM users WHERE id = ?', [req.user.id]);
    await notifyAdmins(
      'review_new',
      `${author ? author.username : 'A user'} posted a new review on ${place ? place.name : 'a café'}.`,
      `/places/${req.params.id}`
    );

    res.status(201).json({ message: 'Review added.', points: earned });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// Edit your own review
exports.updateReview = async (req, res) => {
  try {
    if (blockAdmin(req, res)) return;

    const body = (req.body.body || '').trim();
    if (!body) {
      return res.status(400).json({ message: 'Review cannot be empty.' });
    }

    const [result] = await db.query(
      'UPDATE reviews SET body = ? WHERE id = ? AND user_id = ?',
      [body, req.params.id, req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Review not found or not yours.' });
    }

    res.json({ message: 'Review updated.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// Delete your own review (admins can delete any, for moderation)
exports.deleteReview = async (req, res) => {
  try {
    const isAdmin = req.user.role === 'admin';

    // For admin deletes, remember whose review it was so we can tell them
    let owner = null;
    if (isAdmin) {
      const [found] = await db.query(
        `SELECT r.user_id, p.name AS place_name
         FROM reviews r
         JOIN places p ON r.place_id = p.id
         WHERE r.id = ?`,
        [req.params.id]
      );
      owner = found[0] || null;
    }

    const [result] = isAdmin
      ? await db.query('DELETE FROM reviews WHERE id = ?', [req.params.id])
      : await db.query('DELETE FROM reviews WHERE id = ? AND user_id = ?', [
        req.params.id,
        req.user.id,
      ]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Review not found or not yours.' });
    }

    if (isAdmin && owner) {
      await notifyUser(
        owner.user_id,
        'review_removed',
        `Your review on ${owner.place_name} was removed by an admin.`,
        null
      );
    }

    res.json({ message: 'Review deleted.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};