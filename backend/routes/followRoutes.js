const express = require('express');
const router = express.Router();
const { toggleFollow, getFollowers, getFollowing } = require('../controllers/followController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');

router.post('/:userId', protect, toggleFollow);
router.get('/:userId/followers', optionalAuth, getFollowers);
router.get('/:userId/following', optionalAuth, getFollowing);

module.exports = router;
