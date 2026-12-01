const db = require('../config/db');

// Summary numbers for the dashboard (admin)
exports.getStats = async (req, res) => {
  try {
    const [[users]] = await db.query('SELECT COUNT(*) AS total FROM users');
    const [[places]] = await db.query('SELECT COUNT(*) AS total FROM places');
    const [[reviews]] = await db.query('SELECT COUNT(*) AS total FROM reviews');
    const [[ratings]] = await db.query('SELECT COUNT(*) AS total FROM ratings');
    const [[checkins]] = await db.query('SELECT COUNT(*) AS total FROM checkins');

    res.json({
      users: users.total,
      places: places.total,
      reviews: reviews.total,
      ratings: ratings.total,
      checkins: checkins.total,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// Latest reviews across all places, for the dashboard (admin)
exports.getRecentReviews = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT r.id, r.body, r.created_at, u.username, p.name AS place_name, p.id AS place_id
       FROM reviews r
       JOIN users u ON r.user_id = u.id
       JOIN places p ON r.place_id = p.id
       ORDER BY r.created_at DESC
       LIMIT 20`
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// Every review, for the Review Management page (admin)
exports.getAllReviews = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT r.id, r.body, r.created_at, u.username, p.name AS place_name, p.id AS place_id
       FROM reviews r
       JOIN users u ON r.user_id = u.id
       JOIN places p ON r.place_id = p.id
       ORDER BY r.created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// Every crowd report, for the Crowd Reports page (admin)
exports.getCrowdReports = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT c.id, c.level, c.created_at, u.username, p.name AS place_name, p.id AS place_id
       FROM checkins c
       JOIN users u ON c.user_id = u.id
       JOIN places p ON c.place_id = p.id
       ORDER BY c.created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// Remove a suspicious crowd report (admin)
exports.deleteCrowdReport = async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM checkins WHERE id = ?', [req.params.id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Crowd report not found.' });
    }

    res.json({ message: 'Crowd report removed.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// All users with their contributions, for User Management (admin)
exports.getUsers = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT u.id, u.username, u.email, u.role, u.points, u.is_suspended, u.avatar, u.created_at,
              (SELECT b.name FROM badges b
               WHERE b.points_required <= u.points
               ORDER BY b.points_required DESC
               LIMIT 1) AS badge,
              (SELECT COUNT(*) FROM reviews WHERE user_id = u.id) AS reviews,
              (SELECT COUNT(*) FROM ratings WHERE user_id = u.id) AS ratings,
              (SELECT COUNT(*) FROM checkins WHERE user_id = u.id) AS crowd_reports,
              (SELECT COUNT(*) FROM place_submissions
               WHERE user_id = u.id AND status = 'approved') AS cafes_suggested
       FROM users u
       ORDER BY u.role = 'admin' DESC, u.created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// Suspend or unsuspend a user (admin). Admin accounts cannot be suspended.
exports.setSuspended = async (req, res) => {
  try {
    const suspended = req.body.suspended ? 1 : 0;

    const [rows] = await db.query('SELECT role FROM users WHERE id = ?', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }
    if (rows[0].role === 'admin') {
      return res.status(400).json({ message: 'Admin accounts cannot be suspended.' });
    }

    await db.query('UPDATE users SET is_suspended = ? WHERE id = ?', [suspended, req.params.id]);
    res.json({ message: suspended ? 'User suspended.' : 'User reactivated.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};