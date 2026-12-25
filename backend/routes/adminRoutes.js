const express = require('express');
const router = express.Router();
const {
  getOverview,
  getMembers,
  toggleMemberStatus,
  getModerationQueue,
  dismissReport,
} = require('../controllers/adminController');
const { protect } = require('../middleware/authMiddleware');
const { adminOnly } = require('../middleware/adminMiddleware');

router.use(protect, adminOnly);

router.get('/overview', getOverview);
router.get('/members', getMembers);
router.put('/members/:id/toggle-status', toggleMemberStatus);
router.get('/moderation', getModerationQueue);
router.put('/dismiss/:type/:id', dismissReport);

module.exports = router;
