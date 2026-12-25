const User = require('../models/User');
const Follow = require('../models/Follow');
const Post = require('../models/Post');
const Review = require('../models/Review');
const Collection = require('../models/Collection');
const Achievement = require('../models/Achievement');
const Borrow = require('../models/Borrow');
const { evaluateAchievements, BADGE_DEFINITIONS } = require('../utils/achievements');

// @desc    Search users or list popular readers
// @route   GET /api/users
// @access  Public (optionalAuth)
const getUsers = async (req, res, next) => {
  try {
    const { q = '', limit = 20, suggested } = req.query;
    const filter = { isActive: true };

    if (q.trim()) {
      const regex = new RegExp(q.trim(), 'i');
      filter.$or = [{ fullName: regex }, { username: regex }, { favouriteGenre: regex }];
    }

    let followingIds = new Set();
    if (req.user) {
      const myFollows = await Follow.find({ follower: req.user._id }).select('following');
      followingIds = new Set(myFollows.map((f) => f.following.toString()));
      if (suggested === 'true') {
        filter._id = { $ne: req.user._id };
      }
    }

    const users = await User.find(filter)
      .select('-password -resetToken -resetTokenExpire')
      .sort({ booksReadCount: -1, createdAt: -1 })
      .limit(Math.min(Number(limit) || 20, 50));

    const userIds = users.map((u) => u._id);
    const [followerCounts, postCounts] = await Promise.all([
      Follow.aggregate([
        { $match: { following: { $in: userIds } } },
        { $group: { _id: '$following', count: { $sum: 1 } } },
      ]),
      Post.aggregate([
        { $match: { user: { $in: userIds } } },
        { $group: { _id: '$user', count: { $sum: 1 } } },
      ]),
    ]);

    const followerMap = Object.fromEntries(followerCounts.map((f) => [f._id.toString(), f.count]));
    const postMap = Object.fromEntries(postCounts.map((p) => [p._id.toString(), p.count]));

    let enriched = users.map((u) => ({
      ...u.toObject(),
      followersCount: followerMap[u._id.toString()] || 0,
      postsCount: postMap[u._id.toString()] || 0,
      isFollowing: followingIds.has(u._id.toString()),
    }));

    if (suggested === 'true') {
      enriched.sort((a, b) => Number(a.isFollowing) - Number(b.isFollowing) || b.followersCount - a.followersCount);
    }

    res.json({ users: enriched });
  } catch (error) {
    next(error);
  }
};

// @desc    Get reader profile by username or ID
// @route   GET /api/users/:identifier
// @access  Public (optionalAuth)
const getUserProfile = async (req, res, next) => {
  try {
    const { identifier } = req.params;
    const isObjectId = /^[0-9a-fA-F]{24}$/.test(identifier);

    const user = await User.findOne(
      isObjectId ? { _id: identifier } : { username: identifier.toLowerCase() }
    ).select('-password -resetToken -resetTokenExpire');

    if (!user) {
      return res.status(404).json({ message: 'Reader profile not found.' });
    }

    await evaluateAchievements(user._id);

    const [
      followersCount,
      followingCount,
      posts,
      reviews,
      collections,
      achievements,
      activeBorrows,
      isFollowingDoc,
    ] = await Promise.all([
      Follow.countDocuments({ following: user._id }),
      Follow.countDocuments({ follower: user._id }),
      Post.find({ user: user._id })
        .populate('user', 'fullName username avatar')
        .populate('book', 'title author coverImage genre averageRating')
        .sort({ createdAt: -1 }),
      Review.find({ user: user._id })
        .populate('book', 'title author coverImage genre averageRating')
        .populate('user', 'fullName username avatar')
        .sort({ createdAt: -1 }),
      Collection.find({ user: user._id })
        .populate(
          'book',
          'title author coverImage genre averageRating reviewsCount availableCopies totalCopies borrowCount'
        )
        .sort({ createdAt: -1 }),
      Achievement.find({ user: user._id }).sort({ earnedAt: -1 }),
      Borrow.find({ user: user._id, status: 'borrowed' }).populate('book', 'title author coverImage'),
      req.user ? Follow.findOne({ follower: req.user._id, following: user._id }) : null,
    ]);

    const completedCount = collections.filter((c) => c.category === 'Completed').length;

    res.json({
      user: {
        ...user.toObject(),
        booksReadCount: completedCount,
        followersCount,
        followingCount,
        postsCount: posts.length,
        reviewsCount: reviews.length,
        isFollowing: Boolean(isFollowingDoc),
      },
      posts,
      reviews,
      collections,
      achievements,
      allBadges: Object.entries(BADGE_DEFINITIONS).map(([key, def]) => ({
        badgeKey: key,
        ...def,
        earned: achievements.some((a) => a.badgeKey === key),
      })),
      activeBorrows,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update own profile (with optional avatar/cover upload)
// @route   PUT /api/users/profile
// @access  Private
const updateProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const { fullName, bio, favouriteGenre, profileSetupComplete } = req.body;

    if (fullName !== undefined && fullName.trim()) {
      user.fullName = fullName.trim();
    }
    if (bio !== undefined) {
      user.bio = bio.trim().slice(0, 260);
    }
    if (favouriteGenre !== undefined && favouriteGenre.trim()) {
      user.favouriteGenre = favouriteGenre.trim();
    }
    if (profileSetupComplete !== undefined) {
      user.profileSetupComplete = profileSetupComplete === 'true' || profileSetupComplete === true;
    }

    if (req.files && req.files.avatar && req.files.avatar[0]) {
      user.avatar = `/uploads/${req.files.avatar[0].filename}`;
    } else if (req.file) {
      user.avatar = `/uploads/${req.file.filename}`;
    }

    if (req.files && req.files.coverBanner && req.files.coverBanner[0]) {
      user.coverBanner = `/uploads/${req.files.coverBanner[0].filename}`;
    }

    await user.save();

    res.json({
      message: 'Profile updated successfully!',
      user: {
        _id: user._id,
        fullName: user.fullName,
        username: user.username,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        coverBanner: user.coverBanner,
        bio: user.bio,
        favouriteGenre: user.favouriteGenre,
        booksReadCount: user.booksReadCount,
        readingStreak: user.readingStreak,
        profileSetupComplete: user.profileSetupComplete,
        isActive: user.isActive,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user's quick dashboard stats
// @route   GET /api/users/me/stats
// @access  Private
const getMyStats = async (req, res, next) => {
  try {
    const [postsCount, followersCount, followingCount, collectionsCount, completedCount, borrowedCount] =
      await Promise.all([
        Post.countDocuments({ user: req.user._id }),
        Follow.countDocuments({ following: req.user._id }),
        Follow.countDocuments({ follower: req.user._id }),
        Collection.countDocuments({ user: req.user._id }),
        Collection.countDocuments({ user: req.user._id, category: 'Completed' }),
        Borrow.countDocuments({ user: req.user._id, status: 'borrowed' }),
      ]);

    res.json({
      postsCount,
      followersCount,
      followingCount,
      collectionsCount,
      completedCount,
      borrowedCount,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getUsers, getUserProfile, updateProfile, getMyStats };
