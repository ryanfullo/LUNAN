const express = require('express');
const router = express.Router();
const {
  getSaved,
  getSavedIds,
  savePlace,
  unsavePlace,
} = require('../controllers/savedController');
const { requireAuth } = require('../middleware/authMiddleware');

// Mounted at /api in server.js
router.get('/saved', requireAuth, getSaved);
router.get('/saved/ids', requireAuth, getSavedIds);
router.post('/places/:id/save', requireAuth, savePlace);
router.delete('/places/:id/save', requireAuth, unsavePlace);

module.exports = router;