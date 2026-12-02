const bcrypt = require('bcrypt');
const db = require('../config/db');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');

const googleClient = new OAuth2Client();

// Same token and user shape for normal login and Google login
const signToken = (user) =>
  jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });

const publicUser = (user) => ({
  id: user.id,
  username: user.username,
  email: user.email,
  role: user.role,
});

exports.register = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ message: 'All fields are required.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }

    const [existing] = await db.query(
      'SELECT id FROM users WHERE email = ? OR username = ?',
      [email, username]
    );

    if (existing.length > 0) {
      return res.status(409).json({ message: 'Username or email already in use.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    await db.query(
      'INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)',
      [username, email, passwordHash]
    );

    res.status(201).json({ message: 'Account created successfully.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);

    if (rows.length === 0) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const user = rows[0];

    // Accounts created with Google have no password
    if (!user.password_hash) {
      return res.status(400).json({
        message: 'This account uses Google sign-in. Please use "Continue with Google".',
      });
    }

    const match = await bcrypt.compare(password, user.password_hash);

    if (!match) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    // Suspended accounts cannot log in (checked after the password,
    // so strangers can't find out which emails are suspended)
    if (user.is_suspended) {
      return res.status(403).json({ message: 'Your account has been suspended. Please contact an admin.' });
    }

    res.json({
      token: signToken(user),
      user: publicUser(user),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// Make a username that fits the column (50 chars) and is not taken yet
const makeUniqueUsername = async (base) => {
  const clean = (base || 'user').replace(/[^a-zA-Z0-9_.-]/g, '').slice(0, 40) || 'user';
  let candidate = clean;

  for (let i = 0; i < 10; i++) {
    const [rows] = await db.query('SELECT id FROM users WHERE username = ?', [candidate]);
    if (rows.length === 0) return candidate;
    candidate = `${clean}${Math.floor(1000 + Math.random() * 9000)}`;
  }
  return `${clean}${Date.now()}`.slice(0, 50);
};

// Log in or sign up with a Google ID token (sent by the "Continue with Google" button)
exports.googleLogin = async (req, res) => {
  try {
    const { credential } = req.body;

    if (!credential) {
      return res.status(400).json({ message: 'Google credential is required.' });
    }

    if (!process.env.GOOGLE_CLIENT_ID) {
      console.error('GOOGLE_CLIENT_ID is missing in .env');
      return res.status(500).json({ message: 'Google sign-in is not configured.' });
    }

    // Ask Google's library to verify the token (signature, expiry, and that it was made for our app)
    let payload;
    try {
      const ticket = await googleClient.verifyIdToken({
        idToken: credential,
        audience: process.env.GOOGLE_CLIENT_ID,
      });
      payload = ticket.getPayload();
    } catch (verifyErr) {
      return res.status(401).json({ message: 'Invalid Google token.' });
    }

    if (!payload || !payload.email || !payload.email_verified) {
      return res.status(401).json({ message: 'Your Google email is not verified.' });
    }

    const googleId = payload.sub;
    const email = payload.email.toLowerCase();

    // 1) Already signed in with this Google account before?
    let [rows] = await db.query(
      "SELECT * FROM users WHERE provider = 'google' AND provider_id = ?",
      [googleId]
    );

    // 2) Same email already has a Lunan account? Link it instead of making a second one
    if (rows.length === 0) {
      [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);

      if (rows.length > 0 && !rows[0].provider_id) {
        await db.query(
          "UPDATE users SET provider = 'google', provider_id = ? WHERE id = ?",
          [googleId, rows[0].id]
        );
      }
    }

    let user = rows[0];

    // 3) New person: create the account (no password)
    if (!user) {
      const username = await makeUniqueUsername(payload.name || email.split('@')[0]);

      const [result] = await db.query(
        `INSERT INTO users (username, email, password_hash, provider, provider_id)
         VALUES (?, ?, NULL, 'google', ?)`,
        [username, email, googleId]
      );

      const [created] = await db.query('SELECT * FROM users WHERE id = ?', [result.insertId]);
      user = created[0];
    }

    if (user.is_suspended) {
      return res.status(403).json({ message: 'Your account has been suspended. Please contact an admin.' });
    }

    res.json({
      token: signToken(user),
      user: publicUser(user),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// Current user's points and badge (logged-in users)
exports.getMe = async (req, res) => {
  try {
    const [users] = await db.query(
      'SELECT id, username, email, role, points, avatar FROM users WHERE id = ?',
      [req.user.id]
    );

    if (users.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const [badges] = await db.query(
      `SELECT name, points_required FROM badges
       WHERE points_required <= ?
       ORDER BY points_required DESC`,
      [users[0].points]
    );

    const [next] = await db.query(
      `SELECT name, points_required FROM badges
       WHERE points_required > ?
       ORDER BY points_required ASC
       LIMIT 1`,
      [users[0].points]
    );

    res.json({
      ...users[0],
      badge: badges[0] ? badges[0].name : null,
      earned_badges: badges.map((b) => b.name),
      next_badge: next[0] || null,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};