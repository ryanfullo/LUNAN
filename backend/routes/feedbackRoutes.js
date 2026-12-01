const express = require('express');
const router = express.Router();
const {
  getRatingSummary,
  getMyRating,
  saveRating,
  getReviews,
  getMyReviews,
  createReview,
  updateReview,
  deleteReview,
} = require('../controllers/feedbackController');
const { requireAuth } = require('../middleware/authMiddleware');

// Ratings
router.get('/places/:id/ratings', getRatingSummary);
router.get('/places/:id/ratings/me', requireAuth, getMyRating);
router.post('/places/:id/ratings', requireAuth, saveRating);

// Reviews
router.get('/places/:id/reviews', getReviews);
router.get('/reviews/mine', requireAuth, getMyReviews);
router.post('/places/:id/reviews', requireAuth, createReview);
router.put('/reviews/:id', requireAuth, updateReview);
router.delete('/reviews/:id', requireAuth, deleteReview);

module.exports = router;