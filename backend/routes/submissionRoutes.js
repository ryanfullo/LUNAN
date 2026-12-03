const express = require('express');
const router = express.Router();
const {
  createSubmission,
  getMySubmissions,
  getAllSubmissions,
  approveSubmission,
  rejectSubmission,
} = require('../controllers/submissionController');
const { requireAuth, requireAdmin } = require('../middleware/authMiddleware');
const { uploadImages } = require('../middleware/uploadMiddleware');

// Users
router.post('/', requireAuth, uploadImages, createSubmission);
router.get('/mine', requireAuth, getMySubmissions);

// Admin
router.get('/', requireAuth, requireAdmin, getAllSubmissions);
router.put('/:id/approve', requireAuth, requireAdmin, approveSubmission);
router.put('/:id/reject', requireAuth, requireAdmin, rejectSubmission);

module.exports = router;