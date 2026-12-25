const express = require('express');
const router = express.Router();
const { getUsers, getUserProfile, updateProfile, getMyStats } = require('../controllers/userController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.get('/', optionalAuth, getUsers);
router.get('/me/stats', protect, getMyStats);
router.put(
  '/profile',
  protect,
  upload.fields([
    { name: 'avatar', maxCount: 1 },
    { name: 'coverBanner', maxCount: 1 },
  ]),
  updateProfile
);
router.get('/:identifier', optionalAuth, getUserProfile);

module.exports = router;
