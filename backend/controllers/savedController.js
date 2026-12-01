const db = require('../config/db');

// Admins manage the site, so they cannot save cafés.
const blockAdmin = (req, res) => {
  if (req.user.role === 'admin') {
    res.status(403).json({ message: 'Admins cannot save cafés.' });
    return true;
  }
  return false;
};

// The logged-in user's saved cafés (newest first)
exports.getSaved = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT p.id, p.name, p.address, p.description, p.image, s.created_at AS saved_at
       FROM saved_places s
       JOIN places p ON s.place_id = p.id
       WHERE s.user_id = ?
       ORDER BY s.created_at DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// Only the place ids, so cards can show which hearts are filled
exports.getSavedIds = async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT place_id FROM saved_places WHERE user_id = ?',
      [req.user.id]
    );
    res.json(rows.map((r) => r.place_id));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// Save a café (saving twice does nothing)
exports.savePlace = async (req, res) => {
  try {
    if (blockAdmin(req, res)) return;

    const [places] = await db.query('SELECT id FROM places WHERE id = ?', [req.params.id]);
    if (places.length === 0) {
      return res.status(404).json({ message: 'Place not found.' });
    }

    await db.query(
      'INSERT IGNORE INTO saved_places (user_id, place_id) VALUES (?, ?)',
      [req.user.id, req.params.id]
    );

    res.status(201).json({ message: 'Café saved.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// Remove a café from the saved list
exports.unsavePlace = async (req, res) => {
  try {
    if (blockAdmin(req, res)) return;

    await db.query(
      'DELETE FROM saved_places WHERE user_id = ? AND place_id = ?',
      [req.user.id, req.params.id]
    );

    res.json({ message: 'Café removed from saved.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};