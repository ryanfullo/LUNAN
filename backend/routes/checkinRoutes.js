const express = require('express');
const router = express.Router();
const {
  getCurrentCrowd,
  createCheckin,
  getCrowdHistory,
} = require('../controllers/checkinController');
const { requireAuth } = require('../middleware/authMiddleware');

router.get('/places/:id/crowd', getCurrentCrowd);
router.get('/places/:id/crowd/history', getCrowdHistory);
router.post('/places/:id/checkins', requireAuth, createCheckin);

module.exports = router;