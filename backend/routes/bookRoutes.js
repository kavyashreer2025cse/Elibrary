const express = require('express');
const router = express.Router();
const {
  getBooks,
  getExploreData,
  getBookById,
  createBook,
  updateBook,
  deleteBook,
  borrowBook,
  returnBook,
  getMyBorrows,
} = require('../controllers/bookController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');
const { adminOnly } = require('../middleware/adminMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.get('/', getBooks);
router.get('/explore', getExploreData);
router.get('/my/borrows', protect, getMyBorrows);
router.get('/:id', optionalAuth, getBookById);
router.post('/', protect, adminOnly, upload.single('coverImage'), createBook);
router.put('/:id', protect, adminOnly, upload.single('coverImage'), updateBook);
router.delete('/:id', protect, adminOnly, deleteBook);
router.post('/:id/borrow', protect, borrowBook);
router.post('/:id/return', protect, returnBook);

module.exports = router;
