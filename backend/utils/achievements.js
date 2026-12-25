const Achievement = require('../models/Achievement');
const Collection = require('../models/Collection');
const Review = require('../models/Review');
const Post = require('../models/Post');
const User = require('../models/User');

const BADGE_DEFINITIONS = {
  first_book: {
    title: 'First Book Completed',
    description: 'Finished reading your very first book on Social eLibrary.',
    icon: 'book-open',
  },
  five_books: {
    title: '5 Books Completed',
    description: 'Completed 5 books in your reading journey.',
    icon: 'bookmark',
  },
  ten_books: {
    title: '10 Books Completed',
    description: 'A true bibliophile! Completed 10 books.',
    icon: 'trophy',
  },
  reading_streak: {
    title: 'Reading Streak',
    description: 'Maintained a reading streak of 3+ days.',
    icon: 'flame',
  },
  active_reader: {
    title: 'Active Reader',
    description: 'Shared 3 or more community posts about books.',
    icon: 'sparkles',
  },
  review_contributor: {
    title: 'Review Contributor',
    description: 'Published 2 or more helpful book reviews.',
    icon: 'star',
  },
};

const awardBadge = async (userId, badgeKey) => {
  const def = BADGE_DEFINITIONS[badgeKey];
  if (!def) return;
  try {
    await Achievement.updateOne(
      { user: userId, badgeKey },
      {
        $setOnInsert: {
          user: userId,
          badgeKey,
          title: def.title,
          description: def.description,
          icon: def.icon,
          earnedAt: new Date(),
        },
      },
      { upsert: true }
    );
  } catch {
    // ignore duplicate race
  }
};

const evaluateAchievements = async (userId) => {
  const [completedCount, reviewCount, postCount, user] = await Promise.all([
    Collection.countDocuments({ user: userId, category: 'Completed' }),
    Review.countDocuments({ user: userId }),
    Post.countDocuments({ user: userId }),
    User.findById(userId),
  ]);

  if (!user) return;

  if (user.booksReadCount !== completedCount) {
    user.booksReadCount = completedCount;
    await user.save();
  }

  if (completedCount >= 1) await awardBadge(userId, 'first_book');
  if (completedCount >= 5) await awardBadge(userId, 'five_books');
  if (completedCount >= 10) await awardBadge(userId, 'ten_books');
  if (user.readingStreak >= 3) await awardBadge(userId, 'reading_streak');
  if (postCount >= 3) await awardBadge(userId, 'active_reader');
  if (reviewCount >= 2) await awardBadge(userId, 'review_contributor');
};

module.exports = { BADGE_DEFINITIONS, evaluateAchievements, awardBadge };
