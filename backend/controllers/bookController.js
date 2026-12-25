const Book = require('../models/Book');
const Review = require('../models/Review');
const Post = require('../models/Post');
const Borrow = require('../models/Borrow');
const Collection = require('../models/Collection');
const { evaluateAchievements } = require('../utils/achievements');

// @desc    Get all books with search, genre filter, sort & pagination
// @route   GET /api/books
// @access  Public
const getBooks = async (req, res, next) => {
  try {
    const { q = '', genre = '', sort = 'newest', page = 1, limit = 12 } = req.query;

    const filter = {};
    if (q.trim()) {
      const regex = new RegExp(q.trim(), 'i');
      filter.$or = [{ title: regex }, { author: regex }, { genre: regex }, { isbn: regex }];
    }

    if (genre && genre !== 'All') {
      filter.genre = genre;
    }

    let sortObj = { createdAt: -1 };
    if (sort === 'rating') sortObj = { averageRating: -1, reviewsCount: -1 };
    if (sort === 'popular') sortObj = { borrowCount: -1, averageRating: -1 };
    if (sort === 'title') sortObj = { title: 1 };

    const skip = (Math.max(Number(page), 1) - 1) * Number(limit);
    const [books, total, genres] = await Promise.all([
      Book.find(filter).sort(sortObj).skip(skip).limit(Number(limit)),
      Book.countDocuments(filter),
      Book.distinct('genre'),
    ]);

    res.json({
      books,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
      genres: genres.sort(),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Explore summary endpoint
// @route   GET /api/books/explore
// @access  Public
const getExploreData = async (req, res, next) => {
  try {
    const [trending, highestRated, recentlyAdded, genres, totalBooks] = await Promise.all([
      Book.find().sort({ borrowCount: -1, averageRating: -1 }).limit(8),
      Book.find().sort({ averageRating: -1, reviewsCount: -1 }).limit(8),
      Book.find().sort({ createdAt: -1 }).limit(8),
      Book.distinct('genre'),
      Book.countDocuments(),
    ]);

    res.json({
      trending,
      highestRated,
      recentlyAdded,
      genres: genres.sort(),
      totalBooks,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single book details with reviews & related posts
// @route   GET /api/books/:id
// @access  Public (optionalAuth)
const getBookById = async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ message: 'Book not found.' });
    }

    const [reviews, relatedPosts] = await Promise.all([
      Review.find({ book: book._id })
        .populate('user', 'fullName username avatar favouriteGenre')
        .sort({ createdAt: -1 }),
      Post.find({ book: book._id })
        .populate('user', 'fullName username avatar')
        .populate('book', 'title author coverImage genre averageRating')
        .sort({ createdAt: -1 })
        .limit(10),
    ]);

    let userBorrow = null;
    let userCollections = [];
    if (req.user) {
      [userBorrow, userCollections] = await Promise.all([
        Borrow.findOne({ user: req.user._id, book: book._id, status: 'borrowed' }),
        Collection.find({ user: req.user._id, book: book._id }).select('category'),
      ]);
    }

    res.json({
      book,
      reviews,
      relatedPosts,
      isBorrowed: Boolean(userBorrow),
      borrowRecord: userBorrow,
      userCollections: userCollections.map((c) => c.category),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a book (Admin only)
// @route   POST /api/books
// @access  Private/Admin
const createBook = async (req, res, next) => {
  try {
    const { title, author, description, genre, isbn, publishedYear, pages, totalCopies } = req.body;

    if (!title || !author || !description || !genre) {
      return res.status(400).json({ message: 'Title, author, description, and genre are required.' });
    }

    const copies = Number(totalCopies) > 0 ? Number(totalCopies) : 5;
    const coverImage = req.file ? `/uploads/${req.file.filename}` : req.body.coverImage || '';

    const book = await Book.create({
      title: title.trim(),
      author: author.trim(),
      description: description.trim(),
      genre: genre.trim(),
      isbn: (isbn || '').trim(),
      publishedYear: publishedYear ? Number(publishedYear) : undefined,
      pages: pages ? Number(pages) : undefined,
      totalCopies: copies,
      availableCopies: copies,
      coverImage,
      addedBy: req.user._id,
    });

    res.status(201).json({ message: 'Book added successfully!', book });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a book (Admin only)
// @route   PUT /api/books/:id
// @access  Private/Admin
const updateBook = async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ message: 'Book not found.' });
    }

    const { title, author, description, genre, isbn, publishedYear, pages, totalCopies, availableCopies } = req.body;

    if (title !== undefined) book.title = title.trim();
    if (author !== undefined) book.author = author.trim();
    if (description !== undefined) book.description = description.trim();
    if (genre !== undefined) book.genre = genre.trim();
    if (isbn !== undefined) book.isbn = isbn.trim();
    if (publishedYear !== undefined) book.publishedYear = publishedYear ? Number(publishedYear) : undefined;
    if (pages !== undefined) book.pages = pages ? Number(pages) : undefined;
    if (totalCopies !== undefined) {
      const nextTotal = Math.max(0, Number(totalCopies));
      book.totalCopies = nextTotal;
      if (availableCopies === undefined) {
        book.availableCopies = Math.min(book.availableCopies, nextTotal);
      }
    }
    if (availableCopies !== undefined) {
      book.availableCopies = Math.min(book.totalCopies, Math.max(0, Number(availableCopies)));
    }
    if (req.file) book.coverImage = `/uploads/${req.file.filename}`;

    await book.save();
    res.json({ message: 'Book updated successfully!', book });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a book (Admin only)
// @route   DELETE /api/books/:id
// @access  Private/Admin
const deleteBook = async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ message: 'Book not found.' });
    }

    await Promise.all([
      Book.deleteOne({ _id: book._id }),
      Review.deleteMany({ book: book._id }),
      Collection.deleteMany({ book: book._id }),
      Borrow.deleteMany({ book: book._id }),
      Post.updateMany({ book: book._id }, { $set: { book: null } }),
    ]);

    res.json({ message: 'Book deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

// @desc    Borrow a book
// @route   POST /api/books/:id/borrow
// @access  Private
const borrowBook = async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ message: 'Book not found.' });
    }

    const existing = await Borrow.findOne({
      user: req.user._id,
      book: book._id,
      status: 'borrowed',
    });
    if (existing) {
      return res.status(400).json({ message: 'You have already borrowed this book.' });
    }

    if (book.availableCopies <= 0) {
      return res.status(400).json({ message: 'No copies are currently available to borrow.' });
    }

    const borrow = await Borrow.create({
      user: req.user._id,
      book: book._id,
    });

    book.availableCopies = Math.max(0, book.availableCopies - 1);
    book.borrowCount = (book.borrowCount || 0) + 1;
    await book.save();

    // Automatically add to Currently Reading
    await Collection.updateOne(
      { user: req.user._id, book: book._id, category: 'Currently Reading' },
      { $setOnInsert: { user: req.user._id, book: book._id, category: 'Currently Reading' } },
      { upsert: true }
    );

    res.status(201).json({
      message: `Borrowed "${book.title}". Due in 14 days!`,
      borrow,
      availableCopies: book.availableCopies,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Return a borrowed book
// @route   POST /api/books/:id/return
// @access  Private
const returnBook = async (req, res, next) => {
  try {
    const borrow = await Borrow.findOne({
      user: req.user._id,
      book: req.params.id,
      status: 'borrowed',
    });
    if (!borrow) {
      return res.status(404).json({ message: 'Active borrow record not found.' });
    }

    borrow.status = 'returned';
    borrow.returnedAt = new Date();
    await borrow.save();

    const book = await Book.findById(req.params.id);
    if (book) {
      book.availableCopies = Math.min(book.totalCopies, book.availableCopies + 1);
      await book.save();
    }

    // Move to Completed
    await Collection.deleteOne({ user: req.user._id, book: req.params.id, category: 'Currently Reading' });
    await Collection.updateOne(
      { user: req.user._id, book: req.params.id, category: 'Completed' },
      { $setOnInsert: { user: req.user._id, book: req.params.id, category: 'Completed' } },
      { upsert: true }
    );
    await evaluateAchievements(req.user._id);

    res.json({
      message: 'Book returned and added to your Completed list!',
      availableCopies: book ? book.availableCopies : 0,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user's borrowed books
// @route   GET /api/books/my/borrows
// @access  Private
const getMyBorrows = async (req, res, next) => {
  try {
    const borrows = await Borrow.find({ user: req.user._id })
      .populate('book', 'title author coverImage genre averageRating')
      .sort({ borrowedAt: -1 });

    res.json({ borrows });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getBooks,
  getExploreData,
  getBookById,
  createBook,
  updateBook,
  deleteBook,
  borrowBook,
  returnBook,
  getMyBorrows,
};
