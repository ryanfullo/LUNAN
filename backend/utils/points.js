const db = require('../config/db');
const { notifyUser } = require('./notify');

const POINTS = {
  rating: 5,
  review: 10,
  checkin: 3,
  submission: 20,
};

// Name of the badge a user currently has (or null)
const badgeOf = async (userId) => {
  const [rows] = await db.query(
    `SELECT b.name FROM badges b
     JOIN users u ON u.id = ?
     WHERE b.points_required <= u.points
     ORDER BY b.points_required DESC
     LIMIT 1`,
    [userId]
  );
  return rows[0] ? rows[0].name : null;
};

// Give points for an action. Admins do not earn points.
// rating, review, checkin: once per user per place per day.
// submission: awarded once per approved submission (the caller makes sure of that).
// If the points unlock a new badge, the user gets a notification.
exports.awardPoints = async (userId, placeId, actionType) => {
  const points = POINTS[actionType];
  if (!points) return 0;

  const [users] = await db.query('SELECT role FROM users WHERE id = ?', [userId]);
  if (users.length === 0 || users[0].role === 'admin') return 0;

  if (actionType !== 'submission') {
    const [existing] = await db.query(
      `SELECT id FROM point_log
       WHERE user_id = ? AND place_id = ? AND action_type = ?
         AND DATE(created_at) = CURDATE()`,
      [userId, placeId, actionType]
    );
    if (existing.length > 0) return 0;
  }

  const badgeBefore = await badgeOf(userId);

  await db.query(
    'INSERT INTO point_log (user_id, place_id, action_type, points) VALUES (?, ?, ?, ?)',
    [userId, placeId, actionType, points]
  );
  await db.query('UPDATE users SET points = points + ? WHERE id = ?', [points, userId]);

  const badgeAfter = await badgeOf(userId);
  if (badgeAfter && badgeAfter !== badgeBefore) {
    await notifyUser(userId, 'badge', `You earned a new badge: ${badgeAfter}!`, `/users/${userId}`);
  }

  return points;
};