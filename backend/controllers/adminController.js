const User = require('../models/User');
const Book = require('../models/Book');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const Review = require('../models/Review');

// @desc    Admin overview stats
// @route   GET /api/admin/overview
// @access  Private/Admin
const getOverview = async (req, res, next) => {
  try {
    const [totalMembers, totalBooks, totalPosts, totalReviews, popularBooks, activeMembers, reportedCount] =
      await Promise.all([
        User.countDocuments({ role: 'member' }),
        Book.countDocuments(),
        Post.countDocuments(),
        Review.countDocuments(),
        Book.find().sort({ borrowCount: -1, averageRating: -1 }).limit(5),
        User.find({ isActive: true })
          .select('fullName username avatar booksReadCount role favouriteGenre')
          .sort({ booksReadCount: -1, readingStreak: -1 })
          .limit(5),
        Promise.all([
          Post.countDocuments({ isReported: true }),
          Comment.countDocuments({ isReported: true }),
          Review.countDocuments({ isReported: true }),
        ]).then(([p, c, r]) => p + c + r),
      ]);

    res.json({
      stats: {
        totalMembers,
        totalBooks,
        totalPosts,
        totalReviews,
        reportedCount,
      },
      popularBooks,
      activeMembers,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    List & search members
// @route   GET /api/admin/members
// @access  Private/Admin
const getMembers = async (req, res, next) => {
  try {
    const { q = '' } = req.query;
    const filter = {};
    if (q.trim()) {
      const regex = new RegExp(q.trim(), 'i');
      filter.$or = [{ fullName: regex }, { username: regex }, { email: regex }];
    }

    const members = await User.find(filter)
      .select('-password -resetToken -resetTokenExpire')
      .sort({ createdAt: -1 });

    res.json({ members });
  } catch (error) {
    next(error);
  }
};

// @desc    Activate or deactivate member account
// @route   PUT /api/admin/members/:id/toggle-status
// @access  Private/Admin
const toggleMemberStatus = async (req, res, next) => {
  try {
    const member = await User.findById(req.params.id);
    if (!member) {
      return res.status(404).json({ message: 'Member not found.' });
    }
    if (member._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot deactivate your own admin account.' });
    }

    member.isActive = !member.isActive;
    await member.save();

    res.json({
      message: `${member.fullName} has been ${member.isActive ? 'activated' : 'deactivated'}.`,
      member: {
        _id: member._id,
        fullName: member.fullName,
        username: member.username,
        email: member.email,
        role: member.role,
        isActive: member.isActive,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get moderation content (all posts, reported comments, reported reviews)
// @route   GET /api/admin/moderation
// @access  Private/Admin
const getModerationQueue = async (req, res, next) => {
  try {
    const [posts, reportedComments, reportedReviews] = await Promise.all([
      Post.find()
        .populate('user', 'fullName username avatar')
        .populate('book', 'title')
        .sort({ isReported: -1, createdAt: -1 })
        .limit(40),
      Comment.find({ isReported: true })
        .populate('user', 'fullName username avatar')
        .populate('post', 'caption')
        .sort({ createdAt: -1 }),
      Review.find({ isReported: true })
        .populate('user', 'fullName username avatar')
        .populate('book', 'title')
        .sort({ createdAt: -1 }),
    ]);

    res.json({ posts, reportedComments, reportedReviews });
  } catch (error) {
    next(error);
  }
};

// @desc    Dismiss report flag on post/comment/review
// @route   PUT /api/admin/dismiss/:type/:id
// @access  Private/Admin
const dismissReport = async (req, res, next) => {
  try {
    const { type, id } = req.params;
    const Model = type === 'post' ? Post : type === 'comment' ? Comment : type === 'review' ? Review : null;
    if (!Model) {
      return res.status(400).json({ message: 'Invalid content type.' });
    }

    await Model.findByIdAndUpdate(id, { isReported: false, reportReason: '' });
    res.json({ message: 'Report dismissed.' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getOverview,
  getMembers,
  toggleMemberStatus,
  getModerationQueue,
  dismissReport,
};
