const mongoose = require('mongoose');

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Book title is required'],
      trim: true,
      maxlength: 160,
    },
    author: {
      type: String,
      required: [true, 'Author name is required'],
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      maxlength: 2500,
    },
    genre: {
      type: String,
      required: [true, 'Genre is required'],
      trim: true,
    },
    isbn: {
      type: String,
      trim: true,
      default: '',
    },
    publishedYear: {
      type: Number,
    },
    pages: {
      type: Number,
      min: 1,
    },
    coverImage: {
      type: String,
      default: '',
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    ratingsCount: {
      type: Number,
      default: 0,
    },
    reviewsCount: {
      type: Number,
      default: 0,
    },
    borrowCount: {
      type: Number,
      default: 0,
    },
    totalCopies: {
      type: Number,
      default: 5,
      min: 0,
    },
    availableCopies: {
      type: Number,
      default: 5,
      min: 0,
    },
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

bookSchema.index({ title: 'text', author: 'text', genre: 'text', description: 'text' });

module.exports = mongoose.model('Book', bookSchema);
