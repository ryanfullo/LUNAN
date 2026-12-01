const db = require('../config/db');

// Send a notification to one user. Never throws, so a failed
// notification can't break the main action (approve, review, etc.).
exports.notifyUser = async (userId, type, message, link = null) => {
  try {
    await db.query(
      'INSERT INTO notifications (user_id, type, message, link) VALUES (?, ?, ?, ?)',
      [userId, type, message, link]
    );
  } catch (err) {
    console.error('Could not create notification:', err.message);
  }
};

// Send the same notification to every admin (one row per admin).
exports.notifyAdmins = async (type, message, link = null) => {
  try {
    const [admins] = await db.query("SELECT id FROM users WHERE role = 'admin'");
    if (admins.length === 0) return;

    await db.query('INSERT INTO notifications (user_id, type, message, link) VALUES ?', [
      admins.map((a) => [a.id, type, message, link]),
    ]);
  } catch (err) {
    console.error('Could not create admin notifications:', err.message);
  }
};