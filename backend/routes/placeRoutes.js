const express = require('express');
const router = express.Router();
const {
    getPlaces,
    getPlace,
    createPlace,
    updatePlace,
    deletePlace,
    getTags,
    getHiddenGems,
    vibeMatch,
} = require('../controllers/placeController');
const { requireAuth, requireAdmin } = require('../middleware/authMiddleware');

// Public
router.get('/tags', getTags);
router.get('/hidden-gems', getHiddenGems);
router.post('/vibe-match', vibeMatch);
router.get('/', getPlaces);
router.get('/:id', getPlace);

// Admin only
router.post('/', requireAuth, requireAdmin, createPlace);
router.put('/:id', requireAuth, requireAdmin, updatePlace);
router.delete('/:id', requireAuth, requireAdmin, deletePlace);

module.exports = router;