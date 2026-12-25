const mongoose = require('mongoose');

const collectionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    book: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Book',
      required: true,
    },
    category: {
      type: String,
      enum: ['Want to Read', 'Currently Reading', 'Completed', 'Favourite Books'],
      required: true,
    },
  },
  { timestamps: true }
);

collectionSchema.index({ user: 1, book: 1, category: 1 }, { unique: true });

module.exports = mongoose.model('Collection', collectionSchema);
