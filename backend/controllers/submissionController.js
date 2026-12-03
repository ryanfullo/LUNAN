const fs = require('fs');
const path = require('path');
const db = require('../config/db');
const { awardPoints } = require('../utils/points');
const { notifyUser, notifyAdmins } = require('../utils/notify');

const folder = path.join(__dirname, '../../frontend/public/places');

// Accepts a multer file object or a plain filename string
const removeFile = (file) => {
  if (!file) return;
  const name = typeof file === 'string' ? file : file.filename;
  if (!name) return;
  fs.unlink(path.join(folder, name), () => { });
};

// Remove several uploaded files (a list of multer files or filenames)
const removeFiles = (files) => {
  (files || []).forEach(removeFile);
};

const toList = (value) =>
  Array.isArray(value) ? value.join(',') : typeof value === 'string' && value ? value : null;

// The photo filenames of one submission, cover first.
// Older submissions (before multiple photos) only have the single `image` column.
const getImages = async (submission) => {
  const [rows] = await db.query(
    'SELECT filename FROM submission_images WHERE submission_id = ? ORDER BY sort_order, id',
    [submission.id]
  );
  const list = rows.map((r) => r.filename);
  return list.length > 0 ? list : submission.image ? [submission.image] : [];
};

// Add an `images` list to every submission in a list
const attachImages = async (rows) => {
  if (rows.length === 0) return rows;

  const [imageRows] = await db.query(
    'SELECT submission_id, filename FROM submission_images WHERE submission_id IN (?) ORDER BY sort_order, id',
    [rows.map((r) => r.id)]
  );

  return rows.map((r) => {
    const own = imageRows.filter((i) => i.submission_id === r.id).map((i) => i.filename);
    return { ...r, images: own.length > 0 ? own : r.image ? [r.image] : [] };
  });
};

// User: suggest a new place (photos come in req.files, see uploadImages)
exports.createSubmission = async (req, res) => {
  try {
    const files = req.files || [];

    if (req.user.role === 'admin') {
      removeFiles(files);
      return res.status(403).json({ message: 'Admins add places directly.' });
    }

    const { name, address, description, activities, tag_ids } = req.body;

    if (!name || !name.trim()) {
      removeFiles(files);
      return res.status(400).json({ message: 'Place name is required.' });
    }

    const [dupPlace] = await db.query('SELECT id FROM places WHERE LOWER(name) = LOWER(?)', [name.trim()]);
    if (dupPlace.length > 0) {
      removeFiles(files);
      return res.status(409).json({ message: 'This place is already listed.' });
    }

    const [dupSub] = await db.query(
      "SELECT id FROM place_submissions WHERE LOWER(name) = LOWER(?) AND status = 'pending'",
      [name.trim()]
    );
    if (dupSub.length > 0) {
      removeFiles(files);
      return res.status(409).json({ message: 'Someone already suggested this place. It is waiting for review.' });
    }

    // The first photo is the cover (kept in the `image` column, like before)
    const [result] = await db.query(
      `INSERT INTO place_submissions (user_id, name, address, description, image, activities, tag_ids)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        name.trim(),
        address || null,
        description || null,
        files[0] ? files[0].filename : null,
        toList(activities),
        toList(tag_ids),
      ]
    );

    if (files.length > 0) {
      try {
        await db.query(
          'INSERT INTO submission_images (submission_id, filename, sort_order) VALUES ?',
          [files.map((f, index) => [result.insertId, f.filename, index])]
        );
      } catch (imageErr) {
        // Do not leave a submission behind that is missing its photos
        await db.query('DELETE FROM place_submissions WHERE id = ?', [result.insertId]);
        throw imageErr;
      }
    }

    // Tell the admins there is something to review
    await notifyAdmins(
      'submission_new',
      `New café suggestion: "${name.trim()}" is waiting for review.`,
      '/admin/submissions'
    );

    res.status(201).json({ message: 'Thanks! Your suggestion is waiting for review.' });
  } catch (err) {
    removeFiles(req.files);
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// User: my submissions and their status
exports.getMySubmissions = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT s.id, s.name, s.address, s.image, s.status, s.reject_reason, s.created_at, s.place_id
       FROM place_submissions s
       WHERE s.user_id = ?
       ORDER BY s.created_at DESC`,
      [req.user.id]
    );
    res.json(await attachImages(rows));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// Admin: all submissions (pending first)
exports.getAllSubmissions = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT s.*, u.username
       FROM place_submissions s
       JOIN users u ON s.user_id = u.id
       ORDER BY (s.status = 'pending') DESC, s.created_at DESC`
    );
    res.json(await attachImages(rows));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// Admin: approve -> create the place, link tags/activities and photos, give points
exports.approveSubmission = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM place_submissions WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ message: 'Submission not found.' });

    const s = rows[0];
    if (s.status !== 'pending') {
      return res.status(400).json({ message: 'This submission was already reviewed.' });
    }

    const images = await getImages(s);

    // places.image is the cover photo, the same as the first photo in place_images
    const [result] = await db.query(
      'INSERT INTO places (name, address, description, image) VALUES (?, ?, ?, ?)',
      [s.name, s.address, s.description, images[0] || null]
    );
    const placeId = result.insertId;

    if (images.length > 0) {
      await db.query(
        'INSERT INTO place_images (place_id, filename, sort_order) VALUES ?',
        [images.map((filename, index) => [placeId, filename, index])]
      );
    }

    const tagIds = s.tag_ids ? s.tag_ids.split(',').map(Number).filter(Boolean) : [];
    if (tagIds.length > 0) {
      await db.query('INSERT INTO place_tags (place_id, tag_id) VALUES ?', [tagIds.map((t) => [placeId, t])]);
    }

    const valid = ['study', 'work', 'conversation', 'relaxation'];
    const acts = s.activities ? s.activities.split(',').filter((a) => valid.includes(a)) : [];
    if (acts.length > 0) {
      await db.query('INSERT INTO place_activities (place_id, activity) VALUES ?', [acts.map((a) => [placeId, a])]);
    }

    await db.query(
      "UPDATE place_submissions SET status = 'approved', place_id = ?, reviewed_at = NOW() WHERE id = ?",
      [placeId, s.id]
    );

    const points = await awardPoints(s.user_id, placeId, 'submission');

    await notifyUser(
      s.user_id,
      'submission_approved',
      `Your suggestion "${s.name}" was approved! You earned ${points} points.`,
      `/places/${placeId}`
    );

    res.json({ message: 'Approved and added to places.', place_id: placeId, points });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// Admin: reject with a reason (also deletes all the uploaded photos)
exports.rejectSubmission = async (req, res) => {
  try {
    const reason = (req.body.reason || '').trim();
    if (!reason) return res.status(400).json({ message: 'Please give a reason.' });

    const [rows] = await db.query(
      "SELECT id, image, user_id, name FROM place_submissions WHERE id = ? AND status = 'pending'",
      [req.params.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Pending submission not found.' });
    }

    const images = await getImages(rows[0]);

    await db.query(
      "UPDATE place_submissions SET status = 'rejected', reject_reason = ?, image = NULL, reviewed_at = NOW() WHERE id = ?",
      [reason, req.params.id]
    );
    await db.query('DELETE FROM submission_images WHERE submission_id = ?', [req.params.id]);

    removeFiles(images);

    await notifyUser(
      rows[0].user_id,
      'submission_rejected',
      `Your suggestion "${rows[0].name}" was not approved. Reason: ${reason}`,
      '/my-submissions'
    );

    res.json({ message: 'Submission rejected.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};