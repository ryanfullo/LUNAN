const jwt = require('jsonwebtoken');
const db = require('../config/db');

exports.requireAuth = async (req, res, next) => {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Please log in first.' });
  }

  let payload;
  try {
    const token = header.split(' ')[1];
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token.' });
  }

  try {
    // Check the database every request, because a token lasts 7 days
    // and the user may have been suspended (or deleted) since logging in.
    const [rows] = await db.query('SELECT id, role, is_suspended FROM users WHERE id = ?', [payload.id]);

    if (rows.length === 0) {
      return res.status(401).json({ message: 'Account not found. Please log in again.' });
    }
    if (rows[0].is_suspended) {
      return res.status(401).json({ message: 'Your account has been suspended.' });
    }

    // Use the role from the database, not the one inside the token
    req.user = { id: rows[0].id, role: rows[0].role };
    next();
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error.' });
  }
};

exports.requireAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access only.' });
  }
  next();
};