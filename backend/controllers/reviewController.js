const Review = require('../models/Review');
const Book = require('../models/Book');
const { createNotification } = require('../utils/notifications');
const { evaluateAchievements } = require('../utils/achievements');

const recalcBookRating = async (bookId) => {
  const stats = await Review.aggregate([
    { $match: { book: bookId } },
    {
      $group: {
        _id: '$book',
        avgRating: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  if (stats.length > 0) {
    await Book.findByIdAndUpdate(bookId, {
      averageRating: Math.round(stats[0].avgRating * 10) / 10,
      ratingsCount: stats[0].count,
      reviewsCount: stats[0].count,
    });
  } else {
    await Book.findByIdAndUpdate(bookId, {
      averageRating: 0,
      ratingsCount: 0,
      reviewsCount: 0,
    });
  }
};

// @desc    Get reviews for a book
// @route   GET /api/reviews/book/:bookId
// @access  Public
const getBookReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ book: req.params.bookId })
      .populate('user', 'fullName username avatar favouriteGenre')
      .sort({ createdAt: -1 });
    res.json({ reviews });
  } catch (error) {
    next(error);
  }
};

// @desc    Create or update rating/review for a book (one per user per book)
// @route   POST /api/reviews/book/:bookId
// @access  Private
const createOrUpdateReview = async (req, res, next) => {
  try {
    const { rating, title, comment } = req.body;
    const book = await Book.findById(req.params.bookId);
    if (!book) {
      return res.status(404).json({ message: 'Book not found.' });
    }

    const numericRating = Number(rating);
    if (!numericRating || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ message: 'Please select a star rating between 1 and 5.' });
    }

    let review = await Review.findOne({ book: book._id, user: req.user._id });
    let isUpdate = false;

    if (review) {
      isUpdate = true;
      review.rating = numericRating;
      review.title = (title || '').trim();
      review.comment = (comment || '').trim();
      await review.save();
    } else {
      review = await Review.create({
        book: book._id,
        user: req.user._id,
        rating: numericRating,
        title: (title || '').trim(),
        comment: (comment || '').trim(),
      });
    }

    await recalcBookRating(book._id);
    await evaluateAchievements(req.user._id);

    const updatedBook = await Book.findById(book._id).select('averageRating ratingsCount reviewsCount');
    const populated = await Review.findById(review._id).populate(
      'user',
      'fullName username avatar favouriteGenre'
    );

    res.status(isUpdate ? 200 : 201).json({
      message: isUpdate ? 'Your review has been updated!' : 'Review published!',
      review: populated,
      bookStats: updatedBook,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update own review by ID
// @route   PUT /api/reviews/:id
// @access  Private
const updateReview = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ message: 'Review not found.' });
    }

    if (review.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You can only edit your own reviews.' });
    }

    const { rating, title, comment } = req.body;
    if (rating !== undefined) {
      const r = Number(rating);
      if (r < 1 || r > 5) return res.status(400).json({ message: 'Rating must be between 1 and 5.' });
      review.rating = r;
    }
    if (title !== undefined) review.title = title.trim();
    if (comment !== undefined) review.comment = comment.trim();
    await review.save();

    await recalcBookRating(review.book);
    const updatedBook = await Book.findById(review.book).select('averageRating ratingsCount reviewsCount');
    const populated = await Review.findById(review._id).populate(
      'user',
      'fullName username avatar favouriteGenre'
    );

    res.json({ message: 'Review updated!', review: populated, bookStats: updatedBook });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete own review (or admin)
// @route   DELETE /api/reviews/:id
// @access  Private
const deleteReview = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ message: 'Review not found.' });
    }

    if (review.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You can only delete your own reviews.' });
    }

    const bookId = review.book;
    await Review.deleteOne({ _id: review._id });
    await recalcBookRating(bookId);
    const updatedBook = await Book.findById(bookId).select('averageRating ratingsCount reviewsCount');

    res.json({ message: 'Review deleted.', bookStats: updatedBook });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle helpful upvote on a review
// @route   POST /api/reviews/:id/upvote
// @access  Private
const toggleUpvote = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ message: 'Review not found.' });
    }

    const userId = req.user._id;
    const alreadyUpvoted = review.upvotes.some((id) => id.toString() === userId.toString());

    if (alreadyUpvoted) {
      review.upvotes = review.upvotes.filter((id) => id.toString() !== userId.toString());
    } else {
      review.upvotes.push(userId);
      await createNotification({
        recipient: review.user,
        sender: userId,
        type: 'upvote',
        book: review.book,
        review: review._id,
        message: `${req.user.fullName} found your review helpful.`,
      });
    }

    await review.save();
    res.json({
      upvoted: !alreadyUpvoted,
      upvotesCount: review.upvotes.length,
      upvotes: review.upvotes,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Report review
// @route   POST /api/reviews/:id/report
// @access  Private
const reportReview = async (req, res, next) => {
  try {
    const review = await Review.findByIdAndUpdate(
      req.params.id,
      { isReported: true, reportReason: (req.body.reason || 'Reported by community member').trim() },
      { new: true }
    );
    if (!review) {
      return res.status(404).json({ message: 'Review not found.' });
    }
    res.json({ message: 'Review reported for moderator review.' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getBookReviews,
  createOrUpdateReview,
  updateReview,
  deleteReview,
  toggleUpvote,
  reportReview,
};
