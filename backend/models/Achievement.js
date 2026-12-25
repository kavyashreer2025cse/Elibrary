const mongoose = require('mongoose');

const achievementSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    badgeKey: {
      type: String,
      enum: [
        'first_book',
        'five_books',
        'ten_books',
        'reading_streak',
        'active_reader',
        'review_contributor',
      ],
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      required: true,
    },
    icon: {
      type: String,
      default: 'award',
    },
    earnedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

achievementSchema.index({ user: 1, badgeKey: 1 }, { unique: true });

module.exports = mongoose.model('Achievement', achievementSchema);
