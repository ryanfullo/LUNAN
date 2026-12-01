const express = require('express');
const router = express.Router();
const {
  getStats,
  getRecentReviews,
  getAllReviews,
  getCrowdReports,
  deleteCrowdReport,
  getUsers,
  setSuspended,
} = require('../controllers/adminController');
const { requireAuth, requireAdmin } = require('../middleware/authMiddleware');

router.get('/stats', requireAuth, requireAdmin, getStats);
router.get('/reviews', requireAuth, requireAdmin, getRecentReviews);
router.get('/reviews/all', requireAuth, requireAdmin, getAllReviews);
router.get('/crowd-reports', requireAuth, requireAdmin, getCrowdReports);
router.delete('/crowd-reports/:id', requireAuth, requireAdmin, deleteCrowdReport);
router.get('/users', requireAuth, requireAdmin, getUsers);
router.put('/users/:id/suspend', requireAuth, requireAdmin, setSuspended);

module.exports = router;