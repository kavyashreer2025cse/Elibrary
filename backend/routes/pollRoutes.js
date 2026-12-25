const express = require('express');
const router = express.Router();
const {
  getPolls,
  createPoll,
  votePoll,
  toggleUpvotePoll,
  addReply,
  deletePoll,
} = require('../controllers/pollController');
const { protect } = require('../middleware/authMiddleware');

router.get('/', getPolls);
router.post('/', protect, createPoll);
router.post('/:id/vote', protect, votePoll);
router.post('/:id/upvote', protect, toggleUpvotePoll);
router.post('/:id/reply', protect, addReply);
router.delete('/:id', protect, deletePoll);

module.exports = router;
