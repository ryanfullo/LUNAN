const db = require('../config/db');
const { awardPoints } = require('../utils/points');

const LEVELS = ['Empty', 'Okay', 'Busy', 'Packed'];

// Admins manage the site, so they cannot report crowd levels.
const blockAdmin = (req, res) => {
    if (req.user.role === 'admin') {
        res.status(403).json({
            message: 'Admins cannot report crowd levels. Please use the admin tools.',
        });
        return true;
    }
    return false;
};

// Current crowd level of a place (public)
// Uses the most recent check-in from the last 2 hours
exports.getCurrentCrowd = async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT level, created_at
       FROM checkins
       WHERE place_id = ?
         AND created_at >= NOW() - INTERVAL 2 HOUR
       ORDER BY created_at DESC
       LIMIT 1`,
            [req.params.id]
        );

        if (rows.length === 0) {
            return res.json({ level: null, created_at: null });
        }

        res.json(rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error.' });
    }
};

// Report the crowd level (logged-in users, not admins)
// Limit: one check-in per user per place per hour
exports.createCheckin = async (req, res) => {
    try {
        if (blockAdmin(req, res)) return;

        const { level } = req.body;

        if (!LEVELS.includes(level)) {
            return res.status(400).json({ message: 'Invalid crowd level.' });
        }

        const [recent] = await db.query(
            `SELECT id FROM checkins
       WHERE user_id = ? AND place_id = ?
         AND created_at >= NOW() - INTERVAL 1 HOUR`,
            [req.user.id, req.params.id]
        );

        if (recent.length > 0) {
            return res.status(429).json({
                message: 'You already reported this place in the last hour.',
            });
        }

        await db.query(
            'INSERT INTO checkins (user_id, place_id, level) VALUES (?, ?, ?)',
            [req.user.id, req.params.id, level]
        );

        const earned = await awardPoints(req.user.id, req.params.id, 'checkin');
        res.status(201).json({ message: 'Crowd report saved.', points: earned });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error.' });
    }
};


// Crowd history by hour of the day (Philippine time)
// Converts each level to a number (Empty=1, Okay=2, Busy=3, Packed=4)
// and averages it per hour using UTC+8
exports.getCrowdHistory = async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT
                HOUR(DATE_ADD(created_at, INTERVAL 8 HOUR)) AS hour,
                ROUND(AVG(CASE level
                    WHEN 'Empty' THEN 1
                    WHEN 'Okay' THEN 2
                    WHEN 'Busy' THEN 3
                    WHEN 'Packed' THEN 4
                END), 1) AS average,
                COUNT(*) AS reports
             FROM checkins
             WHERE place_id = ?
             GROUP BY HOUR(DATE_ADD(created_at, INTERVAL 8 HOUR))
             ORDER BY hour`,
            [req.params.id]
        );

        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error.' });
    }
};