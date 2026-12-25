const express = require('express');
const router = express.Router();
const {
  getCommentsByPost,
  addComment,
  updateComment,
  deleteComment,
  reportComment,
} = require('../controllers/commentController');
const { protect } = require('../middleware/authMiddleware');

router.get('/:postId', getCommentsByPost);
router.post('/:postId', protect, addComment);
router.put('/:id', protect, updateComment);
router.delete('/:id', protect, deleteComment);
router.post('/:id/report', protect, reportComment);

module.exports = router;
