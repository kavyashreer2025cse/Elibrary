const express = require('express');
const router = express.Router();
const {
  getBookReviews,
  createOrUpdateReview,
  updateReview,
  deleteReview,
  toggleUpvote,
  reportReview,
} = require('../controllers/reviewController');
const { protect } = require('../middleware/authMiddleware');

router.get('/book/:bookId', getBookReviews);
router.post('/book/:bookId', protect, createOrUpdateReview);
router.put('/:id', protect, updateReview);
router.delete('/:id', protect, deleteReview);
router.post('/:id/upvote', protect, toggleUpvote);
router.post('/:id/report', protect, reportReview);

module.exports = router;
