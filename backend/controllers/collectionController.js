const Collection = require('../models/Collection');
const Book = require('../models/Book');
const { evaluateAchievements } = require('../utils/achievements');

const VALID_CATEGORIES = ['Want to Read', 'Currently Reading', 'Completed', 'Favourite Books'];

// @desc    Get logged-in user's reading collections
// @route   GET /api/collections
// @access  Private
const getMyCollections = async (req, res, next) => {
  try {
    const items = await Collection.find({ user: req.user._id })
      .populate('book')
      .sort({ createdAt: -1 });

    const grouped = {
      'Want to Read': [],
      'Currently Reading': [],
      Completed: [],
      'Favourite Books': [],
    };

    items.forEach((item) => {
      if (item.book && grouped[item.category]) {
        grouped[item.category].push({
          _id: item._id,
          category: item.category,
          addedAt: item.createdAt,
          book: item.book,
        });
      }
    });

    res.json({ collections: grouped, items });
  } catch (error) {
    next(error);
  }
};

// @desc    Add or toggle book in a collection
// @route   POST /api/collections
// @access  Private
const addToCollection = async (req, res, next) => {
  try {
    const { bookId, category } = req.body;

    if (!bookId || !VALID_CATEGORIES.includes(category)) {
      return res.status(400).json({ message: 'Valid book and collection category are required.' });
    }

    const book = await Book.findById(bookId);
    if (!book) {
      return res.status(404).json({ message: 'Book not found.' });
    }

    const existing = await Collection.findOne({ user: req.user._id, book: bookId, category });
    if (existing) {
      return res.status(200).json({ message: `Already in "${category}".`, item: existing });
    }

    const item = await Collection.create({
      user: req.user._id,
      book: bookId,
      category,
    });

    await evaluateAchievements(req.user._id);

    const populated = await Collection.findById(item._id).populate('book');
    res.status(201).json({ message: `Added "${book.title}" to ${category}!`, item: populated });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove book from collection
// @route   DELETE /api/collections
// @access  Private
const removeFromCollection = async (req, res, next) => {
  try {
    const { bookId, category } = req.body;
    if (!bookId || !category) {
      return res.status(400).json({ message: 'bookId and category are required.' });
    }

    await Collection.deleteOne({ user: req.user._id, book: bookId, category });
    await evaluateAchievements(req.user._id);

    res.json({ message: `Removed from ${category}.` });
  } catch (error) {
    next(error);
  }
};

module.exports = { getMyCollections, addToCollection, removeFromCollection };
