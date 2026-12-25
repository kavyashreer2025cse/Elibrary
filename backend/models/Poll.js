const mongoose = require('mongoose');

const pollOptionSchema = new mongoose.Schema({
  text: {
    type: String,
    required: true,
    trim: true,
    maxlength: 120,
  },
  votes: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  ],
});

const pollSchema = new mongoose.Schema(
  {
    creator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    question: {
      type: String,
      required: [true, 'Question is required'],
      trim: true,
      maxlength: 260,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 600,
      default: '',
    },
    type: {
      type: String,
      enum: ['poll', 'discussion'],
      default: 'poll',
    },
    options: [pollOptionSchema],
    upvotes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    replies: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        text: { type: String, required: true, trim: true, maxlength: 600 },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    tags: [{ type: String, trim: true, lowercase: true }],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Poll', pollSchema);
