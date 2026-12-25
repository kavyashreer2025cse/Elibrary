const express = require('express');
const router = express.Router();
const {
  getMyCollections,
  addToCollection,
  removeFromCollection,
} = require('../controllers/collectionController');
const { protect } = require('../middleware/authMiddleware');

router.get('/', protect, getMyCollections);
router.post('/', protect, addToCollection);
router.delete('/', protect, removeFromCollection);

module.exports = router;
