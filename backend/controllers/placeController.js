const db = require('../config/db');

const MAX_IMAGES = 6;
const SAFE_FILENAME = /^[A-Za-z0-9._-]+$/;

// Attach tags and activities to a list of places
const attachDetails = async (places) => {
  if (places.length === 0) return places;

  const ids = places.map((p) => p.id);

  const [tagRows] = await db.query(
    `SELECT pt.place_id, t.id, t.name
     FROM place_tags pt
     JOIN tags t ON pt.tag_id = t.id
     WHERE pt.place_id IN (?)`,
    [ids]
  );

  const [activityRows] = await db.query(
    'SELECT place_id, activity FROM place_activities WHERE place_id IN (?)',
    [ids]
  );

  return places.map((p) => ({
    ...p,
    tags: tagRows.filter((t) => t.place_id === p.id).map((t) => ({ id: t.id, name: t.name })),
    activities: activityRows.filter((a) => a.place_id === p.id).map((a) => a.activity),
  }));
};

// Save tags and activities for one place (replaces the old ones)
const saveDetails = async (placeId, tagIds, activities) => {
  await db.query('DELETE FROM place_tags WHERE place_id = ?', [placeId]);
  await db.query('DELETE FROM place_activities WHERE place_id = ?', [placeId]);

  if (Array.isArray(tagIds) && tagIds.length > 0) {
    const tagValues = tagIds.map((tagId) => [placeId, tagId]);
    await db.query('INSERT INTO place_tags (place_id, tag_id) VALUES ?', [tagValues]);
  }

  if (Array.isArray(activities) && activities.length > 0) {
    const activityValues = activities.map((a) => [placeId, a]);
    await db.query('INSERT INTO place_activities (place_id, activity) VALUES ?', [activityValues]);
  }
};

// Read the image list from the request body.
// New forms send `images: ['a.jpg', 'b.jpg']` (the first one is the cover photo).
// Older forms send a single `image`, so we treat that as a list of one.
// Returns { error } or { gallery }.
const readGallery = (body) => {
  const raw = Array.isArray(body.images) ? body.images : body.image ? [body.image] : [];

  if (raw.length > MAX_IMAGES) {
    return { error: `You can add up to ${MAX_IMAGES} images.` };
  }

  const gallery = [];
  for (const name of raw) {
    // Only plain filenames (no folders), no duplicates
    if (typeof name !== 'string' || !SAFE_FILENAME.test(name)) {
      return { error: 'Invalid image filename.' };
    }
    if (!gallery.includes(name)) gallery.push(name);
  }

  return { gallery };
};

// Save the images of one place (replaces the old list) and keep places.image as the cover photo.
// places.image stays so Explore, Hidden gems, Saved cafés, etc. keep working unchanged.
const saveImages = async (placeId, gallery) => {
  await db.query('DELETE FROM place_images WHERE place_id = ?', [placeId]);

  if (gallery.length > 0) {
    const values = gallery.map((filename, index) => [placeId, filename, index]);
    await db.query('INSERT INTO place_images (place_id, filename, sort_order) VALUES ?', [values]);
  }

  await db.query('UPDATE places SET image = ? WHERE id = ?', [gallery[0] || null, placeId]);
};

