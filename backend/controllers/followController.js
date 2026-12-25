const Follow = require('../models/Follow');
const User = require('../models/User');
const { createNotification } = require('../utils/notifications');

// @desc    Follow or unfollow a reader
// @route   POST /api/follows/:userId
// @access  Private
const toggleFollow = async (req, res, next) => {
  try {
    const targetId = req.params.userId;
    if (targetId === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot follow yourself.' });
    }

    const targetUser = await User.findById(targetId);
    if (!targetUser) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const existing = await Follow.findOne({ follower: req.user._id, following: targetId });
    let isFollowing = false;

    if (existing) {
      await Follow.deleteOne({ _id: existing._id });
      isFollowing = false;
    } else {
      await Follow.create({ follower: req.user._id, following: targetId });
      isFollowing = true;
      await createNotification({
        recipient: targetId,
        sender: req.user._id,
        type: 'follow',
        message: `${req.user.fullName} started following you.`,
      });
    }

    const followersCount = await Follow.countDocuments({ following: targetId });

    res.json({
      isFollowing,
      followersCount,
      message: isFollowing ? `Now following ${targetUser.fullName}` : `Unfollowed ${targetUser.fullName}`,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get followers of a user
// @route   GET /api/follows/:userId/followers
// @access  Public (optionalAuth)
const getFollowers = async (req, res, next) => {
  try {
    const follows = await Follow.find({ following: req.params.userId })
      .populate('follower', 'fullName username avatar bio favouriteGenre')
      .sort({ createdAt: -1 });

    let myFollowing = new Set();
    if (req.user) {
      const mine = await Follow.find({ follower: req.user._id }).select('following');
      myFollowing = new Set(mine.map((f) => f.following.toString()));
    }

    const users = follows
      .filter((f) => f.follower)
      .map((f) => ({
        ...f.follower.toObject(),
        isFollowing: myFollowing.has(f.follower._id.toString()),
      }));

    res.json({ users });
  } catch (error) {
    next(error);
  }
};

// @desc    Get users that a user follows
// @route   GET /api/follows/:userId/following
// @access  Public (optionalAuth)
const getFollowing = async (req, res, next) => {
  try {
    const follows = await Follow.find({ follower: req.params.userId })
      .populate('following', 'fullName username avatar bio favouriteGenre')
      .sort({ createdAt: -1 });

    let myFollowing = new Set();
    if (req.user) {
      const mine = await Follow.find({ follower: req.user._id }).select('following');
      myFollowing = new Set(mine.map((f) => f.following.toString()));
    }

    const users = follows
      .filter((f) => f.following)
      .map((f) => ({
        ...f.following.toObject(),
        isFollowing: myFollowing.has(f.following._id.toString()),
      }));

    res.json({ users });
  } catch (error) {
    next(error);
  }
};

module.exports = { toggleFollow, getFollowers, getFollowing };