// Get all places, with optional filters (public)
// Each place also says where it came from:
//   source = 'user'  -> approved from a user submission (place_submissions.place_id)
//   source = 'admin' -> created directly by an admin
exports.getPlaces = async (req, res) => {
  try {
    const { search, activity, tags } = req.query;
    const where = [];
    const params = [];

    if (search) {
      where.push('(p.name LIKE ? OR p.address LIKE ? OR p.description LIKE ?)');
      const like = `%${search}%`;
      params.push(like, like, like);
    }

    if (activity) {
      where.push('p.id IN (SELECT place_id FROM place_activities WHERE activity = ?)');
      params.push(activity);
    }

    if (tags) {
      const tagIds = tags.split(',').map(Number).filter(Boolean);
      if (tagIds.length > 0) {
        where.push(
          `p.id IN (
             SELECT place_id FROM place_tags
             WHERE tag_id IN (?)
             GROUP BY place_id
             HAVING COUNT(DISTINCT tag_id) = ?
           )`
        );
        params.push(tagIds, tagIds.length);
      }
    }

    const [rows] = await db.query(
      `SELECT p.*,
              IF(ps.id IS NULL, 'admin', 'user') AS source,
              ps.user_id AS submitted_by,
              u.username AS submitted_by_username,
              ps.status AS status,
              (SELECT ROUND((AVG(noise) + AVG(lighting) + AVG(seating) + AVG(wifi)) / 4, 1)
               FROM ratings WHERE place_id = p.id) AS avg_rating
       FROM places p
       LEFT JOIN place_submissions ps ON ps.place_id = p.id
       LEFT JOIN users u ON ps.user_id = u.id
       ${where.length > 0 ? 'WHERE ' + where.join(' AND ') : ''}
       ORDER BY p.created_at DESC`,
      params
    );

    res.json(await attachDetails(rows));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// Get one place (public), including all its images (cover first)
exports.getPlace = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT p.*,
              u.username AS submitted_by_username
       FROM places p
       LEFT JOIN place_submissions ps ON ps.place_id = p.id
       LEFT JOIN users u ON ps.user_id = u.id
       WHERE p.id = ?`,
      [req.params.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Place not found.' });
    }
    const [place] = await attachDetails(rows);

    const [imageRows] = await db.query(
      'SELECT filename FROM place_images WHERE place_id = ? ORDER BY sort_order, id',
      [req.params.id]
    );
    place.images = imageRows.map((r) => r.filename);

    res.json(place);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// Add a place (admin)
exports.createPlace = async (req, res) => {
  try {
    const { name, address, description, latitude, longitude, tag_ids, activities } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Place name is required.' });
    }

    const { gallery, error } = readGallery(req.body);
    if (error) {
      return res.status(400).json({ message: error });
    }

    const [result] = await db.query(
      `INSERT INTO places (name, address, description, latitude, longitude, image)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [name, address || null, description || null, latitude || null, longitude || null, gallery[0] || null]
    );

    await saveDetails(result.insertId, tag_ids, activities);
    await saveImages(result.insertId, gallery);

    res.status(201).json({ message: 'Place created.', id: result.insertId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// Edit a place (admin)
exports.updatePlace = async (req, res) => {
  try {
    const { name, address, description, latitude, longitude, tag_ids, activities } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Place name is required.' });
    }

    const { gallery, error } = readGallery(req.body);
    if (error) {
      return res.status(400).json({ message: error });
    }

    const [result] = await db.query(
      `UPDATE places
       SET name = ?, address = ?, description = ?, latitude = ?, longitude = ?, image = ?
       WHERE id = ?`,
      [name, address || null, description || null, latitude || null, longitude || null, gallery[0] || null, req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Place not found.' });
    }

    await saveDetails(req.params.id, tag_ids, activities);
    await saveImages(req.params.id, gallery);

    res.json({ message: 'Place updated.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// Delete a place (admin)
exports.deletePlace = async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM places WHERE id = ?', [req.params.id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Place not found.' });
    }

    res.json({ message: 'Place deleted.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// Get tags (public)
exports.getTags = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM tags ORDER BY name');
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// Hidden gems: high environment ratings, few reviews (public)
exports.getHiddenGems = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT p.*,
              ROUND((AVG(r.noise) + AVG(r.lighting) + AVG(r.seating) + AVG(r.wifi)) / 4, 1) AS avg_rating,
              COUNT(DISTINCT r.id) AS rating_count,
              (SELECT COUNT(*) FROM reviews rv WHERE rv.place_id = p.id) AS review_count
       FROM places p
       JOIN ratings r ON r.place_id = p.id
       GROUP BY p.id
       HAVING avg_rating >= 4 AND review_count <= 3
       ORDER BY avg_rating DESC
       LIMIT 6`
    );
    res.json(await attachDetails(rows));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};

// Vibe match quiz: rank places by match percentage (public)
// Body: { activity: 'study', noise: 1-5 (1 = very quiet), tag_ids: [1, 2] }
exports.vibeMatch = async (req, res) => {
  try {
    const { activity, noise, tag_ids } = req.body;
    const wantedNoise = Number(noise) || 2;
    const wantedTags = Array.isArray(tag_ids) ? tag_ids.map(Number) : [];

    const [rows] = await db.query(
      `SELECT p.*,
              (SELECT AVG(noise) FROM ratings WHERE place_id = p.id) AS avg_noise
       FROM places p`
    );

    const places = await attachDetails(rows);

    const scored = places.map((p) => {
      let score = 0;

      if (!activity || p.activities.includes(activity)) score += 40;

      if (p.avg_noise !== null) {
        const diff = Math.abs(Number(p.avg_noise) - wantedNoise);
        score += Math.max(0, 40 - diff * 10);
      }

      if (wantedTags.length > 0) {
        const matched = p.tags.filter((t) => wantedTags.includes(t.id)).length;
        score += (matched / wantedTags.length) * 20;
      } else {
        score += 20;
      }

      return { ...p, match: Math.round(score) };
    });

    scored.sort((a, b) => b.match - a.match);
    res.json(scored);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error.' });
  }
};